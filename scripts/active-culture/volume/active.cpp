// 3D drive and recurrent-network replay, one independent directory per case.
// Inputs are the physical compartment positions (micrometers), extracellular
// potentials during the positive phase (mV), and the per-cell exclusion mask.
// All positions are required, even for cells missing from the final network.
#include "../network/tree.hpp"
#include <cstdint>
#include <filesystem>
#include <limits>
#include <tuple>

namespace fs = std::filesystem;
struct Input { double e[block]{}, i[block]{}; };
#include "../network/lanes.hpp"

constexpr int nodes = 123, horizon = 1500, fan_in = 100;
constexpr double replayScale = 0.5;  // fields normalized at 1 model uA per site
constexpr double excitatory_uS = 1.13118e-3;
static_assert(N == 10000 && N % 8 == 0 && horizon % block == 0);
static_assert(sizeof(float) == 4 && numeric_limits<float>::is_iec559);

template<typename T>
vector<T> read_input(const fs::path& path, size_t size) {
  const size_t bytes = size * sizeof(T);
  if (fs::file_size(path) != bytes) throw runtime_error("incorrect length: " + path.string());
  vector<T> data(size);
  ifstream stream(path, ios::binary);
  if (!stream.read(reinterpret_cast<char*>(data.data()), bytes))
    throw runtime_error("cannot read " + path.string());
  return data;
}

struct Edge { int target, delay; double g; };
using Outputs = array<vector<Edge>, 3>;
using Point = array<float, 3>;
static_assert(sizeof(Point) == 12);

struct Models {
  Lookup rates{dt};
  vector<unique_ptr<Tree>> trees;
  vector<const Tree*> model = vector<const Tree*>(N);
  vector<int> inhibitory = vector<int>(N);

  Models() {
    // Same 5 base densities and 3 AIS modifiers as the spaced sheet.
    // Optional sensitivity test for distal sodium conductance, including both collaterals.
#ifdef DISTAL_GAIN
    constexpr double gain=DISTAL_GAIN;
#else
    constexpr double gain=1.;
#endif
    for (int k = 0; k < 15; ++k) {
      auto t = make_unique<Tree>(rates, (.8 + .1*(k%5)) * (.9 + .1*(k/5)), 16, true, gain);
      if (t->count != nodes || t->soma != 10 || t->ends[0] != 86 ||
          t->ends[1] != 102 || t->ends[2] != 122)
        throw runtime_error("unexpected compartment layout");
      Field zero{};
      Neuron n;
      t->reset(n);
      t->window(n, zero, 0, horizon);
      auto& r = n.seen;
      if (r.invalid || max({r.body, r.shaft, r.tip, r.side[0], r.side[1]}) >= 0 ||
          !n.release.empty()) throw runtime_error("zero-drive control failed");
      trees.push_back(move(t));
    }
    for (int i = 0; i < N; ++i)
      model[i] = trees[i%5 + 5*int(unit(i, 10)*3)].get();
    // Preserve each original cell's identity as cases remove different subsets.
    iota(inhibitory.begin(), inhibitory.end(), 0);
    mt19937 rng(41379);
    for (int j = N-1; j > 0; --j) swap(inhibitory[j], inhibitory[rng()%(j+1)]);
    for (int& v : inhibitory) v = v < N/5;
  }
};

struct Case {
  const Models& m;
  const fs::path dir;
  const vector<uint8_t> status;
  vector<Field> fields = vector<Field>(N);
  vector<Neuron> cells = vector<Neuron>(N);
  vector<Outputs> output = vector<Outputs>(N);
  long transmissions = 0;
  int edges = 0, inhibitory_edges = 0;

  Case(const Models& models, const fs::path& path, bool loadField=true)
      : m(models), dir(path), status(read_input<uint8_t>(path/"status.bin", N)) {
    graph();
    if (loadField) reset(read_input<float>(dir/"values.bin", N*nodes),replayScale);
  }

  void reset(const vector<float>& voltage, double scale) {
    if(voltage.size()!=N*nodes) throw runtime_error("field size");
    transmissions = 0;
    fill(fields.begin(),fields.end(), Field{});
    for (int i = 0; i < N; ++i) {
      const auto& ax = *m.model[i];
      ax.reset(cells[i]);
      // Excluded lanes stay at rest with no applied field and no synapses.
      if (status[i]) continue;
      const float* v = voltage.data() + i*nodes;
      auto& src = fields[i].source;
      for (int j = 0; j < nodes; ++j) {
        if (!isfinite(v[j])) throw runtime_error("non-finite extracellular potential");
        if (j == 0) continue;
        const int parent = ax.parent[j];
        const double flux = scale * ax.edge[j] * (double(v[j]) - v[parent]);
        src[parent] += flux;
        src[j] -= flux;
      }
    }
  }

