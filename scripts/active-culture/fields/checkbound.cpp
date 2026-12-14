#define VOLUME_ENGINE_ONLY
#include "../volume/active.cpp"
#include "../scaling/quiet.hpp"
int main(){
    Models m;
    for(auto& tree:m.trees){
        auto &ax=*tree;Neuron cell;ax.reset(cell);
        cout<<max_element(ax.rest.begin(),ax.rest.begin()+ax.count,[](auto x,auto y){return x.v<y.v;})->v;
        cout<<" "<<scaling::quiet(ax,cell)<<" "<<scaling::ceiling(ax)<<endl;
    }
}
