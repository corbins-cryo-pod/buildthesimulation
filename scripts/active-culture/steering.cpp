// Synchronous current steering on the active culture. All distances in um.
// Drives are numerical inputs to a homogeneous half-space, not hardware commands.
#include "field-grid.hpp"
#include <numeric>
#include <iomanip>
#include <map>
constexpr int W=385,H=210,S=W*H,K=1000;
using Drives=vector<double>;
using Basis=vector<pair<int,double>>;
using Bank=vector<Field>;

Basis cross(int center,int r){
  Basis b={{center,1}};
  int x=center%W,y=center/W;
  for(auto [i,j]:{pair<int,int>{-r,0},{r,0},{0,-r},{0,r}})
    if(x+i>=0&&x+i<W&&y+j>=0&&y+j<H)b.push_back({center+j*W+i,0});
  for(int k=1;k<int(b.size());k++)b[k].second=-1./(b.size()-1);
  return b;
}
struct Metrics {
  int hit=0,off=0,veto=0,distal=0,otherDistal=0,invalid=0,early=0,otherEarly=0;
  string map=string(N,'0');
};
struct Engine {
  Replay db;
  Lookup lut;
  vector<Cable> cables;
  vector<int> ids;
  vector<char> wanted=vector<char>(N,0);
  int radius;
  double start=omp_get_wtime();
  Engine(char** argv,int rad,int ref):db(argv[1],argv[2]),lut(.01/ref),radius(rad){
    for(double s:{.8,.9,1.,1.1,1.2})cables.emplace_back(lut,ref,s,1,stod(argv[3]));
  }
  void select(int seed,bool all){
    mt19937 rng(seed);
    ids=all?db.all:db.group;
    for(int j=int(ids.size())-1;j>0;j--)swap(ids[j],ids[rng()%(j+1)]);
    ids.resize(K);fill(wanted.begin(),wanted.end(),0);
    for(int i:ids)wanted[i]=1;
  }
  // Allow multiple roles per physical contact. After summation constrain
  // each polarity and bring both totals to the smaller feasible magnitude.
  Drives physical(const Drives& w)const{
    Drives d(S,0);
    for(int j=0;j<S;j++)if(w[j]!=0)for(auto [k,a]:cross(j,radius))d[k]+=a*w[j];
    double pos=0,neg=0;
    for(double& a:d){
      a=clamp(a,-1.2,1.2);
      if(a>0)pos+=a;else neg-=a;
    }
    if(pos&&neg){
      double magnitude=min({900.,pos,neg});
      for(double& a:d)a*=magnitude/(a>0?pos:neg);
    }
    if(abs(accumulate(d.begin(),d.end(),0.))>1e-7)throw runtime_error("net current");
    return d;
  }
  Drives calibrate(const vector<int>& indices){
    Drives a(N);
    #pragma omp parallel for schedule(dynamic,8)
    for(int z=0;z<int(indices.size());z++){
      int i=indices[z];auto& ax=cables[i%5];
      Field f{};
      for(auto [site,weight]:cross(db.commands[i].site,radius)){
        auto e=ax.field(db.cells[i],5+10*(site%W),5+10*(site/W));
        for(int j=0;j<ax.count;j++)f.source[j]+=weight*e.source[j];
      }
      // 12.5 nA grid. Unreached targets remain in the requested mask at cap.
      int lo=0,hi=97;
      while(hi-lo>1){
        int mid=(lo+hi)/2;
        if(ax.run(f,mid*.0125).hit())hi=mid;else lo=mid;
      }
      a[i]=min(1.2,.0125*hi/.9);
    }
    return a;
  }
  void add(Bank& bank,const Drives& d,double dx=0){
    Sources src;
    for(int j=0;j<S;j++)if(abs(d[j])>1e-12)src.add({j,0,d[j]});
    if(src.x.empty())return;
    #pragma omp parallel for schedule(static)
    for(int i=0;i<N;i++){
      auto cell=db.cells[i];cell.x+=dx;
      auto& ax=cables[i%5];
      auto f=combine(ax,cell,src,60);
      for(int j=0;j<ax.count;j++)bank[i].source[j]+=f.source[j];
    }
  }
  Metrics run(const Bank& bank,double gain,double guard=0){
    vector<Response> result(N);
    #pragma omp parallel for schedule(dynamic,16)
    for(int i=0;i<N;i++){
      result[i]=cables[i%5].run(bank[i],gain+(wanted[i]?-guard:guard));
    }
    Metrics m;
    for(int i=0;i<N;i++){
      auto r=result[i];
      m.invalid+=r.invalid;
      if(wanted[i]){
        m.hit+=r.hit();m.distal+=r.distal();m.early+=r.earlySoma;
        m.map[i]=r.hit()?'3':'2';
      }else{
        m.off+=r.hit();m.veto+=r.veto();m.otherDistal+=r.distal();m.otherEarly+=r.earlySoma;
        m.map[i]=r.hit()?'1':r.veto()?'4':'0';
      }
      if(r.invalid)m.map[i]='5';
    }
    return m;
  }
  void time(const string& what){cerr<<what<<" "<<omp_get_wtime()-start<<" s\n";}
};