  void graph() {
    const auto& ref = *m.model.front();
    const auto xyz = read_input<Point>(dir/"points.bin", N*nodes);
    // Pre-selection includes every original cell. After selection, drop
    // incident edges at an excluded cell without assigning replacements.
    vector<array<Point, 3>> tips(N);
    for (const auto& p : xyz)
      for (const auto x : p) if (!isfinite(x)) throw runtime_error("non-finite coordinate");
    for (int i = 0; i < N; ++i)
      for (int b = 0; b < 3; ++b) tips[i][b] = xyz[i*nodes + ref.ends[b]];
    using Link = tuple<double, int, int>;
    vector<array<Link, fan_in>> incoming(N);
    #pragma omp parallel
    {
      vector<Link> candidates(N);
      #pragma omp for schedule(static)
      for (int i = 0; i < N; ++i) {
        if (status[i]) continue;
        const auto& p = xyz[i*nodes + ref.soma];
        for (int k = 0; k < N; ++k) {
          double best = numeric_limits<double>::infinity();
          int branch = 0;
          if (k != i) for (int b = 0; b < 3; ++b) {
            const auto& t = tips[k][b];
            const double d2 = sq(double(p[0]) - t[0]) + sq(double(p[1]) - t[1])
                            + sq(double(p[2]) - t[2]);
            if (d2 < best) { best = d2; branch = b; }
          }
          candidates[k] = {best, k, branch};
        }
        nth_element(candidates.begin(), candidates.begin()+fan_in, candidates.end());
        copy_n(candidates.begin(), fan_in, incoming[i].begin());
      }
    }
    for (int i = 0; i < N; ++i) {
      if (status[i]) continue;
      for (const auto& link : incoming[i]) {
        const int k = get<1>(link), branch = get<2>(link);
        if (k == i) throw runtime_error("self-link");
        if (status[k]) continue;
        const int id = k*N+i;
        const int delay = block + int(unit(id, 32)*block);
        const double g = excitatory_uS * (m.inhibitory[k] ? 2. : 1.) * (.5 + unit(id, 33));
        output[k][branch].push_back({i, delay, g});
        ++edges;
        inhibitory_edges += m.inhibitory[k];
      }
    }
  }

  void simulate() {
    // Delay >= 0.50 ms means all 8-lane batches can advance independently
    // for the next 50 steps. The three-slot queue is fresh for every case.
    vector<Input> pending(3*N);
    for (int t = 0; t < horizon; t += block) {
      const int slot = (t/block)%3;
      #pragma omp parallel for schedule(static)
      for (int i = 0; i < N; i += 8) {
        Input* in = &pending[slot*N+i];
        integrate(&m.model[i], &cells[i], &fields[i], t, t+block, in);
        fill_n(in, 8, Input{});
      }
      for (int k = 0; k < N; ++k) {
        auto& n = cells[k];
        if (n.seen.invalid) throw runtime_error("voltage outside solver range");
        for (auto [step, branch] : n.release) {
          for (const auto& edge : output[k][branch]) {
            const int j = step + edge.delay;
            if (j >= horizon) continue;
            if (j < t+block || j >= t+3*block) throw runtime_error("invalid delay queue");
            auto& in = pending[(j/block%3)*N + edge.target];
            (m.inhibitory[k] ? in.i : in.e)[j%block] += edge.g;
            ++transmissions;
          }
        }
        n.release.clear();
      }
    }
  }

  void report() const {
    int body = 0, tip = 0, full = 0, any = 0, excluded = 0;
    ofstream out(dir/"active.csv.tmp");
    out << "cell_id,status,inhibitory,soma_step,shaft_step,trunk_tip_step,side_a_step,"
           "side_b_step,soma_events,full_end,peak_mV\n" << setprecision(12);
    for (int i = 0; i < N; ++i) {
      const auto& r = cells[i].seen;
      const bool terminal = max({r.tip, r.side[0], r.side[1]}) > 0;
      out << i+1 << ',' << unsigned(status[i]) << ',' << m.inhibitory[i] << ',';
      if (status[i]) {
        if (r.count || r.shaft >= 0 || terminal) throw runtime_error("excluded lane activated");
        ++excluded;
        out << "-1,-1,-1,-1,-1,0,0,\n";
        continue;
      }
      if (!isfinite(r.somaPeak) || r.somaPeak <= -250 || r.somaPeak >= 150)
        throw runtime_error("invalid soma peak");
      body += r.body > 0;
      tip += terminal;
      full += r.full(horizon);
      any += r.body > 0 || terminal;
      out << r.body << ',' << r.shaft << ',' << r.tip << ',' << r.side[0] << ','
          << r.side[1] << ',' << r.count << ',' << r.full(horizon) << ',' << r.somaPeak << '\n';
    }
    out.close();
    if (!out) throw runtime_error("cannot write active.csv");
    fs::rename(dir/"active.csv.tmp", dir/"active.csv");
    ofstream counts(dir/"graph.txt");
    counts << edges << " " << inhibitory_edges << " " << transmissions << "\n";
    cerr << dir.string() << " excluded " << excluded << " edges " << edges
         << " inhibitory_edges " << inhibitory_edges << " transmissions " << transmissions
         << " soma " << body << " any_tip " << tip << " soma_or_tip " << any
         << " full " << full;
  }
};

#ifndef VOLUME_ENGINE_ONLY
int main(int argc, char** argv) {
  if (argc < 2) { cerr << "usage: active case_dir [case_dir ...]\n"; return 1; }
  try {
    const uint16_t one = 1;
    if (*reinterpret_cast<const unsigned char*>(&one) != 1)
      throw runtime_error("requires little-endian input host");
    const Models models;
    cerr << "zero-drive checks passed for all 15 AIS templates\n";
    for (int i = 1; i < argc; ++i) {
      const double start = omp_get_wtime();
      Case trial(models, argv[i]);
      trial.simulate();
      trial.report();
      cerr << " elapsed " << omp_get_wtime()-start << " s\n";
    }
  } catch (const exception& e) {
    cerr << "volume replay error: " << e.what() << '\n'; return 1;
  }
}
#endif
