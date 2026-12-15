// Rank local templates in the disconnected short model. Always include all requested trees.
// The full connected verifier is separate and sees only the two frozen commands per pair.
#define REACH_LOG
#define VOLUME_ENGINE_ONLY
#include "../volume/active.cpp"
#include <sstream>
struct Job {int id;vector<int> targets;vector<pair<int,double>> weights;};
int main(int argc,char**argv){
    if(argc!=5)throw runtime_error("usage: shortlist CASE BASIS PLAN SCORES");
    Models m;const auto status=read_input<uint8_t>(fs::path(argv[1])/"status.bin",N);
    vector<vector<float>> B(256);
    ifstream f(argv[3]);string line;
    vector<Job> jobs;
    while(getline(f,line)){
        istringstream row(line);Job p;int j;double a;
        int x,y;
        if(!(row>>p.id>>x>>y))throw runtime_error("bad job");
        if(x==-1){
            if(y<=0||y>32)throw runtime_error("bad group size");
            for(int z=0;z<y;z++){
                if(!(row>>j)||j<1||j>N||status[j-1])throw runtime_error("bad cell");
                p.targets.push_back(j);
            }
        }else p.targets={x,y};
        while(row>>j>>a){
            if(j<0||j>=256||!isfinite(a)||abs(a)>.500001)throw runtime_error("weight");
            if(B[j].empty())B[j]=read_input<float>(fs::path(argv[2])/(to_string(j)+".bin"),N*nodes);
            p.weights.emplace_back(j,a);
        }
        jobs.push_back(p);
    }
    vector<string> records(jobs.size());
    #pragma omp parallel for schedule(dynamic,1)
    for(int k=0;k<int(jobs.size());k++){
        const auto& p=jobs[k];int n=int(p.targets.size()),limit=n==2?32:64;
        vector<float> v(N*nodes,0.);
        for(auto [j,a]:p.weights)for(int i=0;i<N*nodes;i++)v[i]+=B[j][i]*a;
        vector<pair<double,int>> rank;
        for(int i=0;i<N;i++)if(!status[i]){
            auto r=&v[i*nodes];auto [lo,hi]=minmax_element(r,r+nodes);
            rank.emplace_back(find(p.targets.begin(),p.targets.end(),i+1)!=p.targets.end()?-1.e8:*lo-*hi,i);
        }
        partial_sort(rank.begin(),rank.begin()+limit,rank.end());
        int miss=0,extra=0;double peak=-300;bool invalid=false;
        for(int i=0;i<limit;i+=8){
            const Tree* models[8];Neuron cells[8];Field field[8]{};
            for(int l=0;l<8;l++){
                int q=rank[i+l].second;
                auto& ax=*m.model[q];models[l]=&ax;ax.reset(cells[l]);
                auto r=&v[q*nodes];auto& src=field[l].source;
                for(int j=1;j<nodes;j++){
                    int a=ax.parent[j];double y=ax.edge[j]*(double(r[j])-r[a]);
                    src[a]+=y;src[j]-=y;
                }
            }
            integrate(models,cells,field,0,350,nullptr);
            for(int l=0;l<8;l++){
                auto& r=cells[l].seen;invalid|=r.invalid;
                if(i+l<n)miss+=!r.full(350);
                else{
                    extra+=*max_element(begin(r.hits),end(r.hits))>0;
                    peak=max(peak,r.somaPeak);
                }
            }
        }
        ostringstream out;out<<p.id<<" "<<invalid<<" "<<miss<<" "<<extra<<" "<<peak<<"\n";
        records[k]=out.str();
    }
    ofstream dest(argv[4]);for(auto &s:records)dest<<s;
    return !dest;
}
