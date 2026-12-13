// Spatial corrections derived from a first connected replay, then evaluated
// with all recurrent events recalculated. No changes to cells or target IDs.
#include "assay.hpp"
using Sites=vector<pair<int,double>>;
Sites crossWeights(int site,int delta=4){
 int x=site%columns,y=site/columns;
 Sites list{{site,1}};
 for(auto [dx,dy]:{pair<int,int>{delta,0},{-delta,0},{0,delta},{0,-delta}})
   if(x+dx>=0&&x+dx<columns&&y+dy>=0&&y+dy<rows)list.emplace_back(site+dx+columns*dy,0.);
 for(unsigned i=1;i<list.size();i++)list[i].second=-1./(list.size()-1);
 return list;
}
void applyLimit(Drive& a){
 double pos=0,neg=0;
 for(double& v:a){
  v=clamp(v,-1.2,1.2);if(v>0)pos+=v;else neg-=v;
 }
 if(pos&&neg){
  double m=min({900.,pos,neg});
  for(double& v:a)v*=m/(v>0?pos:neg);
 }
}
int first(const Track& r){
 int t=horizon+1;
 for(int i:{r.body,r.tip,r.side[0],r.side[1]})if(i>0)t=min(t,i);
 return t;
}
vector<double> envelope(){
 vector<double> a(horizon);double positive=0,balance=0;
 for(int t=0;t<740;t++){
   a[t]=clamp(min((t-220)/75.,(740-t)/425.),0.,1.);positive+=a[t];
 }
 for(int t=740;t<1450;t++){a[t]=min(1.,(t-740)/220.);balance+=a[t];}
 for(int t=740;t<1450;t++)a[t]*=-positive/balance;
 if(abs(accumulate(a.begin(),a.end(),0.))>1.e-8)throw runtime_error("charge");
 return a;
}
struct Optimize:Assay{
 vector<XY> points;
 Grid grid;
 Fields after=Fields(N);
 vector<double> wave=envelope();
 Optimize(string folder):Assay(folder),points(positions(base,ref)),grid(base,ref,0,&points){
  cerr<<"grid ready "<<omp_get_wtime()-start<<endl;
  ofstream f(dir+"envelope.csv");f<<"step,factor\n";
  for(int j=0;j<horizon;j++)f<<j<<','<<setprecision(17)<<wave[j]<<'\n';
 }
 Field basis(int i,const Sites& list){
  Field f{};Vec v{};
  auto xy=points.begin()+i*ref.count;
  for(int j=0;j<ref.count;j++){
   auto [x,y]=xy[j];double z=j<=ref.soma?ref.high[j]:base.cells[i].z;
   for(auto [id,w]:list)v[j]+=w*potential(x-5-10*(id%columns),y-5-10*(id/columns),z);
   if(j){int p=ref.parent[j];double d=ref.edge[j]*(v[j]-v[p]);f.source[p]+=d;f.source[j]-=d;}
  }
  return f;
 }
 bool meets(int cell,const Field& unit,double gain,bool want){
  Field f=fields[cell];
  for(int j=0;j<ref.count;j++)f.source[j]+=gain*unit.source[j];
  const Tree& t=*templates[15+indices[cell]%15];Neuron n;t.reset(n);
  t.window(n,f,0,220,nullptr,nullptr,false);
  auto& r=n.seen;
  return !r.invalid&&(want?(r.full(220)&&r.side[0]>0&&r.side[1]>0):first(r)>horizon);
 }
 int choose(int i,const Drive& d,const vector<int>& used,bool want){
  int home=base.commands[i].site;
  if((want||!used[home])&&abs(d[home])<1.13)return home;
  Cell c=base.cells[i];double dx=cos(c.angle),dy=sin(c.angle);
  double low=1e20;int best=home;
  for(int x=max(0,int(c.x/10)-3);x<=min(columns-1,int(c.x/10)+3);x++)
  for(int y=max(0,int(c.y/10)-3);y<=min(rows-1,int(c.y/10)+3);y++){
   int k=x+columns*y;if(used[k]||abs(d[k])>1.08)continue;
   double a=x*10+5-c.x,b=y*10+5-c.y,u=a*dx+b*dy;
   double score=sq(a*dy-b*dx)+sq(u-clamp(u,-15.,15.))+.06*sq(u-5.);
   if(score<low){best=k;low=score;}
  }
  return best;
 }
 void direct(Drive& d,int p,const Results& r){
  vector<int> used(contacts);
  for(int i=0;i<N;i++)if(masks[p][i]=='1')used[base.commands[i].site]++;
  vector<int> corrections;
  for(int i=0;i<N;i++){
   bool want=masks[p][i]=='1';
   if(want?!(r[i].full(220)&&min(r[i].side[0],r[i].side[1])>0):first(r[i])<=220)corrections.push_back(i);
  }
  vector<int> site(N);vector<double> value(N);
  #pragma omp parallel for schedule(dynamic,1)
  for(int j=0;j<int(corrections.size());j++){
    int i=corrections[j];bool want=masks[p][i]=='1';
    site[i]=choose(i,d,used,want);auto f=basis(i,crossWeights(site[i]));
    for(double a:{.035,.07,.12,.20,.30}){
      double test=(want?1:-1)*a;
      if(meets(i,f,test,want)){value[i]=test*1.05;break;}
    }
  }
  for(int i:corrections)for(auto [k,b]:crossWeights(site[i]))d[k]+=b*value[i];
  applyLimit(d);
 }
 void runOne(int p,double peak,int variant,string label){
  string name=dir+"before-"+to_string(p),dest=dir+label+"-"+to_string(p);
  const auto r=readResult(p,name+".csv");
  auto primary=drive(p);loadField(name+".field");
  if(variant!=0){
    direct(primary,p,r);
    grid.apply(primary,ref,fields,ref.parent);
  }
  Drive later(contacts);
  for(int i=0;i<N;i++)if(masks[p][i]=='0'&&first(r[i])>220&&first(r[i])<=horizon){
   double scale=1;
   if(variant>=2)scale=r[i].body<0?.5:clamp(1.1-(r[i].body-350)*.005,.5,1.5);
   for(auto [k,b]:crossWeights(base.commands[i].site))later[k]+=b*peak*scale;
  }
  applyLimit(later);
  saveDrive(dest+"-main.bin",primary);
  saveDrive(dest+"-late.bin",later);
  grid.apply(later,ref,after,ref.parent);
  simulate("network",1,horizon,&after,&wave);
  report(p,dest+".csv");
 }
};
#ifndef COMMAND_AUDIT
int main(int argc,char**argv){
 if(argc!=3)return 1;
 Optimize opt(argv[1]);int p,variant;double peak;string label;
 // The study plan can be appended during development. Only complete lines
 // ending in a newline should be written. A zero on a line ends processing.
 long consumed=0;
 while(true){
  ifstream plan(argv[2]);plan.seekg(consumed);string line;
  if(!getline(plan,line)){this_thread::sleep_for(chrono::seconds(1));continue;}
  consumed=plan.tellg();istringstream input(line);input>>p;
  if(!p)break;
  if(!(input>>peak>>variant>>label)||p<1||p>40)throw runtime_error("bad plan");
  string name=opt.folder+"before-"+to_string(p)+".csv";
  while(!fs::exists(name))this_thread::sleep_for(chrono::seconds(1));
  opt.runOne(p,peak,variant,label);
 }
}
#endif
