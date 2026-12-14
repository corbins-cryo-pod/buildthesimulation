#pragma once
// Optional event-only acceleration for one fixed pulse from rest.
// Integrate every cell through the entire applied waveform. After that,
// defer only states for which the no-input upper bound excludes a spike.
// At the first queued synapse catch up before processing the input block.
namespace scaling {
#ifdef FIELD_QUIET_LIMIT
constexpr double top=FIELD_QUIET_LIMIT,bottom=-90.,nmin=.267;
#else
constexpr double top=-73.,bottom=-90.,nmin=.267;
#endif
double ceiling(const Tree& ax){
    Vec v{},m{},D{},rhs{};
    for(int i=0;i<ax.count;i++){
        v[i]=top; m[i]=ax.rate[i][int(50*top)].m;
        if(ax.rate[i][int(50*bottom)].n<nmin)throw runtime_error("gate floor");
    }
    double peak=top;
    for(int t=block;t<horizon;t++){
        for(int j=0;j<ax.count;j++){
            const auto& g=ax.rate[j][int(nearbyint(50*v[j]))];
            m[j]=max(m[j],g.m);
            const double gn=ax.na[j]*m[j],gk=ax.k[j]*sq(sq(sq(nmin)));
            D[j]=ax.diag[j]+gn+gk;
            rhs[j]=ax.cap[j]*v[j]+70*gn-90*gk-75*ax.leak[j];
        }
        for(int j=ax.count-1;j>0;j--){
            int p=ax.parent[j];double f=ax.edge[j]/D[j];
            D[p]-=f*ax.edge[j];rhs[p]+=f*rhs[j];
        }
        v[0]=rhs[0]/D[0];
        for(int j=1;j<ax.count;j++)v[j]=(rhs[j]+ax.edge[j]*v[ax.parent[j]])/D[j];
        for(int j=0;j<ax.count;j++){
            v[j]+=1.e-7;
            if(!(v[j]>=bottom&&v[j]<-40))throw runtime_error("inconclusive envelope");
            peak=max(peak,v[j]);
        }
    }
    return peak;
}
bool quiet(const Tree& ax,const Neuron& c){
    if(c.ge!=0||c.gi!=0||c.seen.invalid||!c.release.empty())return false;
    for(int j=0;j<ax.count;j++){
        const auto& s=c.state[j];
        if(!(s.v>=bottom&&s.v<=top&&s.m>=0&&s.m<=ax.rate[j][int(50*top)].m&&
             s.n>=nmin&&s.n<=1&&s.h>=0&&s.h<=1))return false;
    }
    return true;
}
void advance(Case& trial,const vector<int>& active,int lo,int hi,Input* pending){
    if(active.empty())return;
    #pragma omp parallel for schedule(static)
    for(int i=0;i<int(active.size());i+=8){
        Neuron cells[8];Field fields[8];Input in[8]{};const Tree* models[8];
        for(int k=0;k<8;k++){
            const int j=active[min(i+k,int(active.size())-1)];
            models[k]=trial.m.model[j];cells[k]=trial.cells[j];fields[k]=trial.fields[j];
            if(pending)in[k]=pending[j];
        }
        integrate(models,cells,fields,lo,hi,pending?in:nullptr);
        for(int k=0;k<8&&i+k<int(active.size());k++){
            const int j=active[i+k];trial.cells[j]=move(cells[k]);
            if(pending)pending[j]=Input{};
        }
    }
}
void simulate(Case& trial){
    static_assert(block==50&&horizon==1500);
    vector<Input> pending(3*N);
    vector<int> active,wake;vector<uint8_t> asleep(N);
    #pragma omp parallel for schedule(static)
    for(int i=0;i<N;i+=8)
        integrate(&trial.m.model[i],&trial.cells[i],&trial.fields[i],0,block,&pending[i]);
    for(int i=0;i<N;i++){
        if(quiet(*trial.m.model[i],trial.cells[i]))asleep[i]=1;
        else active.push_back(i);
    }
    for(int t=block;t<horizon;t+=block){
        advance(trial,active,t,t+block,&pending[t/block%3*N]);
        wake.clear();
        for(int k:active){
            auto& cell=trial.cells[k];
            if(cell.seen.invalid)throw runtime_error("invalid state");
            for(auto [step,branch]:cell.release)for(const auto& edge:trial.output[k][branch]){
                int when=step+edge.delay;
                if(when>=horizon)continue;
                if(when<t+block||when>=t+3*block)throw runtime_error("bad queue");
                auto& in=pending[when/block%3*N+edge.target];
                (trial.m.inhibitory[k]?in.i:in.e)[when%block]+=edge.g;
                ++trial.transmissions;
                if(asleep[edge.target]){asleep[edge.target]=0;wake.push_back(edge.target);}
            }
            cell.release.clear();
        }
        if(!wake.empty()){
            advance(trial,wake,block,t+block,nullptr);
            for(int k:wake){
                const auto& r=trial.cells[k].seen;
                if(r.invalid||max({r.body,r.shaft,r.tip,r.side[0],r.side[1]})>=0)
                    throw runtime_error("silent bound contradicted");
            }
            active.insert(active.end(),wake.begin(),wake.end());sort(active.begin(),active.end());
        }
    }
}
}
