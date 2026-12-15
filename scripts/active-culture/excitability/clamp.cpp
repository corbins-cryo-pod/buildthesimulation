// Isolated somatic current clamp. Reuse the production Hines solver and gating equations.
#include "../network/tree.hpp"
#include <sstream>
#include <string>
struct Case {
  double bias,amp,pre,width,post,el,area,load,cm,gl,na,k,ais,somaNa,adapt,tau,transient;
};
string trial(const Tree& original,Case z,bool traces){
  Tree t=original;
  const double h=t.table.dt;
  Neuron n; t.reset(n);
  Field f{};
  for(int i=0;i<t.count;i++){
    bool dend=i<t.soma;
    double area=dend?z.area:1;
    t.cap[i]*=area*z.cm;t.leak[i]*=area*z.gl;
    t.na[i]*=area*(i>t.soma+2&&i<=t.ais?z.ais:i==t.soma?z.somaNa:i<t.soma?z.na:1.);
    t.k[i]*=area*(i<=t.soma?z.k:1.);
    if(i<=t.soma)t.edge[i]*=z.load;
    // Rebuild the Hines diagonal after changing conductances.
    t.diag[i]=t.cap[i]+t.leak[i]+t.edge[i];
    if(i)t.diag[t.parent[i]]+=t.edge[i];
    if(z.el!=-75){const auto& r=t.rate[i][lround(50*z.el)];n.state[i]={z.el,r.m,r.h,r.n};}
    f.source[i]=(z.el+75)*t.leak[i];
  }
  double tonic=f.source[t.soma],dec=exp(-h/z.tau),prev=-1e6,peak=-1e6;
  // Optional, exploratory transient outward conductance. n.gi is only a solver
  // slot here. The -10*g adjustment below moves its reversal from -80 to -90 mV.
  double after=0, activation=0,available=1;
  const double rateA=-expm1(-h/3),rateB=-expm1(-h/135);
  int pre=lround(z.pre/h),width=lround(z.width/h),post=lround(z.post/h);
  double baseline=0;int early=0;
  vector<double> times,vs;
  ostringstream out;out<<setprecision(9);
  for(int j=-lround(100./h)-pre;j<=width+post;j++){
    double v=n.state[t.soma].v;
    if(j>=-pre&&traces)out<<v<<" ";
    if(j>=-lround(20/h)&&j<0)baseline+=v/lround(20/h);
    if(j>=0&&j<width+lround(10/h))peak=max(peak,v);
    for(double q:{1.,3.,10.,20.,50.,100.,150.,200.,250.,300.,350.,400.,450.,500.,550.,600.,650.,700.,750.,800.,850.,900.,950.,990.})if(j==lround(q/h))vs.push_back(v);
    if(j==width+post)break;
    if(z.transient){
      activation+=rateA*(1/(1+exp(-(v+72)/5))-activation);
      available+=rateB*(1/(1+exp((v+78)/3))-available);
    }
    n.gi=after+z.transient*.001*activation*available;
    f.source[t.soma]=tonic+.001*(z.bias+(j>=0&&j<width?z.amp:0.))-10*n.gi;
    if(!t.tick(n,f,1))return "INVALID";
    after*=dec;
    double b=n.state[t.soma].v;
    if(v< -25&&b>=-25){
      double x=(j+(-25-v)/(b-v))*h;
      if(x-prev>=2){
        if(x<0)early++;
        else if(x<z.width+10)times.push_back(x);
        prev=x;after+=z.adapt*.001;
      }
    }
  }
  if(!traces){
    out<<early<<" "<<baseline<<" "<<peak<<" "<<times.size();
    for(double t:times)out<<" "<<t;
    out<<" |";for(double v:vs)out<<" "<<v;
  }
  return out.str();
}
int main(int argc,char**argv){
  double h=argc>1?stod(argv[1]):.01;
  Lookup lut(h);Tree model(lut,1.,16,true,1.);
  double shift=argc>3?stod(argv[3]):0;
  for(int a:{0,1})for(int i=-12500;i<=7500;i++){
    auto& g=lut.rates[a][i+12500];Gate r(.02*i-shift,a,h);
    g.h=r.h;g.dh=r.dh;
  }

  int num;
  while(cin>>num){
    vector<Case> tests(num);vector<string> output(num);
    for(auto& z:tests){
      if(!(cin>>z.bias>>z.amp>>z.pre>>z.width>>z.post>>z.el>>z.area>>z.load>>z.cm>>z.gl>>z.na>>z.k>>z.ais>>z.somaNa>>z.adapt>>z.tau>>z.transient))return 1;
      if(z.tau<=0||z.adapt<0)return 1;
    }
    #pragma omp parallel for schedule(dynamic)
    for(int i=0;i<num;i++)output[i]=trial(model,tests[i],argc>2&&string(argv[2])=="trace");
    for(auto& r:output)cout<<r<<"\n";
    cout.flush();
  }
}
