// One shared model per cube. Only the condition columns in protocol.py vary.
#define SYNAPSE_STUDY
#define TIMING_ENGINE_ONLY
#include "options.hpp"
#ifdef SYNAPSE_OBSERVE
#include "record.hpp"
#endif
#include "../timing/multiplex.cpp"
#include <random>
struct Setting{
    string tag;
    int inputs,percent;
    double e,i,p;
    int stream,site,background,drive,blank,branches,rot;
};
struct Link{int target,rank,delay;double base;};
using Table=vector<array<vector<Link>,3>>;
struct Geometry{
    Table graph=Table(N);
    vector<int> label=vector<int>(N),stim=vector<int>(N);
    vector<vector<float>> volts;
    vector<int> member=vector<int>(N,-1);
    Geometry(const fs::path& src,const fs::path& dest,const Case& trial,int seed){
        auto x=read_input<Point>(src/"points.bin",N*nodes);
        auto poses=read_input<Pose>(src/"pose.bin",N);
        iota(label.begin(),label.end(),0);mt19937 rng(41379);
        for(int j=N-1;j>0;--j)swap(label[j],label[rng()%(j+1)]);
        iota(stim.begin(),stim.end(),0);rng.seed(seed+9049);
        for(int j=N-1;j>0;--j)swap(stim[j],stim[rng()%(j+1)]);
        for(int j=0;j<N;j++)if((label[j]<2000)!=trial.m.inhibitory[j])throw runtime_error("phenotype mismatch");
        // Nearest tip of each distinct source, then rank distinct sources.
        const auto& ax=*trial.m.model[0];
        using Candidate=tuple<double,int,int>;
        vector<array<int,500>> incoming(N);
        #pragma omp parallel
        {
            vector<Candidate> list(N);
            #pragma omp for schedule(static)
            for(int i=0;i<N;i++){
                const auto& p=x[i*nodes+ax.soma];
                for(int k=0;k<N;k++){
                    double best=numeric_limits<double>::infinity();int b=0;
                    if(i!=k)for(int j=0;j<3;j++){
                        const auto& v=x[k*nodes+ax.ends[j]];
                        double d=sq(double(p[0])-v[0])+sq(double(p[1])-v[1])+sq(double(p[2])-v[2]);
                        if(d<best){b=j;best=d;}
                    }
                    list[k]={best,k,b};
                }
                nth_element(list.begin(),list.begin()+500,list.end());
                sort(list.begin(),list.begin()+500);
                for(int j=0;j<500;j++)incoming[i][j]=3*get<1>(list[j])+get<2>(list[j]);
            }
        }
        for(int i=0;i<N;i++)for(int j=0;j<500;j++){
            int code=incoming[i][j],k=code/3,b=code%3,id=k*N+i;
            if(k==i)throw runtime_error("self connection");
            graph[k][b].push_back({i,j+1,block+int(unit(id,32)*block),excitatory_uS*(.5+unit(id,33))});
        }
        for(int k=0;k<N;k++)for(int b=0;b<3;b++){
            size_t j=0;const auto& prior=trial.output[k][b];
            for(const auto&v:graph[k][b])if(v.rank<=100){
                auto q=prior.at(j++);
                if(q.target!=v.target||q.delay!=v.delay||q.g!=v.base*(label[k]<2000?2.:1.))throw runtime_error("graph mismatch");
            }
            if(j!=prior.size())throw runtime_error("degree mismatch");
            stable_sort(graph[k][b].begin(),graph[k][b].end(),[](const Link&a,const Link&b){return a.rank<b.rank;});
        }
        ifstream plan(dest/"command.txt");
        string tag;int slots,spacing,syn,cell,slot;double amp;
        if(!(plan>>tag>>slots>>spacing>>syn)||slots!=5||spacing!=100||syn!=1)throw runtime_error("command");
        vector<vector<Contact>> contacts(5);
        while(plan>>cell>>slot>>amp){
            if(cell<1||cell>N||slot<0||slot>=5||member[cell-1]!=-1||!isfinite(amp)||amp<0||amp>.800001)throw runtime_error("source");
            member[cell-1]=slot;
            if(amp)for(int j=0;j<3;j++){
                auto p=poses[cell-1].site[j];
                contacts[slot].push_back({p[0],p[1],p[2],amp*(j?-.5:1.)});
            }
        }
        if(!plan.eof())throw runtime_error("malformed source");
        for(int i=0;i<5;i++){
            if(count(member.begin(),member.end(),i)!=1000)throw runtime_error("group size");
            volts.push_back(field(x,contacts[i]));
        }
    }
};
// Paired uniforms for each presynaptic event and recipient, across probabilities.
static double draw(uint64_t x){
    x+=0x9e3779b97f4a7c15ULL;
    x=(x^(x>>30))*0xbf58476d1ce4e5b9ULL;
    x=(x^(x>>27))*0x94d049bb133111ebULL;
    x^=x>>31;
    return double(x>>11)*0x1p-53;
}
void play(Case& trial,const Geometry& geo,const Setting& cfg,int seed,const fs::path& out){
    Run run(trial,5,100,true);
    const auto& models=trial.m.model;
    const int warm=cfg.background?1000:0;
    sensitivity::onset=warm;sensitivity::blank=cfg.blank;sensitivity::site=cfg.site;
    vector<double> waveform(warm+finish);
    for(int g=0;g<5;g++)for(int q=0;q<50;q++)waveform[warm+100*g+q]=q<20?-1:q>=30?1:0;
    vector<array<int,3>> seq(N);
    vector<array<int,2>> prior(N);
    vector<array<int,2>> incoming(finish);
    vector<int> kicks(N,-1);
    trial.transmissions=0;
    for(int k=0;k<N;k++){
        models[k]->reset(trial.cells[k]);
        if(geo.member[k]>=0){
            run.slot[k]=(geo.member[k]-cfg.rot+5)%5;run.order.push_back(k);
        }
        if(warm&&geo.stim[k]<500)kicks[k]=cfg.background==1?int(800*unit(k,seed)):400;
    }
#ifdef SYNAPSE_OBSERVE
    if(warm)throw runtime_error("recording needs a resting run");
    recording::start(trial.cells.data());
    for(int j=0;j<nodes;j++)recording::volts[0][j]=trial.cells[1].state[j].v;
#endif
    ofstream trace(out.string()+".trace");
    trace<<"tick,ge_nS,gi_nS,mean_soma_mV,mean_tip_mV,occupied_e_ticks,occupied_i_ticks,both,any,prep_soma\n";
    int prep=0;
    for(int t=0;t<warm+finish;t+=block){
        int now=t-warm;
        if(t==warm&&warm)for(auto& c:trial.cells){
            auto &r=c.seen;Track clean{};
            if(r.count>0)prep++;
            clean.below=r.below;
            copy_n(r.lastRelease,3,clean.lastRelease);r=clean;
        }
        if(now>=0){
            double ge=0,gi=0,vs=0,vt=0;
            int nE=0,nI=0,both=0,any=0;
            for(int k:run.order)if(run.slot[k]==4){
                const auto&c=trial.cells[k];ge+=c.ge;gi+=c.gi;
                vs+=c.state[10].v;vt+=c.state[86].v;
                nE+=prior[k][0];nI+=prior[k][1];
                both+=prior[k][0]&&prior[k][1];any+=prior[k][0]||prior[k][1];
            }
            // Mean in nS for exactly 1000 fifth-group members.
            trace<<now<<','<<ge<<','<<gi<<','<<vs/1000<<','<<vt/1000<<','<<nE<<','<<nI<<','<<both<<','<<any<<','<<prep<<'\n';
        }
        bool pulse=cfg.drive&&now>=0&&now<500&&now%100==0;
        if(pulse)run.apply(geo.volts[(now/100+cfg.rot)%5]);
        const auto& F=pulse?trial.fields:run.zero;
        int idx=t/block%3;
        if(now<0)for(int k=0;k<N;k++)if(kicks[k]>=t&&kicks[k]<t+block)run.pending[idx*N+k].e[kicks[k]-t]+=.030;
        if(now>=0&&now<=400)for(int k:run.order)if(run.slot[k]==4){
            auto& p=run.pending[idx*N+k];
            if(now<400)for(int q=0;q<block;q++){
                prior[k][0]+=int(p.e[q]>0);
                prior[k][1]+=int(p.i[q]>0);
            }
        }
        #pragma omp parallel for schedule(static)
        for(int i=0;i<N;i+=8){
            auto p=&run.pending[idx*N+i];
            integrate(&models[i],&trial.cells[i],&F[i],t,t+block,p,waveform.data());
            fill_n(p,8,Input{});
        }
        for(int k=0;k<N;k++){
            auto& c=trial.cells[k];if(c.seen.invalid)throw runtime_error("invalid voltage");
            bool inhibitory=geo.label[k]<cfg.percent*100;
            double gain=inhibitory?2.*cfg.i:cfg.e;
            for(auto [step,b]:c.release){
                if(!gain||(cfg.branches==1&&b)||(cfg.branches==2&&!b))continue;
                int ix=seq[k][b]++;
                for(const auto& link:geo.graph[k][b]){
                    if(link.rank>cfg.inputs)break;
                    int when=step+link.delay;
                    if(when>=warm+finish)continue;
                    if(when<t+block||when>=t+3*block)throw runtime_error("delay");
                    int dest=link.target;
                    uint64_t key=(uint64_t(seed)<<40)^(uint64_t(cfg.stream)<<36)^(uint64_t(ix)<<30)^uint64_t(k*N+dest);
                    if(cfg.p<1&&draw(key)>=cfg.p)continue;
                    auto& v=run.pending[(when/block%3)*N+dest];
                    (inhibitory?v.i:v.e)[when%block]+=gain*link.base;
                    if(when>=warm){
                        trial.transmissions++;
                        if(run.slot[dest]==4)incoming[when-warm][inhibitory]++;
                    }
                }
            }
            c.release.clear();
        }
    }
    trace.close();
    ofstream ticks(out.string()+".arrivals");
    for(auto& pair:incoming)ticks<<pair[0]<<','<<pair[1]<<'\n';
    ticks.close();
#ifdef SYNAPSE_OBSERVE
    ofstream peaks(out.string()+".peaks");
    peaks<<"id,after400,after450\n"<<setprecision(12);
    for(int k:run.order)if(run.slot[k]==4)peaks<<k+1<<','<<recording::peak[0][k]<<','<<recording::peak[1][k]<<'\n';
    peaks.close();
    ofstream alt(out.string()+".alt");
    alt<<"id,mask,first,body,shaft,tip\n";
    for(int h=0;h<2;h++)for(int k=0;k<N;k++){
        auto&v=recording::seen[h][k];
        alt<<k+1<<','<<h<<','<<v.first<<','<<v.body<<','<<v.shaft<<','<<v.tip<<'\n';
    }
    alt.close();
    ofstream vm(out.string()+".voltage");
    vm<<setprecision(10);
    for(int q=0;q<=800;q++){
        vm<<q;
        for(double v:recording::volts[q])vm<<','<<v;
        vm<<'\n';
    }
    vm.close();
#endif
    run.report(out);
}
int main(int argc,char**argv){
 try{
    if(argc!=6)throw runtime_error("usage: solver inputs work seed conditions pattern");
    int seed=stoi(argv[3]);fs::path from=fs::path(argv[1])/argv[3]/"inward",dest=fs::path(argv[2])/argv[3];
    Models m;Case trial(m,from,false);if(trial.edges!=1000000)throw runtime_error("need intact network");
    Geometry geo(from,dest,trial,seed);
    ifstream plan(argv[4]);string line;if(!plan)throw runtime_error("protocol");
    while(getline(plan,line)){
        istringstream row(line);Setting v;
        if(!(row>>v.tag>>v.inputs>>v.percent>>v.e>>v.i>>v.p>>v.stream>>v.site>>v.background>>v.drive>>v.blank>>v.branches>>v.rot))throw runtime_error(line);
        if(v.tag.find_first_not_of("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_")!=string::npos||v.inputs<1||v.inputs>500||v.rot<0||v.rot>4)throw runtime_error(line);
        if(string(argv[5])!="all"&&v.tag!=argv[5])continue;
        auto path=dest/(v.tag+".csv");if(fs::exists(path))continue;
        double start=omp_get_wtime();play(trial,geo,v,seed,path);cout<<seed<<" "<<omp_get_wtime()-start<<" s\n"<<flush;
    }
 }catch(exception&e){cerr<<e.what()<<endl;return 1;}
}
