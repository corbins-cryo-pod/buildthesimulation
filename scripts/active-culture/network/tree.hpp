// Model extension. The AIS midpoint and trunk probes retain their earlier definitions.
#pragma once
#include "../field-grid.hpp"
#include <numeric>
#include <iomanip>
#include <cassert>
using XY=pair<double,double>;
constexpr int block=50; // 0.5 ms blocks, also the minimum release delay
constexpr double dt=.01;
struct Pulse {int step,tip;};
struct Track {
#ifdef REACH_LOG
  int hits[123]{};
  void note(int node,int t){if(!hits[node])hits[node]=t;}
#endif
  double somaPeak=-300;
  int body=-1,shaft=-1,tip=-1,side[2]={-1,-1},count=0;
  int lastRelease[3]={-10000,-10000,-10000};
  bool invalid=false,below=true;
  bool full(int end)const{
    return !invalid&&body>0&&body<=end&&shaft>0&&tip>shaft&&tip<=end;
  }
};
struct Neuron {
  array<State,M> state;
  Track seen;
  double ge=0,gi=0;
  vector<Pulse> release;
};
struct Tree : Cable {
  int parent[M]{},fork[2]{},ends[3]{};
  static constexpr int sizeSide[2]={16,20};
  int split=0;
  Tree(const Lookup& rates,double aisScale,double diameter,bool branch,double distalScale=1):
    Cable(rates,1,aisScale,distalScale,diameter){
    for(int j=1;j<count;j++)parent[j]=j-1;
    ends[0]=count-1;split=count;
    if(branch){
      for(int b=0;b<2;b++){
        int origin=ais+1+(b==0?13:34);
        fork[b]=origin;
        double d=b==0?.65:.55;
        // Attach the first daughter half-cylinder to the trunk node center.
        last=0;
        for(int j=0;j<sizeSide[b];j++){
          parent[count]=j?count-1:origin;
          add(d,7.5,(j+.5)*7.5,0,false,false,1);
          na[count-1]*=distalScale;
        }
        ends[b+1]=count-1;
      }
      for(int i=0;i<count;i++)diag[i]=cap[i]+leak[i]+edge[i];
      for(int i=1;i<count;i++)diag[parent[i]]+=edge[i];
      Neuron n;reset(n);
      Field zero{};
      for(int j=0;j<10000;j++)if(!tick(n,zero,0)||n.state[soma].v>=-50)throw runtime_error("unstable equilibrium");
      copy_n(n.state.begin(),count,rest.begin());
    }
  }
  void reset(Neuron& n)const{
    copy_n(rest.begin(),count,n.state.begin());n.ge=n.gi=0;n.seen=Track{};n.release.clear();
  }
  // Hines elimination for a parent-first tree. Synaptic conductances are in uS.
  bool tick(Neuron& cell,const Field& field,double current)const{
    Vec rhs{},D{};
    auto& a=cell.state;
    for(int i=0;i<count;i++){
      auto& s=a[i];
      if(!(s.v>=-250&&s.v<=150))return false;
      const auto& g=rate[i][int(nearbyint(50*s.v))];
      s.m+=g.dm*(g.m-s.m);s.h+=g.dh*(g.h-s.h);s.n+=g.dn*(g.n-s.n);
      double gn=na[i]*s.m*s.h,gk=k[i]*sq(sq(sq(s.n)));
      D[i]=diag[i]+gn+gk;
      rhs[i]=cap[i]*s.v+70*gn-90*gk-75*leak[i]+current*field.source[i];
    }
#ifdef SYNAPSE_STUDY
    if(sensitivity::site==1){
      D[5]+=cell.ge+cell.gi;rhs[5]-=80*cell.gi;
    }else if(sensitivity::site==2){
      D[5]+=cell.ge;D[soma]+=cell.gi;rhs[soma]-=80*cell.gi;
    }else
#endif
    {D[soma]+=cell.ge+cell.gi;rhs[soma]-=80*cell.gi;}
    for(int i=count-1;i>0;i--){
      int p=parent[i];double f=edge[i]/D[i];
      D[p]-=f*edge[i];rhs[p]+=f*rhs[i];
    }
    a[0].v=rhs[0]/D[0];
    for(int i=1;i<count;i++)a[i].v=(rhs[i]+edge[i]*a[parent[i]].v)/D[i];
    return true;
  }
  void window(Neuron& cell,const Field& f,int first,int lastStep,const double* exc=nullptr,
              const double* inh=nullptr,bool release=true,const double* secondary=nullptr)const{
    constexpr int end=50;
    static const double decE=exp(-dt/3.7),decI=exp(-dt/8.6);
    auto& a=cell.state;auto& r=cell.seen;
    for(int j=first;j<lastStep;j++){
      if(exc){cell.ge+=exc[j-first];cell.gi+=inh[j-first];}
      double forcing=j<end?(j<20?-1:j>=30?1:0):(secondary?secondary[j]:0);
      if(!tick(cell,f,forcing)){r.invalid=true;return;}
      cell.ge*=decE;cell.gi*=decI;
#ifdef COMMAND_AUDIT
      if(traceCell==&cell)recordSample(j+1,a[soma].v,a[probe].v,a[ends[0]].v,cell.ge,cell.gi);
#endif
#ifdef SYNAPSE_STUDY
#ifdef SYNAPSE_OBSERVE
      if(recording::startAddress)recording::observe(int(&cell-static_cast<const Neuron*>(recording::startAddress)),j,probe,[&](int node){return a[node].v;});
#endif
      if(sensitivity::masked(j))continue;
      int t=j+1-sensitivity::onset,clockStep=j+1;
#else
      if(j<end)continue;
      int t=j+1,clockStep=t;
#endif
#ifdef REACH_LOG
      for(int k=0;k<count;k++)if(a[k].v>=0)r.note(k,t);
#endif
      r.somaPeak=max(r.somaPeak,a[soma].v);
      if(a[soma].v<-40)r.below=true;
      if(a[soma].v>=0&&r.below){
        r.below=false;r.count++;
        if(r.body<0)r.body=t;
      }
      if(a[probe].v>=-20&&r.shaft<0)r.shaft=t;
      for(int b=0;b<(split==count?1:3);b++){
        double v=a[ends[b]].v;
        if(v>=0){
          int& event=b?r.side[b-1]:r.tip;
          if(event<0)event=t;
          if(release&&r.lastRelease[b]<0){
            cell.release.push_back({clockStep,b});
            r.lastRelease[b]=clockStep;
          }
        }else if(v<-40&&r.lastRelease[b]>=0&&clockStep-r.lastRelease[b]>=200)r.lastRelease[b]=-10000;
      }
    }
  }
  double threshold()const{
    // Total synchronous peak conductance required by this template at rest.
    double lo=0,hi=1;Field zero{};
    for(int j=0;j<14;j++){
      Neuron n;reset(n);n.ge=(lo+hi)/2;
      window(n,zero,50,1550,nullptr,nullptr,false);
      if(n.seen.body>0)hi=(lo+hi)/2;else lo=(lo+hi)/2;
    }
    return hi;
  }
};
// Deterministic assignment independent of the requested targets.
inline double unit(int id,int key){
  uint32_t z=uint32_t(id+1)*0x9e3779b9u+uint32_t(key+1)*0x85ebca6bu;
  z^=z>>16;z*=0x7feb352du;z^=z>>15;z*=0x846ca68bu;z^=z>>16;
  return z/4294967296.;
}
inline vector<XY> positions(const Replay& base,const Tree& ax){
  vector<XY> points(N*ax.count);
  for(int i=0;i<N;i++){
    Cell c=base.cells[i];auto a=points.data()+i*ax.count;
    for(int j=0;j<ax.split;j++){
      double s=ax.along[j]-20;a[j]={c.x+s*cos(c.angle),c.y+s*sin(c.angle)};
    }
    for(int b=0;b<2;b++){
      XY o=a[ax.fork[b]];
      double sign=unit(i,1)<.5?-1:1;
      double theta=c.angle+(b?-sign:sign)*(45+60*unit(i,b+2))*pi/180;
      for(int j=ax.ends[b]+1;j<=ax.ends[b+1];j++)
        a[j]={o.first+ax.along[j]*cos(theta),o.second+ax.along[j]*sin(theta)};
    }
  }
  return points;
}
