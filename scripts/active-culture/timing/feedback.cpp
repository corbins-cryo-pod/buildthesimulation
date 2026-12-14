// Three simultaneous corrections of the spatial optimizer's proposals.
// Each round evaluates only the 3.5 ms direct response of the requested
// cells under the other same-slot sources. No event from a scored replay
// is read. The schedule is frozen before full-network evaluation.
#include "../access/source.hpp"
#include <iomanip>
#include <sstream>
int main(int argc,char**argv){
 if(argc!=5)return 2;
 fs::path f=argv[1];
 auto X=read_input<Point>(f/"points.bin",N*nodes);
 auto pose=read_input<Pose>(f/"pose.bin",N);
 Models m;ifstream levels(f/"local-0.txt");vector<double> base(N);
 for(int i=0;i<N;i++){int id,mag,mask;levels>>id>>mag>>mask;if(id!=i+1)return 3;base[i]=mag*.05;}
 ifstream in(argv[2]);ofstream out(argv[3]),audit(argv[4]);
 out<<setprecision(17);
 audit<<"case,round,slot,input,updated,repaired,unresolved\n";
 string line;
 while(getline(in,line)){
    istringstream stream(line);string tag;int slots,gap,syn;
    stream>>tag>>slots>>gap>>syn;
    vector<int> cell,group;vector<double> proposal;
    double a;int i,g;
    while(stream>>i>>g>>a){cell.push_back(i-1);group.push_back(g);proposal.push_back(a);}
    const int size=cell.size();
    if((size!=1000&&size!=5000)||!syn)return 4;
    vector<double> weight=proposal,matched(size);
    for(int iter=0;iter<3;iter++){
        vector<double> revised=proposal;vector<int> unresolved(size);
        #pragma omp parallel for schedule(dynamic,8)
        for(int r=0;r<size;r+=8){
            double other[8][nodes]{},own[8][nodes]{};
            const Tree* models[8];Neuron test[8];Field voltageField[8];
            bool finished[8]{};
            for(int u=0;u<8;u++){
                int idx=r+u,j=cell[idx];models[u]=m.model[j];
                for(int q=0;q<nodes;q++)own[u][q]=voltage(X[j*nodes+q],pose[j],1,0.);
                for(int n=0;n<size;n++)if(n!=idx&&group[n]==group[idx]){
                    const auto& s=pose[cell[n]];
                    #pragma omp simd
                    for(int q=0;q<nodes;q++)other[u][q]+=weight[n]*voltage(X[j*nodes+q],s,1,0.);
                }
            }
            for(int trial=0;trial<=20;trial++){
                int todo=0;
                for(int u=0;u<8;u++){
                    int n=r+u;
                    auto& ax=*models[u];ax.reset(test[u]);voltageField[u]=Field{};
                    if(finished[u])continue;
                    todo++;
                    const double cap=min(.80,1.20*base[cell[n]]);
                    // One 0.0125 model-µA step below the proposed current
                    // must pass unless the upper bound prevents a reserve.
                    const double amp=min(cap,proposal[n]+(trial-1)*.0125);
                    float v[nodes];
                    for(int q=0;q<nodes;q++)v[q]=float(other[u][q]+own[u][q]*amp);
                    for(int q=1;q<nodes;q++){
                        int p=ax.parent[q];double w=ax.edge[q]*(double(v[q])-v[p]);
                        voltageField[u].source[p]+=w;voltageField[u].source[q]-=w;
                    }
                }
                if(!todo)break;
                integrate(models,test,voltageField,0,350,nullptr);
                for(int u=0;u<8;u++)if(!finished[u]){
                    int n=r+u;
                    double cap=min(.80,1.20*base[cell[n]]);
                    bool ok=test[u].seen.full(350);
                    if(ok||proposal[n]+(trial-1)*.0125>=cap||trial==20){
                        revised[n]=min(cap,proposal[n]+trial*.0125);
                        unresolved[n]=!ok;finished[u]=true;
                    }
                }
            }
        }
        for(int s=0;s<slots;s++){
            double start=0,total=0;int changed=0,miss=0;
            for(int n=0;n<size;n++)if(group[n]==s){
                start+=base[cell[n]];total+=revised[n];changed+=revised[n]>proposal[n]+1.e-8;miss+=unresolved[n];
            }
            if(total>start)for(int n=0;n<size;n++)if(group[n]==s)revised[n]*=start/total;
            audit<<tag<<','<<iter<<','<<s<<','<<start<<','<<total<<','<<changed<<','<<miss<<'\n';
            for(int n=0;n<size;n++)if(group[n]==s)matched[n]=base[cell[n]]*min(1.,total/start);
        }
        weight.swap(revised);
    }
    for(int compare=0;compare<2;compare++){
        if(compare&&slots==1)continue;
        out<<(compare?"equal":"guard")<<tag<<' '<<slots<<' '<<gap<<" 1";
        for(int n=0;n<size;n++)out<<' '<<cell[n]+1<<' '<<group[n]<<' '<<(compare?matched[n]:weight[n]);
        out<<'\n';
    }
 }
 return (!out||!audit)?5:0;
}
