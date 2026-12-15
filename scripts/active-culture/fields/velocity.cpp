// Check peak timing AND uninterrupted threshold crossings for motor-free somatic drive.
// The gain only multiplies distal axonal sodium conductance. Other parameters are frozen.
#include "../network/tree.hpp"
int main(){
 Lookup rates{dt};
 for(double scale:{1.,1.5,2.,2.5,3.,4.,5.,6.}){
    for(int k=0;k<15;k++){
        Tree ax(rates,(.8+.1*(k%5))*(.9+.1*(k/5)),16,true,scale);
        Neuron n;ax.reset(n);Field f{};f.source[ax.soma]=2;
        double peak[M],time[M]{};
        fill_n(peak,M,-1.e3);
        for(int j=0;j<1500;j++){
            if(!ax.tick(n,f,j<300?1.:0.))throw runtime_error("step");
            for(int i=0;i<ax.count;i++)if(n.state[i].v>peak[i]){peak[i]=n.state[i].v;time[i]=(j+1)*dt;}
        }
        cout<<scale<<" "<<k<<" "<<*min_element(peak+25,peak+123);
        for(int j=40;j<=55;j++)cout<<" "<<time[j]<<" "<<peak[j];
        cout<<endl;
    }
 }
}
