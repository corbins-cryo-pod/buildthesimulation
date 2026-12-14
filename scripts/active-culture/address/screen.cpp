// Only propose commands here. Never use these shortened, disconnected windows
// as measured performance. Each frozen test is run again on the full network.
#define VOLUME_ENGINE_ONLY
#include "../volume/active.cpp"
#include <sstream>
struct Pattern {int pad,kind;vector<pair<int,double>> weights;};
int main(int argc,char** argv){
 if(argc!=4&&argc!=5)throw runtime_error("screen CASE BASIS OUTPUT [profiles]");
 Models m;
 auto status=read_input<uint8_t>(fs::path(argv[1])/"status.bin",N);
 vector<vector<float>> B(32);
 for(int i=0;i<32;i++) B[i]=read_input<float>(fs::path(argv[2])/("pad-"+to_string(101+i).substr(1)+".bin"),N*nodes);
 vector<Pattern> patterns;
 for(int i=0;i<32;i++){
    patterns.push_back({i,0,{{i,1}}});
    if(i<31){
        patterns.push_back({i,1,{{i,1},{i+1,1}}});
        patterns.push_back({i,2,{{i,1},{i+1,-1}}});
    }
    if(i>0&&i<31){
        patterns.push_back({i,3,{{i-1,.5},{i,1},{i+1,.5}}});
        patterns.push_back({i,4,{{i-1,-.5},{i,1},{i+1,-.5}}});
        patterns.push_back({i,5,{{i-1,1},{i+1,-1}}});
    }
 }
 if(argc==5){
    patterns.clear();ifstream in(argv[4]);string line;
    while(getline(in,line)){
        istringstream row(line);Pattern p;
        if(!(row>>p.pad>>p.kind))throw runtime_error("profile id");
        for(int j=0;j<32;j++){
            double x;
            if(!(row>>x)||!isfinite(x)||abs(x)>1.)throw runtime_error("invalid weight");
            if(x)p.weights.emplace_back(j,x);
        }
        if(p.weights.empty())throw runtime_error("empty profile");
        patterns.push_back(move(p));
    }
    if(patterns.empty())throw runtime_error("empty input");
 }
#ifdef REACH_SCREEN
 constexpr int shortlist=32,end=350,stride=2;
#else
 constexpr int shortlist=48,end=350,stride=1;
#endif
 vector<string> records(patterns.size());
 #pragma omp parallel for schedule(dynamic,1)
 for(int k=0;k<(int)patterns.size();k++){
    auto& pat=patterns[k];
    vector<float> v(N*nodes,0.);
    for(auto [j,a]:pat.weights)
        for(int i=0;i<N*nodes;i++)v[i]+=B[j][i]*a;
    vector<pair<double,int>> rank;
    for(int i=0;i<N;i++)if(!status[i]){
        auto start=&v[i*nodes];
        auto [lo,hi]=minmax_element(start,start+nodes);
        rank.emplace_back(*lo-*hi,i);
    }
    partial_sort(rank.begin(),rank.begin()+shortlist,rank.end());
    const Tree* models[shortlist];Field unitField[shortlist]{};
    for(int b=0;b<shortlist;b++){
        const int i=rank[b].second;
        auto& ax=*m.model[i];models[b]=&ax;
        const float* row=&v[i*nodes];auto& src=unitField[b].source;
        for(int j=1;j<nodes;j++){
            int a=ax.parent[j];
            double value=ax.edge[j]*(double(row[j])-row[a]);
            src[a]+=value;src[j]-=value;
        }
    }
    ostringstream out;
    for(int sign:{1,-1})for(int level=4;level<=20;level+=stride){
        double gain=sign*level*.025;
        if(-rank[0].first*abs(gain)>115.)continue;
        vector<int> full,any;
        Neuron cells[8];Field f[8]{};
        for(int i=0;i<shortlist;i+=8){
            for(int l=0;l<8;l++){
                models[i+l]->reset(cells[l]);
                for(int j=0;j<nodes;j++)f[l].source[j]=gain*unitField[i+l].source[j];
            }
            integrate(models+i,cells,f,0,end,nullptr);
            for(int l=0;l<8;l++){
                auto& r=cells[l].seen;
                if(r.invalid)throw runtime_error("invalid screen voltage");
                int id=rank[i+l].second+1;
                if(r.full(end))full.push_back(id);
                if(max({r.body,r.tip,r.side[0],r.side[1]})>0)any.push_back(id);
            }
        }
        out<<k<<','<<pat.pad+1<<','<<pat.kind<<','<<level*sign<<','<<full.size()<<','<<any.size()<<','<<(any.size()==1&&full.size()==1?full[0]:0)<<','<<-rank[shortlist-1].first*abs(gain)<<'\n';
    }
    records[k]=out.str();
 }
 ofstream report(argv[3]);
 report<<"pattern,pad,kind,level,full,any,single,cutoff_mV\n";
 for(auto& line:records)report<<line;
 if(!report)throw runtime_error("cannot write calibration");
}
