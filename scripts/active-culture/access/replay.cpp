#include "source.hpp"
#include "../scaling/quiet.hpp"
#include <sstream>
#include <map>
#include <iomanip>
struct Contact { double x,y,z,a; };
static vector<float> field(const vector<Point>& points,const vector<Contact>& sources){
    // Blocked direct superposition, with independent compartments vectorized.
    vector<float> v(points.size());
    #pragma omp parallel for schedule(static)
    for(int base=0;base<int(points.size());base+=128){
        alignas(64) double x[128],y[128],z[128],s[128]{};
        int lim=min(128,int(points.size())-base);
        for(int i=0;i<lim;i++){auto p=points[base+i];x[i]=p[0];y[i]=p[1];z[i]=p[2];}
        for(auto c:sources){
            #pragma omp simd
            for(int i=0;i<lim;i++){
                double a=x[i]-c.x,b=y[i]-c.y,h=z[i]-c.z;
                double r2=a*a+b*b+h*h;
                s[i]+=c.a/sqrt(r2>9.?r2:9.);
            }
        }
        for(int i=0;i<lim;i++)v[base+i]=float(factor*s[i]);
    }
    return v;
}
int main(int argc,char**argv){
 try {
    if(argc!=3)return 2;
    fs::path folder=argv[1],results=folder/"events";fs::create_directories(results);
    auto X=read_input<Point>(folder/"points.bin",N*nodes);
    auto poses=read_input<Pose>(folder/"pose.bin",N);
    Models models;for(auto& ax:models.trees)scaling::ceiling(*ax);
    Case trial(models,folder,false);if(trial.edges!=N*100)throw runtime_error("edges");
    vector<Outputs> disconnected(N);
    map<string,vector<int>> fitted;
    ifstream plan(argv[2]);if(!plan)throw runtime_error("no plan");
    string line;
    while(getline(plan,line)){
        istringstream row(line);string tag,kind,mode;int delta,fit;double gain;
        if(!(row>>tag>>kind>>delta>>fit>>gain>>mode))throw runtime_error("plan");
        if(tag.find_first_not_of("0123456789abcdefghijklmnopqrstuvwxyz_-")!=string::npos)throw runtime_error("label");
        auto path=results/(tag+".csv");
        if(fs::exists(path))continue;
        auto key=kind+"-"+to_string(fit);
        if(!fitted.count(key)){
            ifstream in(folder/(key+".txt"));int id,level,mask;
            for(int j=1;j<=N;j++){
                if(!(in>>id>>level>>mask)||id!=j||level<0||level>16)throw runtime_error("invalid fit: "+key);
                fitted[key].push_back(level);
            }
        }
        auto start=omp_get_wtime();
        vector<int> targets;vector<int> requested(N);
        vector<Contact> contacts;int id;
        while(row>>id){
            if(id<1||id>N||requested[id-1])throw runtime_error("cell id");
            int i=id-1;requested[i]=1;targets.push_back(i);
            double amp=fitted[key][i]*.05*gain;
            if(!amp)continue;
            const auto& p=poses[i];
            for(int k=0;k<(kind=="local"?3:1);k++){
                auto at=[&](int d){return p.site[k][d]+p.dir[d]*delta;};
                contacts.push_back({at(0),at(1),at(2),amp*(k?-.5:1.)});
            }
        }
        if(!row.eof())throw runtime_error("bad targets");
        auto values=field(X,contacts);
        // Validate the independent blocked path against the calibration kernel.
        for(int j=7;j<int(values.size());j+=122999){
           double check=0;
           for(int i:targets)check+=fitted[key][i]*.05*gain*voltage(X[j],poses[i],kind=="local",delta);
           if(abs(check-values[j])>1.e-5*(1+abs(check)))throw runtime_error("basis mismatch");
        }
        double span=0;
        for(int j=0;j<N;j++){
            auto a=values.data()+j*nodes;
            auto p=minmax_element(a,a+nodes);span=max(span,double(*p.second-*p.first));
        }
        double built=omp_get_wtime()-start;
        if(mode=="off")trial.output.swap(disconnected);
        trial.reset(values,1.);
        if(mode=="full")trial.simulate();else scaling::simulate(trial);
        if(mode=="off")trial.output.swap(disconnected);
        int hit=0,extra=0,hidden=0,fire=0;
        ofstream out(path.string()+".tmp");
        out<<"id,requested,level,soma,shaft,tip,left,right,count,full,first,node,ais,axon,branch,any\n";
        for(int i=0;i<N;i++){
            auto& r=trial.cells[i].seen;
            if(r.invalid)throw runtime_error("invalid state");
            int node=-1,first=0,ais=0,axon=0,branch=0;
            for(int j=0;j<nodes;j++)if(int t=r.hits[j]){
                if(!first||t<first){first=t;node=j;}
                if(j>=13&&j<=24&&(!ais||t<ais))ais=t;
                if(j>=25&&(!axon||t<axon))axon=t;
                if(j>=87&&(!branch||t<branch))branch=t;
            }
            if(!requested[i]&&!first)continue;
            if(requested[i]){hit+=r.full(horizon);fire+=fitted[key][i]>0;}
            else{extra++;hidden+=r.body<=0;}
            out<<i+1<<','<<requested[i]<<','<<(requested[i]?fitted[key][i]:0)<<','<<r.body<<','<<r.shaft
              <<','<<r.tip<<','<<r.side[0]<<','<<r.side[1]<<','<<r.count<<','<<r.full(horizon)
              <<','<<first<<','<<node<<','<<ais<<','<<axon<<','<<branch<<','<<(first>0)<<'\n';
        }
        out.close();if(!out)throw runtime_error("output");
        ofstream meta(results/(tag+".txt"));
        meta<<targets.size()<<" "<<fire<<" "<<hit<<" "<<extra<<" "<<hidden<<" "<<trial.transmissions<<" "<<setprecision(12)<<span<<"\n";
        meta.close();if(!meta)throw runtime_error("metadata");
        fs::rename(path.string()+".tmp",path);
        cout<<folder.filename()<<" "<<tag<<" "<<fire<<" applied "<<hit<<"/"<<targets.size()<<" +"<<extra<<" hidden "<<hidden<<" span "<<span<<" mV, "<<built<<" / "<<omp_get_wtime()-start<<"s\n"<<flush;
    }
 }catch(const exception& e){cerr<<e.what()<<"\n";return 1;}
}
