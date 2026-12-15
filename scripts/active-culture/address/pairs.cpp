// Direct-response proposals only. Recurrent tests take place in network.cpp.
#define VOLUME_ENGINE_ONLY
#include "../volume/active.cpp"
struct PairTrial {int mask,a,b; vector<array<double,32>> bank;};
int main(int argc,char**argv){
 if(argc!=5)throw runtime_error("pairs CASE BASIS INPUT PLAN");
 Models m;
 auto status=read_input<uint8_t>(fs::path(argv[1])/"status.bin",N);
 vector<vector<float>> B(32);
 vector<array<float,N>> bounds(32);
 for(int i=0;i<32;i++){
    B[i]=read_input<float>(fs::path(argv[2])/("pad-"+to_string(101+i).substr(1)+".bin"),N*nodes);
    for(int j=0;j<N;j++){
        auto p=&B[i][j*nodes];auto [lo,hi]=minmax_element(p,p+nodes);
        bounds[i][j]=*hi-*lo;
    }
 }
 ifstream in(argv[3]); ofstream out(argv[4]);vector<PairTrial> trials;
 PairTrial entry;int length;
 while(in>>entry.mask>>entry.a>>entry.b>>length){
    entry.bank.resize(length);
    for(auto& pattern:entry.bank)for(double& x:pattern)if(!(in>>x))throw runtime_error("truncated");
    trials.push_back(entry);
 }
 if(trials.size()!=28)throw runtime_error("pair count");
 vector<int> choice(28);
 #pragma omp parallel for schedule(dynamic,1)
 for(int r=0;r<28;r++){
    auto& q=trials[r];
    int best=999;
    for(int k=0;k<int(q.bank.size());k++){
        const auto& pattern=q.bank[k];
        vector<pair<int,double>> mix;
        array<double,N> bound{};
        for(int p=0;p<32;p++)if(pattern[p]!=0){
            mix.emplace_back(p,pattern[p]);
            for(int j=0;j<N;j++)bound[j]+=abs(pattern[p])*bounds[p][j];
        }
        constexpr int shortlist=64, end=350;
        vector<pair<double,int>> rank;
        for(int i=0;i<N;i++)if(!status[i])
            rank.emplace_back((i+1==q.a||i+1==q.b)?-1000.:-bound[i],i);
        partial_sort(rank.begin(),rank.begin()+shortlist,rank.end());
        if(k&&-rank[2].first>130.)continue;
        int err=0;
        for(int b=0;b<shortlist&&err<best;b+=8){
            const Tree* models[8];Neuron cells[8];Field f[8]{};
            for(int l=0;l<8;l++){
                int i=rank[b+l].second;
                auto& ax=*m.model[i];models[l]=&ax;ax.reset(cells[l]);
                double v[nodes]{};
                for(auto [p,a]:mix)for(int j=0;j<nodes;j++)v[j]+=B[p][i*nodes+j]*a;
                for(int j=1;j<nodes;j++){
                    const int parent=ax.parent[j];double d=ax.edge[j]*(v[j]-v[parent]);
                    f[l].source[parent]+=d;f[l].source[j]-=d;
                }
            }
            integrate(models,cells,f,0,end,nullptr);
            for(int l=0;l<8;l++){
                const auto& a=cells[l].seen;int id=rank[b+l].second+1;
                if(a.invalid)throw runtime_error("invalid proposal");
                err+=(id==q.a||id==q.b)?!a.full(end):max({a.body,a.tip,a.side[0],a.side[1]})>0;
            }
        }
        if(err<best){best=err;choice[r]=k;}
        if(!best)break;
    }
 }
 for(int j=0;j<28;j++){
    auto& t=trials[j];
    out<<"m"<<t.mask;
    for(auto v:t.bank[choice[j]])out<<" "<<v;
    out<<"\n";
    cerr<<t.mask<<" "<<choice[j]<<" of "<<t.bank.size()<<"\n";
 }
 if(!out)throw runtime_error("write failed");
}
