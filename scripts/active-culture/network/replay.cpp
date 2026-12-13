// Frozen-vector factorial replay. No network outcomes enter current selection.
#include "tree.hpp"
#include <memory>
#include <tuple>
struct Edge {int target,delay;double g;};
constexpr int horizon=1500; // dt = 0.01 ms
using Events=array<vector<Edge>,3>;
struct Input {double e[block]{},i[block]{};};
#include "lanes.hpp"
static_assert(N%8==0);
struct Circuit {
  string dir,sheet;
  bool packed;
  Replay base;
  Lookup lut{dt};
  vector<unique_ptr<Tree>> templates;
  vector<Field> fields=vector<Field>(N);
  vector<Events> output=vector<Events>(N);
  vector<int> type=vector<int>(N),indices=vector<int>(N);
  vector<Neuron> neurons=vector<Neuron>(N);
  double start=omp_get_wtime(),strength;
  int branches=0;
  double diameter;
  Circuit(string path,string name):dir(path+"/"),sheet(name),packed(sheet=="spaced"),
      base((dir+(packed?"spaced.txt":"sheet.txt")).c_str(),(dir+(packed?"spaced.csv":"active.csv")).c_str()){
    if(!packed&&name!="original")throw runtime_error("bad sheet");
    diameter=packed?16:30;
    // 5 earlier AIS densities x 3 independent AIS modifiers x 3 shaft modifiers.
    for(int q=0;q<50;q++){
      double scale=(.8+.1*(q%5))*(q<45?.9+.1*(q/5%3):1.);
      double distal=q<45?.9+.1*(q/15):1.;
      templates.emplace_back(make_unique<Tree>(lut,scale,diameter,q<45,distal));
    }
    for(int i=0;i<N;i++){
      indices[i]=i%5+5*int(unit(i,10)*3)+15*int(unit(i,11)*3);
    }
    iota(type.begin(),type.end(),0);
    mt19937 gen(41379);
    for(int j=N-1;j>0;j--)swap(type[j],type[gen()%(j+1)]);
    for(int& v:type)v=v<N/5;
    auto& ref=*templates[22];
    strength=ref.threshold()/15.;
    cerr<<sheet<<" single excitatory peak nS "<<strength*1000<<"\n";
    for(auto& t:templates){
      Neuron n;t->reset(n);Field zero{};
      t->window(n,zero,0,horizon);
      if(n.seen.invalid||n.seen.body>=0||!n.release.empty())throw runtime_error("nonquiet control");
    }
    ofstream ctrl(dir+"net-"+sheet+"-controls.csv");
    ctrl<<"template,ais_scale,distal_factor,soma_step,shaft_step,trunk_tip_step,side_a_step,side_b_step,all_tips\n";
    for(int q=0;q<45;q++){
      auto& t=*templates[q];Neuron n;t.reset(n);Field zero{};n.ge=.1;
      t.window(n,zero,50,1550,nullptr,nullptr,false);
      auto& r=n.seen;
      if(r.invalid)throw runtime_error("invalid control");
      ctrl<<q<<','<<(.8+.1*(q%5))*(.9+.1*(q/5%3))<<','<<.9+.1*(q/15)<<','
          <<r.body<<','<<r.shaft<<','<<r.tip<<','<<r.side[0]<<','<<r.side[1]<<','
          <<(r.full(1550)&&r.side[0]>0&&r.side[1]>0)<<'\n';
    }
    if(!ctrl)throw runtime_error("control output");
    graph(ref);
  }
  void graph(const Tree& ax){
    // For each postsynaptic soma, find the nearest modeled terminal of each
    // other neuron. Connect the 100 closest distinct source neurons.
    auto xy=positions(base,ax);
    struct Endpoints {double x[3],y[3];};
    vector<Endpoints> tips(N);
    for(int i=0;i<N;i++)for(int b=0;b<3;b++){
      auto p=xy[i*ax.count+ax.ends[b]];tips[i].x[b]=p.first;tips[i].y[b]=p.second;
    }
    using Pair=tuple<double,int,int>;
    vector<array<Pair,100>> links(N);
    #pragma omp parallel
    {
      vector<Pair> d(N);
      #pragma omp for schedule(static)
      for(int i=0;i<N;i++){
        auto [x,y]=xy[i*ax.count+ax.soma];
        for(int k=0;k<N;k++){
          double best=1e20;int b=0;
          if(k!=i)for(int t=0;t<3;t++){
            double v=sq(x-tips[k].x[t])+sq(y-tips[k].y[t]);
            if(v<best){best=v;b=t;}
          }
          d[k]={best,k,b};
        }
        nth_element(d.begin(),d.begin()+100,d.end());
        copy_n(d.begin(),100,links[i].begin());
      }
    }
    int inhibitory=0;double length=0,largest=0;
    for(int i=0;i<N;i++)for(auto [r,k,b]:links[i]){
      if(k==i)throw runtime_error("self link");
      length+=sqrt(r);largest=max(largest,sqrt(r));inhibitory+=type[k];
      int id=k*N+i;
      // Delay 0.50–0.99 ms AFTER the terminal event. Effective weight spread
      // is independent of drive. Identity and graph frozen over the study.
      int delay=block+int(unit(id,32)*block);
      double g=strength*(type[k]?2:1)*(.5+unit(id,33));
      output[k][b].push_back({i,delay,g});
    }
    cerr<<"graph inhibitory "<<inhibitory<<" mean terminal gap "<<length/(100.*N)<<" max "<<largest<<"\n";
  }
  // The optional follow-up field is fixed in space. Its signed waveform is
  // common to every cell. No detectors are blanked during that waveform.
  long simulate(const string& method,double gain,int end,
                const vector<Field>* second=nullptr,const vector<double>* waveform=nullptr){
    if(second&&(!waveform||second->size()!=N||int(waveform->size())!=end||any_of(waveform->begin(),waveform->begin()+block,[](double f){return f!=0;})||!gain))
      throw runtime_error("invalid secondary drive");
    vector<const Tree*> model(N);
    for(int i=0;i<N;i++){
      int id=method=="straight"?45+i%5:method=="branches"?20+i%5:
             method=="fragile"?indices[i]:15+indices[i]%15;
      model[i]=templates[id].get();model[i]->reset(neurons[i]);
    }
    // No early exit. The minimum synaptic delay permits deterministic
    // independent integration within each half-millisecond block.
    long transmissions=0;
    if(!gain){
      #pragma omp parallel for schedule(static)
      for(int i=0;i<N;i+=8)integrate(&model[i],&neurons[i],&fields[i],0,end,nullptr);
    }else{
      vector<Input> pending(3*N);
      for(int offset=0;offset<end;offset+=block){
        int slot=(offset/block)%3;
        const auto& bank=second&&offset>=block?*second:fields;
        #pragma omp parallel for schedule(static)
        for(int i=0;i<N;i+=8){
          auto* in=&pending[slot*N+i];
          integrate(&model[i],&neurons[i],&bank[i],offset,offset+block,in,waveform?waveform->data():nullptr);
          fill_n(in,8,Input{});
        }
        for(int k=0;k<N;k++){
          auto& n=neurons[k];
          for(auto [t,b]:n.release)for(const auto& link:output[k][b]){
            // t is the just-completed 1-based voltage step. A conductance
            // event at t+delay affects the following integration step.
            int j=t+link.delay;
            if(j>=end)continue;
            if(j<offset+block||j>=offset+3*block)throw runtime_error("event order");
            auto& in=pending[(j/block%3)*N+link.target];
            (type[k]?in.i:in.e)[j%block]+=gain*link.g;transmissions++;
          }
          n.release.clear();
        }
      }
    }
    return transmissions;
  }
  void run(int seed,string method,double gain,int end){
    const auto& tree=*templates[22];
    const string tag=to_string(seed);
    ifstream file(dir+"net-"+tag+".field",ios::binary);
    for(auto& f:fields){
      if(!file.read(reinterpret_cast<char*>(f.source.data()),tree.count*sizeof(double)))throw runtime_error("missing field");
      if(method=="straight"){
        // Removing an entire daughter means returning its signed edge flux.
        for(int b=0;b<2;b++)
          f.source[tree.fork[b]]+=accumulate(f.source.begin()+tree.ends[b]+1,f.source.begin()+tree.ends[b+1]+1,0.);
      }
    }
    string prior;
    ifstream old(dir+"s-"+sheet+"-all-"+tag+"-40-steered.txt");old>>prior;
    if(prior.size()!=N)throw runtime_error("missing mask");
    double t0=omp_get_wtime();
    long transmissions=simulate(method,gain,end);
    ofstream out(dir+"net-"+tag+"-"+method+".csv");
    out<<"cell_id,requested,prior_full,ais_factor,distal_factor,inhibitory,soma_step,shaft_step,trunk_tip_step,side_a_step,side_b_step,soma_events,full_5ms,full_end\n";
    int hit=0,off=0,body=0,other=0,a=0,b=0,tip=0,diff=0;
    for(int i=0;i<N;i++){
      auto& r=neurons[i].seen;
      if(r.invalid)throw runtime_error("voltage domain");
      bool on=prior[i]=='2'||prior[i]=='3',prev=prior[i]=='3'||prior[i]=='1';
      (on?hit:off)+=r.full(500);(on?body:other)+=r.body>0;
      tip+=r.tip>0;a+=r.side[0]>0;b+=r.side[1]>0;
      diff+=prev!=r.full(500);
      bool vary=method!="straight"&&method!="branches";
      out<<i+1<<','<<on<<','<<prev<<','<<(vary?.9+.1*(indices[i]/5%3):1.)<<','
         <<(method=="fragile"?.9+.1*(indices[i]/15):1.)<<','<<type[i]<<','<<r.body<<','<<r.shaft<<','<<r.tip<<','
         <<r.side[0]<<','<<r.side[1]<<','<<r.count<<','<<r.full(500)<<','<<r.full(end)<<'\n';
    }
    if(!out)throw runtime_error("trial output");
    cerr<<seed<<" "<<method<<" full @5 "<<hit<<"/"<<off<<" soma "<<body<<"/"<<other<<" tips "<<tip<<" "<<a<<" "<<b
        <<" diff "<<diff<<" transmissions "<<transmissions<<" s "<<omp_get_wtime()-t0<<" total "<<omp_get_wtime()-start<<"\n";
  }
};
#ifndef NETWORK_EMBED
int main(int argc,char**argv){
  if(argc!=4){cerr<<"usage: replay work_dir original|spaced plan.txt\n";return 1;}
  Circuit c(argv[1],argv[2]);ifstream f(argv[3]);int seed,steps;string mode;double gain;
  if(!f)return 1;
  while(f>>seed>>mode>>gain>>steps){
    if(steps%block||steps<500||steps>horizon||gain<0)throw runtime_error("bad trial");
    if(mode!="straight"&&mode!="branches"&&mode!="ais"&&mode!="fragile"&&
       mode!="network"&&mode!="weak"&&mode!="strong")throw runtime_error("unknown model");
    c.run(seed,mode,gain,steps);
  }
}
#endif
