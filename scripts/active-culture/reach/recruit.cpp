#define REACH_LOG
#define SCALING_EVENTS
// Apply a sparse command bank from rest. Defer quiet cells under the verified
// no-input envelope or use full time stepping for a reference replay.
#define VOLUME_ENGINE_ONLY
#include "../volume/active.cpp"
#include <sstream>
#ifdef SCALING_EVENTS
#include "../scaling/quiet.hpp"
#endif
int main(int argc,char** argv){
 try {
    if(argc<5||argc>6)throw runtime_error("usage: recruit CASE BASIS PLAN OUT [off|full]");
    static_assert(nodes==123);
    string mode=argc==6?argv[5]:"connected";
    Models models;
    Case trial(models,argv[1],false);
#ifdef SCALING_EVENTS
    for(auto& tree:models.trees)cerr<<"ceiling "<<scaling::ceiling(*tree)<<" mV\n";
#endif
    if(mode=="off"){
        for(auto& cell:trial.output)for(auto& tip:cell)tip.clear();
        trial.edges=trial.inhibitory_edges=0;
    }else if(mode!="connected"&&mode!="full")throw runtime_error("unknown mode");
    fs::path basis=argv[2], out=argv[4];
    vector<vector<float>> B(256);
    ifstream file(argv[3]);
    if(!file)throw runtime_error("missing plan");
    fs::create_directories(out);
    string line;
    while(getline(file,line)){
        istringstream row(line);
        string slug; if(!(row>>slug))continue;
        if(slug.find_first_not_of("0123456789abcdefghijklmnopqrstuvwxyz_-")!=string::npos)throw runtime_error("command ID");
        const auto path=out/(slug+".csv");
        if(fs::exists(path))continue;
        double start=omp_get_wtime(),amp;
        vector<double> v(N*nodes,0);
        int p;bool used[256]{};
        while(row>>p){
            if(p<0||p>=256||used[p])throw runtime_error("channel ID");
            used[p]=true;
            if(!(row>>amp)||!isfinite(amp)||abs(amp)>.500001)throw runtime_error("invalid amplitude");
            if(!amp)continue;
            if(B[p].empty())B[p]=read_input<float>(basis/(to_string(p)+".bin"),N*nodes);
            for(int i=0;i<N*nodes;i++)v[i]+=amp*B[p][i];
        }
        if(!row.eof())throw runtime_error("malformed plan");
        trial.reset(vector<float>(v.begin(),v.end()),1.);
        if(mode=="full")trial.simulate();
        else scaling::simulate(trial);
        ofstream f(path.string()+".tmp");
        f<<"cell,soma,shaft,tip,sideA,sideB,count,full";
        for(int j=0;j<nodes;j++)f<<",n"<<j;
        f<<"\n";
        int full=0,any=0;
        for(int i=0;i<N;i++){
            const auto& r=trial.cells[i].seen;
#ifdef SCALING_EVENTS
            if(!r.invalid&&r.somaPeak==-300)continue;
#endif
            if(r.invalid||!isfinite(r.somaPeak)||r.somaPeak<=-250||r.somaPeak>=150)throw runtime_error("invalid voltage");
            if(r.shaft<=0&&*max_element(begin(r.hits),end(r.hits))==0)continue;
            if(trial.status[i])throw runtime_error("excluded response");
            full+=r.full(horizon); any+=max({r.body,r.tip,r.side[0],r.side[1]})>0;
            f<<i+1<<','<<r.body<<','<<r.shaft<<','<<r.tip<<','<<r.side[0]<<','<<r.side[1]<<','<<r.count<<','<<r.full(horizon);
            for(int t:r.hits)f<<','<<t;
            f<<'\n';
        }
        f.close();if(!f)throw runtime_error("failed write");
        ofstream meta(out/(slug+".txt"));
        meta<<trial.edges<<' '<<trial.inhibitory_edges<<' '<<trial.transmissions<<' '<<full<<' '<<any<<'\n';
        meta.close();if(!meta)throw runtime_error("failed metadata");
        fs::rename(path.string()+".tmp",path);
        cerr<<slug<<" "<<full<<" full "<<any<<" any, "<<trial.transmissions<<" transmissions, "<<omp_get_wtime()-start<<"s\n";
    }
 }catch(const exception& e){cerr<<e.what()<<"\n";return 1;}
}
