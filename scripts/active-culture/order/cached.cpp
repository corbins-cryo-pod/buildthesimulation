// Each cache lives for only one input geometry. A field is reused only
// when every source ID, amplitude and summation order is identical.
#define TIMING_ENGINE_ONLY
#include "../timing/multiplex.cpp"
using Pattern=vector<pair<int,double>>;
int main(int argc,char** argv){
 try{
    if(argc!=4)throw runtime_error("usage: cached inward schedule output");
    fs::path f=argv[1],dest=argv[3];fs::create_directories(dest);
    auto X=read_input<Point>(f/"points.bin",N*nodes);
    auto poses=read_input<Pose>(f/"pose.bin",N);
    Models m;Case trial(m,f,false);if(trial.edges!=1000000)throw runtime_error("graph");
    map<Pattern,vector<float>> cache;
    ifstream plan(argv[2]);if(!plan)throw runtime_error("no schedule");string line;
    while(getline(plan,line)){
        istringstream row(line);string tag;int slots,spacing,syn;
        if(!(row>>tag>>slots>>spacing>>syn)||slots<1||slots>15||tag.find_first_not_of("0123456789abcdefghijklmnopqrstuvwxyz_-")!=string::npos)throw runtime_error("schedule");
        auto path=dest/(tag+".csv");if(fs::exists(path))continue;
        double start=omp_get_wtime();
        Run run(trial,slots,spacing,syn!=0);
        vector<Pattern> patterns(slots);
        int cell,slot;double amp;
        while(row>>cell){
            if(!(row>>slot>>amp)||cell<=0||cell>N||slot<0||slot>=slots||!isfinite(amp)||amp<0||amp>.800001||run.slot[cell-1]!=-1)throw runtime_error("command");
            run.slot[cell-1]=slot;run.order.push_back(cell);
            if(!amp)continue;
            patterns[slot].push_back({cell,amp});
            for(int j=0;j<3;j++){
                auto p=poses[cell-1].site[j];
                run.contacts[slot].push_back({p[0],p[1],p[2],amp*(j?-.5:1.)});
            }
        }
        if(!row.eof())throw runtime_error("malformed");
        run.playWith([&](int s)->const vector<float>&{
            auto& v=cache[patterns[s]];
            if(v.empty())v=field(X,run.contacts[s]);
            return v;
        });
        run.report(path);cout<<omp_get_wtime()-start<<"s\n"<<flush;
    }
 }catch(const exception& e){cerr<<e.what()<<"\n";return 1;}
}