struct Saved {Drives current;Metrics score;int step;};
// Same fixed update rule for every pattern. All feedback comes from the model.
struct Experiment {
  Engine& e;
  Grid& g;
  Bank fields=Bank(N);
  string prefix;
  ofstream trials;
  int seed=0;
  string pool;
  Experiment(Engine& model,Grid& grid,string base):e(model),g(grid),prefix(base),trials(base+".csv"){
    if(!trials)throw runtime_error("output");
    trials<<"pool,seed,radius_um,method,step,test,hits,misses,off_hits,off_warnings,target_distal,off_distal,invalid,early_targets,early_others,sites,max_abs_uA,positive_uA,negative_uA\n";
  }
  string key(){
    return prefix+"-"+pool+"-"+to_string(seed)+"-"+to_string(e.radius*10);
  }
  void record(string method,const Saved& result,string test,bool save=false){
    auto& d=result.current;auto& m=result.score;
    double pos=0,neg=0,peak=0;int used=0;
    for(double x:d){if(x>0)pos+=x;else neg-=x;peak=max(peak,abs(x));used+=abs(x)>1e-12;}
    trials<<pool<<','<<seed<<','<<e.radius*10<<','<<method<<','<<result.step<<','<<test<<','
      <<m.hit<<','<<K-m.hit<<','<<m.off<<','<<m.veto<<','<<m.distal<<','<<m.otherDistal<<','<<m.invalid<<','
      <<m.early<<','<<m.otherEarly<<','<<used<<','<<setprecision(10)<<peak<<','<<pos<<','<<neg<<endl;
    if(save){
      ofstream out(key()+"-"+method+".txt");out<<m.map;
      ofstream vectorFile(key()+"-"+method+".bin",ios::binary);
      vectorFile.write(reinterpret_cast<const char*>(d.data()),S*sizeof(double));
    }
  }
  int alternate(int i,const vector<char>& occupied,int rank){
    const Cell& c=e.db.cells[i];double u=cos(c.angle),v=sin(c.angle);
    vector<pair<double,int>> best;
    for(int x=max(0,int(c.x/10)-3);x<=min(W-1,int(c.x/10)+3);x++)
    for(int y=max(0,int(c.y/10)-3);y<=min(H-1,int(c.y/10)+3);y++){
      int j=y*W+x;
      if(j==e.db.commands[i].site||occupied[j])continue;
      double dx=10*x+5-c.x,dy=10*y+5-c.y,t=dx*u+dy*v;
      double a=sq(dx*v-dy*u)+sq(t-clamp(t,-15.,15.))+.06*sq(t-6);
      best.push_back({a,j});
    }
    sort(best.begin(),best.end());
    return best.empty()?e.db.commands[i].site:best[rank%best.size()].second;
  }
  void run(string source,int rng,bool remote,bool stress,double guard){
    seed=rng;pool=source;e.select(seed,pool!="screened");
    Drives w(S),base(S);vector<char> occupied(S,0);
    for(int i:e.ids){
      auto c=e.db.commands[i];base[c.site]+=c.amp;occupied[c.site]=1;
    }
    if(remote){
      g.apply(base,e.cables[0],fields);
      record("distant",{base,e.run(fields,1),0},"nominal",true);
    }
    auto a=e.calibrate(e.ids);
    for(int i:e.ids)w[e.db.commands[i].site]+=a[i];
    vector<int> errors(N,0);Saved best;
    int loss=1000000;
    for(int k=0;k<=10;k++){
      auto d=e.physical(w);g.apply(d,e.cables[0],fields);
      auto m=e.run(fields,1,guard);
      int cost=K-m.hit+m.veto+100*m.invalid;
      if(cost<loss){loss=cost;best={d,m,k};}
      if(!k)record("local",{d,guard?e.run(fields,1):m,k},"nominal",true);
      if(k||guard)record("iteration",{d,m,k},guard?"margin":"nominal");
      if(stress&&k==0){
        record("local",{d,e.run(fields,.95),k},"low");
        record("local",{d,e.run(fields,1.05),k},"high");
      }
      if(cost==0||k==10)break;
      for(int i=0;i<N;i++){
        if(m.map[i]=='3'||m.map[i]=='0')continue;
        int count=errors[i]++,j=e.db.commands[i].site;
        // After repeated errors, inject a second spatial degree of freedom.
        if(count>=2&&(count%3!=1))j=alternate(i,occupied,(count-2)/3);
        double step=k<3?.095:k<6?.065:.038;
        w[j]+=e.wanted[i]?step:-step;
      }
    }
    if(stress||guard)g.apply(best.current,e.cables[0],fields);
    if(guard)best.score=e.run(fields,1);
    record("steered",best,"nominal",true);
    if(stress){
      record("steered",{best.current,e.run(fields,.95),best.step},"low");
      record("steered",{best.current,e.run(fields,1.05),best.step},"high");
    }
    e.time(key()+" best "+to_string(best.score.hit)+" / "+to_string(best.score.off));
  }
};
#ifndef STEERING_AUDIT
int main(int argc,char** argv){
  if(argc!=7){cerr<<"usage: steering sheet.txt commands.csv soma_um config.txt prefix guard_fraction\n";return 1;}
  Engine e(argv,4,1);
  Grid g(e.db,e.cables[0]);e.time("grid");
  Experiment test(e,g,argv[5]);
  ifstream tasks(argv[4]);
  if(!tasks)return 1;
  int r,seed,remote,stress;string pool;
  while(tasks>>pool>>seed>>r>>remote>>stress){
    if(r<1||r>10||(pool!="all"&&pool!="screened"))throw runtime_error("bad experiment");
    e.radius=r;test.run(pool,seed,remote,stress,stod(argv[6]));
  }
}
#endif
