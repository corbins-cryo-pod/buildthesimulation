#pragma once
// Passive audit. Two alternative score clocks see the same voltage trajectory.
// Neither edits the biophysical state or the original gate for release.
namespace recording{
struct Gates{int first=0,body=-1,shaft=-1,tip=-1;};
inline Gates seen[2][10000];
inline double peak[2][10000];
inline double volts[801][123];
inline const void* startAddress=nullptr;
inline void start(const void* addr){
    startAddress=addr;
    for(auto& row:peak)for(auto&v:row)v=-300;
    for(auto& table:seen)for(auto &v:table)v=Gates{};
}
template<typename GetV>
inline void observe(int id,int step,int probe,GetV v){
    int t=step+1;
    if(t>400&&v(10)>peak[0][id])peak[0][id]=v(10);
    if(t>450&&v(10)>peak[1][id])peak[1][id]=v(10);
    if(id==1&&t<=800)for(int j=0;j<123;j++)volts[t][j]=v(j);
    for(int a=0;a<2;a++){
        if(a==0&&step<450&&step%100<50)continue;
        Gates&g=seen[a][id];
        if(!g.first)for(int j=0;j<123;j++)if(v(j)>=0){g.first=t;break;}
        if(g.body<0&&v(10)>=0)g.body=t;
        if(g.shaft<0&&v(probe)>=-20)g.shaft=t;
        if(g.tip<0&&v(86)>=0)g.tip=t;
    }
}
}
