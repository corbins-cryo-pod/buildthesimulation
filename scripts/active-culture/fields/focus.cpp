// Minimum-amplitude target-only search. No neighbouring neuron enters the choice.
#define VOLUME_ENGINE_ONLY
#include "../volume/active.cpp"
#include <sstream>
int main(int argc,char** argv){
    if(argc!=4)return 2;
    Models models;
    auto X=read_input<Point>(fs::path(argv[1])/"points.bin",N*nodes);
    ifstream file(argv[2]);int id;
    vector<int> ids;while(file>>id)ids.push_back(id-1);
    vector<string> data(ids.size());
    #pragma omp parallel for schedule(dynamic)
    for(int i=0;i<int(ids.size());i++){
        ostringstream out;auto q=ids[i];auto& ax=*models.model[q];
        auto x=X.data()+q*nodes;
        for(int sigma:{6,15,30,60}){
            double v[nodes];int best=0;
            for(int j=0;j<nodes;j++){
                double d2=0;for(int k=0;k<3;k++)d2+=sq(double(x[j][k])-x[18][k]);
                v[j]=float(200*exp(-d2/(2.*sigma*sigma)));
            }
            for(int mag=5;mag<=100&&!best;mag+=5)for(int a:{mag,-mag}){
                Field f{};Neuron n;ax.reset(n);
                for(int j=1;j<nodes;j++){
                    int p=ax.parent[j];
                    double flux=ax.edge[j]*(double(float(v[j]*a/200.))-float(v[p]*a/200.));
                    f.source[p]+=flux;f.source[j]-=flux;
                }
                ax.window(n,f,0,350,nullptr,nullptr,false);
                if(n.seen.full(350)){best=a;break;}
            }
            out<<q+1<<' '<<sigma<<' '<<best<<'\n';
        }
        data[i]=out.str();
    }
    ofstream results(argv[3]);for(auto &r:data)results<<r;return !results;
}
