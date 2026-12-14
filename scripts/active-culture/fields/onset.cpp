// Locate first recruitment in two selected field directions without using a target ID.
// This is a screening heuristic. A full network replay determines the outcome.
#define VOLUME_ENGINE_ONLY
#include "../volume/active.cpp"
int main(int argc,char**argv){
    if(argc!=3)return 2;
    Models m;ofstream out(argv[2]);
    for(int j:{0,5}){
        auto U=read_input<float>(fs::path(argv[1])/(to_string(j)+".bin"),N*nodes);
        vector<Field> unit(N);
        for(int i=0;i<N;i++)for(int k=1;k<nodes;k++){
            const Tree& ax=*m.model[i];int parent=ax.parent[k];
            double flux=ax.edge[k]*(double(U[i*nodes+k])-U[i*nodes+parent]);
            auto& f=unit[i].source;f[parent]+=flux;f[k]-=flux;
        }
        double lo=0,hi=400;
        for(int iteration=0;iteration<12;iteration++){
            double level=(lo+hi)/2;
            int hit=0;
            #pragma omp parallel for schedule(static) reduction(+:hit)
            for(int i=0;i<N;i+=8){
                Neuron cells[8];Field f[8]{};
                for(int k=0;k<8;k++){
                    m.model[i+k]->reset(cells[k]);
                    for(int h=0;h<nodes;h++)f[k].source[h]=unit[i+k].source[h]*level/1000.;
                }
                integrate(&m.model[i],cells,f,0,350,nullptr);
                for(auto& cell:cells){
                    if(cell.seen.invalid)throw runtime_error("invalid");
                    hit+=cell.seen.full(350);
                }
            }
            if(hit)hi=level;else lo=level;
            out<<setprecision(14)<<j<<" "<<level<<" "<<hit<<" "<<lo<<" "<<hi<<endl;
        }
    }
}
