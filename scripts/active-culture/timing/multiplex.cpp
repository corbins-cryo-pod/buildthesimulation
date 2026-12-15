#include "../access/source.hpp"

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
// One uninterrupted simulation per command. 22 ms covers 15 ms after the
// final pulse onset even with eight slots spaced one millisecond apart.
constexpr int finish=2200;
struct Run{
    Case& trial;
    vector<Input> pending=vector<Input>(3*N);
    vector<Field> zero=vector<Field>(N);
    double secondary[finish]{};
    vector<int> slot=vector<int>(N,-1);
    vector<vector<Contact>> contacts;
    vector<int> order;
    int gap;
    bool synapses;
    Run(Case& x,int slots,int spacing,bool on):trial(x),contacts(slots),gap(spacing),synapses(on){
        if(gap%block||gap<block||(slots-1)*gap>finish-horizon)throw runtime_error("timing");
        for(int i=1;i<slots;i++)for(int j=0;j<block;j++)
            secondary[i*gap+j]=(j<20?-1:j>=30?1:0);
    }
    void apply(const vector<float>& v){
        // A new spatial field alone changes at each onset. Membrane gates,
        // spikes, refractory history, queued releases and synaptic currents persist.
        for(int i=0;i<N;++i){
            const auto& ax=*trial.m.model[i];auto& src=trial.fields[i].source;
            fill(src.begin(),src.end(),0.);
            const float* w=v.data()+i*nodes;
            for(int j=1;j<nodes;j++){
                int p=ax.parent[j];double d=ax.edge[j]*(double(w[j])-w[p]);
                src[p]+=d;src[j]-=d;
            }
        }
    }
    // A fixed pulse train may use an analytic field or a combination of
    // finite-volume basis fields. The membrane and network clocks are shared.
    template<typename Source> void playWith(Source provider){
        trial.transmissions=0;
        for(int i=0;i<N;i++)trial.m.model[i]->reset(trial.cells[i]);
        for(int t=0;t<finish;t+=block){
            bool pulse=t%gap==0&&t/gap<int(contacts.size());
            if(pulse)apply(provider(t/gap));
            const auto& F=pulse?trial.fields:zero;
            int slotId=(t/block)%3;
            #pragma omp parallel for schedule(static)
            for(int i=0;i<N;i+=8){
                auto p=&pending[slotId*N+i];
                integrate(&trial.m.model[i],&trial.cells[i],&F[i],t,t+block,p,secondary);
                fill_n(p,8,Input{});
            }
            for(int k=0;k<N;k++){
                auto& c=trial.cells[k];
                if(c.seen.invalid)throw runtime_error("invalid voltage");
                if(synapses)for(auto [step,branch]:c.release)for(auto& e:trial.output[k][branch]){
                    int when=step+e.delay;
                    if(when>=finish)continue;
                    if(when<t+block||when>=t+3*block)throw runtime_error("delay queue");
                    auto& u=pending[(when/block%3)*N+e.target];
                    (trial.m.inhibitory[k]?u.i:u.e)[when%block]+=e.g;
                    trial.transmissions++;
                }
                c.release.clear();
            }
        }
    }
    void play(const vector<Point>& X){
        playWith([&](int s){return field(X,contacts[s]);});
    }
    void report(fs::path path){
        ofstream out(path.string()+".tmp");
        out<<"id,slot,first,body,shaft,tip,branch,distal,soma_count,full,early,clean\n";
        int good=0,full=0,early=0,extra=0,hidden=0,probes=0;
        for(int i=0;i<N;i++){
            auto& r=trial.cells[i].seen;
            int first=0,branch=0,distal=0;
            for(int j=0;j<nodes;j++)if(int t=r.hits[j]){
                if(first==0||first>t)first=t;
                if(j>=25&&(!distal||t<distal))distal=t;
                if(j>=87&&(!branch||t<branch))branch=t;
            }
            if(!first&&slot[i]<0)continue;
            if(!isfinite(r.somaPeak)||r.invalid||r.somaPeak<=-250||r.somaPeak>=150)throw runtime_error("invalid event");
            bool hit=r.full(finish),pre=slot[i]>=0&&first&&first<=slot[i]*gap;
            if(slot[i]>=0){full+=hit;early+=pre;good+=hit&&!pre;probes++;}
            else{extra++;hidden+=r.body<=0;}
            out<<i+1<<','<<slot[i]<<','<<first<<','<<r.body<<','<<r.shaft<<','<<r.tip<<','<<branch<<','<<distal<<','<<r.count<<','<<hit<<','<<pre<<','<<(slot[i]>=0&&hit&&!pre)<<'\n';
        }
        out.close();if(!out)throw runtime_error("file");
        if(probes!=int(order.size()))throw runtime_error("missing target");
        ofstream meta(path.string()+".txt");meta<<probes<<" "<<good<<" "<<full<<" "<<early<<" "<<extra<<" "<<hidden<<" "<<trial.transmissions<<"\n";meta.close();
        fs::rename(path.string()+".tmp",path);
        cout<<path.stem()<<" valid "<<good<<" full "<<full<<" early "<<early<<" extras "<<extra<<" hidden "<<hidden<<" "<<trial.transmissions<<" tx, ";
    }
};
#ifndef TIMING_ENGINE_ONLY
int main(int argc,char** argv){
 try{
    if(argc!=4)throw runtime_error("usage: multiplex inward-folder commands results-folder");
    fs::path f=argv[1],dest=argv[3];fs::create_directories(dest);
    auto X=read_input<Point>(f/"points.bin",N*nodes);
    auto poses=read_input<Pose>(f/"pose.bin",N);
    Models m;Case trial(m,f,false);if(trial.edges!=1000000)throw runtime_error("graph");
    ifstream plan(argv[2]);if(!plan)throw runtime_error("no commands");string line;
    while(getline(plan,line)){
        istringstream row(line);string tag;int slots,spacing,syn;
        if(!(row>>tag>>slots>>spacing>>syn)||slots<1||slots>8||tag.find_first_not_of("0123456789abcdefghijklmnopqrstuvwxyz_-")!=string::npos)throw runtime_error("plan");
        auto path=dest/(tag+".csv");if(fs::exists(path))continue;
        double start=omp_get_wtime();
        Run run(trial,slots,spacing,syn!=0);
        int cell,slot;double amp;
        while(row>>cell){
            if(!(row>>slot>>amp)||cell<=0||cell>N||slot<0||slot>=slots||!isfinite(amp)||amp<0||amp>.800001||run.slot[cell-1]!=-1)throw runtime_error("command");
            run.slot[cell-1]=slot;run.order.push_back(cell);
            if(!amp)continue;
            for(int j=0;j<3;j++){
                auto p=poses[cell-1].site[j];
                run.contacts[slot].push_back({p[0],p[1],p[2],amp*(j?-.5:1.)});
            }
        }
        if(!row.eof())throw runtime_error("malformed plan");
        run.play(X);run.report(path);cout<<omp_get_wtime()-start<<"s\n"<<flush;
    }
 }catch(const exception& e){cerr<<e.what()<<"\n";return 1;}
}
#endif
