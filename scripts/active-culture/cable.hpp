// Reduced active cable adapted from Goethals & Brette (2020), doi:10.7554/eLife.53432.
// Distances in um, conductances in uS, time in ms, currents in nA, voltage in mV.
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <fstream>
#include <iostream>
#include <vector>
using namespace std;
constexpr double pi=3.141592653589793;
inline double sq(double x){return x*x;}
struct Gate {
  double m,h,n,dm,dh,dn;
  static double decay(double u,double tau,double dt){
    return -expm1(-dt/(tau*(u==0 ? 1 : 2*tanh(u/2)/u)));
  }
  Gate(double v,bool ais,double dt){
    double a=(v+(ais?35:30))/5,b=(v+(ais?65:60))/5,c=(v+70)/20;
    m=1/(1+exp(-a)); h=1/(1+exp(b)); n=1/(1+exp(-c));
    dm=decay(a,.15/2.8,dt); dh=decay(b,5/2.8,dt); dn=decay(c,1,dt);
  }
};
struct Lookup {
  double dt;
  vector<Gate> rates[2];
  Lookup(double t):dt(t){
    for(int a:{0,1}) for(int i=-12500;i<=7500;i++) rates[a].emplace_back(i*.02,a,t);
  }
};
struct State {double v,m,h,n;};
constexpr int M=200;
using Vec=array<double,M>;
struct Response {
  bool invalid=false,earlySoma=false;
  double soma=-300,axon=-300,tip=-300,any=-300,ts=-1,ta=-1,tt=-1,finalV=-300;
  bool distal()const{return !invalid&&axon>=-20&&tip>=0&&tt>ta&&ta>=0;}
  bool hit()const{return distal()&&soma>=0&&ts>=0;}
  bool veto()const{return invalid||any>=-20||soma>=0||tip>=0;}
};
struct Cell {double x,y,z,angle;int previous;};
struct Field {Vec source;};
// Integral of 1/r over a uniform rectangular source on an insulating plane.
inline double corner(double x,double y,double z){
  return x*asinh(y/sqrt(sq(x)+sq(z)))+y*asinh(x/sqrt(sq(y)+sq(z)))
    -z*atan2(x*y,z*sqrt(sq(x)+sq(y)+sq(z)));
}
inline double potential(double x,double y,double z){
  return 1000/(2*pi*.7*45)*(corner(x+2.5,y+4.5,z)-corner(x-2.5,y+4.5,z)
                         -corner(x+2.5,y-4.5,z)+corner(x-2.5,y-4.5,z));
}
struct Cable {
  const Lookup& table;
  int count=0,soma,probe=-1,ais;
  Vec na,k,cap,leak,diag,edge{},along,high;
  array<const Gate*,M> rate;
  array<State,M> rest;
  double last=0;
  void add(double d,double length,double pos,double z,bool body,bool initial,double scale){
    int i=count++;
    if(i>=M) throw runtime_error("mesh overflow");
    // Integrated axial resistance to the two half-segment centers.
    double half=body?0:.01*100*length*.5/(pi*sq(d/2));
    if(i) edge[i]=1/(last+half);
    last=half;
    double area=pi*d*length;
    along[i]=pos; high[i]=z;
    cap[i]=area*.9e-5/table.dt;
    leak[i]=area*.01/15000;
    na[i]=area*.01*(initial?.35*scale:body?.025:.005);
    k[i]=area*.01*(initial?.15:body?.025:.005);
    rate[i]=table.rates[initial].data()+12500;
    const Gate &g=rate[i][-3750];
    rest[i]={-75,g.m,g.h,g.n};
  }
  Cable(const Lookup& lut,int refine,double scale,double shaftScale=1,double diameter=30):table(lut){
    // Dendrite represents a vertical load on the opposite pole. Axon leaves
    // soma at x=0, with the sampled AIS midpoint at x=20.
    for(int j=10*refine-1;j>=0;j--) add(6,100./refine,-diameter/2,diameter+(j+.5)*100/refine,false,false,scale);
    soma=count; add(diameter,diameter,-diameter/2,diameter/2,true,false,scale);
    for(int j=0;j<14*refine;j++){
      double s=(j+.5)*2.5/refine;
      add(1,2.5/refine,s,0,false,s>5,scale);
    }
    ais=count-1;
    for(int j=0;j<62*refine;j++){
      double s=35+(j+.5)*7.5/refine;
      if(probe<0&&s>=180)probe=count;
      add(1,7.5/refine,s,0,false,false,scale);
      na[count-1]*=shaftScale;
    }
    for(int i=0;i<count;i++) diag[i]=cap[i]+leak[i]+edge[i]+edge[i+1];
    Field zero{};
    run(zero,0,100,false,nullptr,true);
  }
  Field field(const Cell& c,double ex,double ey)const{
    double u=cos(c.angle),v=sin(c.angle),prev=0;
    Field f;
    for(int i=0;i<count;i++){
      double p=potential(c.x-ex+(along[i]-20)*u,c.y-ey+(along[i]-20)*v,high[i]?high[i]:c.z);
      f.source[i]=0;
      if(i){
        double fluxo=edge[i]*(p-prev);
        f.source[i-1]+=fluxo; f.source[i]-=fluxo;
      }
      prev=p;
    }
    return f;
  }
  Response run(const Field& field,double ua,double duration=5,bool early=true,ostream* trace=nullptr,bool settle=false){
    State a[M]; Vec rhs,inv;
    copy_n(rest.begin(),count,a);
    Response result;
    double dt=table.dt;
    int steps=lround(duration/dt),phase=lround(.2/dt),start=lround(.3/dt),end=lround(.5/dt);
    for(int j=0;j<steps;j++){
      double drive=j<phase?-ua:j>=start&&j<end?ua:0;
      // Rush-Larsen gates, implicit axial + membrane solve (tridiagonal).
      double left=0,lastRhs=0;
      for(int i=0;i<count;i++){
        State& s=a[i];
        if(!(s.v>=-250&&s.v<=150)){result.invalid=true;return result;}
        const Gate& g=rate[i][int(nearbyint(50*s.v))];
        s.m+=g.dm*(g.m-s.m); s.h+=g.dh*(g.h-s.h); s.n+=g.dn*(g.n-s.n);
        double gn=na[i]*s.m*s.h,gk=k[i]*sq(sq(sq(s.n)));
        double mult=edge[i]*left;
        left=inv[i]=1/(diag[i]+gn+gk-edge[i]*mult);
        lastRhs=rhs[i]=cap[i]*s.v+70*gn-90*gk-75*leak[i]+drive*field.source[i]+mult*lastRhs;
      }
      double next=0,peak=-300;
      for(int i=count-1;i>=0;i--){
        next=a[i].v=(rhs[i]+edge[i+1]*next)*inv[i]; peak=max(peak,next);
      }
      double t=(j+1)*dt;
      if(trace) *trace<<t<<','<<a[soma].v<<','<<a[ais].v<<','<<a[probe].v<<','<<a[count-1].v<<','<<peak<<'\n';
      if(j<end&&a[soma].v>=0)result.earlySoma=true;
      if(j>=end){
        result.soma=max(result.soma,a[soma].v);result.axon=max(result.axon,a[probe].v);
        if(a[soma].v>=0&&result.ts<0)result.ts=t;
        result.tip=max(result.tip,a[count-1].v);
        if(a[count-1].v>=0&&result.tt<0)result.tt=t;
        if(a[probe].v>=-20&&result.ta<0)result.ta=t;
        if(t>=.6) result.any=max(result.any,peak);
        result.finalV=peak;
        if(early && t>=.8 && (result.hit()||peak< -68))break;
      }
    }
    if(settle){if(result.veto())throw runtime_error("unstable rest");copy_n(a,count,rest.begin());}
    return result;
  }
};
