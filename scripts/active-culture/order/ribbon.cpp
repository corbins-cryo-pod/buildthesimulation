// Replay the same connected model, now driven by finite-volume fields on ribbons.
#define TIMING_ENGINE_ONLY
#include "../timing/multiplex.cpp"
int main(int argc,char** argv){
 try{
    if(argc!=5)throw runtime_error("ribbon tissue fields plan output");
    fs::path basis=argv[2],dest=argv[4];fs::create_directories(dest);
    Models m;Case trial(m,argv[1],false);
    if(trial.edges>=1000000||trial.edges<900000)throw runtime_error("unexpected graph");
    vector<vector<float>> voltage(256);
    ifstream plan(argv[3]);if(!plan)throw runtime_error("missing plan");string line;
    while(getline(plan,line)){
        istringstream row(line);string tag;int k,n;
        if(!(row>>tag>>k>>n)||(k!=1&&k!=4)||n<1||n>100||tag.find_first_not_of("0123456789abcdefghijklmnopqrstuvwxyz_-")!=string::npos)throw runtime_error("invalid plan");
        auto path=dest/(tag+".csv");if(fs::exists(path))continue;
        double start=omp_get_wtime();Run run(trial,k,100,true);
        vector<vector<pair<int,double>>> pads(k);bool used[256]{};
        for(int j=0;j<n;j++){
            int id,s;
            if(!(row>>id>>s)||id<=0||id>N||trial.status[id-1]||run.slot[id-1]!=-1||s<0||s>=k)throw runtime_error("target");
            run.slot[id-1]=s;run.order.push_back(id);
        }
        int pad,s;double amp;
        while(row>>pad){
            if(!(row>>s>>amp)||pad<0||pad>=256||used[pad]||s<0||s>=k||!isfinite(amp)||fabs(amp)>.500001)throw runtime_error("pad");
            used[pad]=true;
            if(voltage[pad].empty())voltage[pad]=read_input<float>(basis/(to_string(pad)+".bin"),N*nodes);
            pads[s].push_back({pad,amp});
        }
        if(!row.eof())throw runtime_error("malformed");
        run.playWith([&](int g){
            vector<double> v(N*nodes,0);
            for(auto [j,a]:pads[g])for(int i=0;i<N*nodes;i++)v[i]+=a*voltage[j][i];
            return vector<float>(v.begin(),v.end());
        });
        for(int i=0;i<N;i++)if(trial.status[i]&&trial.cells[i].seen.body>=0)throw runtime_error("excluded");
        run.report(path);cout<<omp_get_wtime()-start<<"s\n"<<flush;
    }
 }catch(const exception& e){cerr<<e.what()<<"\n";return 1;}
}
