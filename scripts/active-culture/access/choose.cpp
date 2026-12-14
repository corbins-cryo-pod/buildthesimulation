// Every selected amplitude is fit only on the requested neuron.
#include "source.hpp"
int main(int argc,char**argv){
 if(argc!=4)return 2;
 fs::path dir=argv[1];int count=stoi(argv[2]),offset=stoi(argv[3]);
 Models m;
 auto X=read_input<Point>(dir/"points.bin",N*nodes);
 auto positions=read_input<Pose>(dir/"pose.bin",N);
 ifstream order(dir/"order.txt");
 vector<int> ids(count);for(auto& i:ids){order>>i;--i;}
 for(int tripole:{1,0}){
    #ifdef LOCAL_ONLY
    if(!tripole) continue;
    #endif
    string label=string(tripole?"local":"single")+"-"+to_string(offset);
    if(fs::exists(dir/(label+".txt")))continue;
    vector<int> chosen(N),masks(N);
    double start=omp_get_wtime();
    #pragma omp parallel for schedule(dynamic,8)
    for(int p=0;p<count;p+=8){
        Neuron cells[8];const Tree* a[8];Field fields[8]{};double v[8][nodes];
        for(int k=0;k<8;k++){
            int id=ids[min(count-1,p+k)];a[k]=m.model[id];
            for(int j=0;j<nodes;j++)v[k][j]=voltage(X[id*nodes+j],positions[id],tripole,offset);
        }
        // Leading phase negative. Evaluate each grid point at the target only.
        for(int level=1;level<=16;level++){
            for(int k=0;k<8;k++){
                fields[k]=Field{};a[k]->reset(cells[k]);
                for(int j=1;j<nodes;j++){
                    int i=a[k]->parent[j];
                    double d=a[k]->edge[j]*(double(float(level*.05*v[k][j]))-float(level*.05*v[k][i]));
                    fields[k].source[i]+=d;fields[k].source[j]-=d;
                }
            }
            integrate(a,cells,fields,0,350,nullptr);
            for(int k=0;k<8&&p+k<count;k++){
                if(cells[k].seen.invalid)abort();
                if(cells[k].seen.full(350))masks[ids[p+k]]|=1<<(level-1);
            }
        }
        for(int k=0;k<8&&p+k<count;k++){
            int id=ids[p+k],bits=masks[id];
            if(bits){int q=__builtin_ctz(bits)+1;chosen[id]=q+((bits>>q)&1);}
        }
    }
    ofstream out(dir/(label+".tmp"));int ok=0;
    for(int i=0;i<N;i++){out<<i+1<<" "<<chosen[i]<<" "<<masks[i]<<"\n";ok+=chosen[i]!=0;}
    out.close();if(!out)throw runtime_error("cannot write choices");
    fs::rename(dir/(label+".tmp"),dir/(label+".txt"));
    cout<<dir<<" "<<label<<" fitted "<<ok<<"/"<<count<<" "<<omp_get_wtime()-start<<"s\n"<<flush;
 }
}
