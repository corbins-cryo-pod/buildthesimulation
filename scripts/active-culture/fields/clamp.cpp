// Somatic current injection in the actual 123-compartment network cell family.
#define VOLUME_ENGINE_ONLY
#include "../volume/active.cpp"
int main(){
    Models m;
    int id,pre,width,post,stride;double bias,amp;
    while(cin>>id>>pre>>width>>post>>stride>>bias>>amp){
        for(int k=0;k<15;k++){
            auto& ax=*m.trees[k];Neuron n;ax.reset(n);
            Field injection{};injection.source[ax.soma]=.001;
            int spikes=0;double last=-10,latency=-1,base=0;
            cout<<id<<" "<<k;
            for(int j=-10000-pre;j<width+post;j++){
                double a=n.state[ax.soma].v;
                if(!ax.tick(n,injection,bias+(j>=0&&j<width?amp:0.)))throw runtime_error("clamp");
                double b=n.state[ax.soma].v;
                if(j>=-2000&&j<0)base+=a/2000;
                if(j>=0&&j<width+1000&&a< -25&&b>=-25){
                    double t=(j+(-25-a)/(b-a))*dt;
                    if(t-last>=2){if(!spikes)latency=t;last=t;spikes++;}
                }
            }
            cout<<" "<<spikes<<" "<<latency<<" "<<base<<"\n";
        }
    }
}
