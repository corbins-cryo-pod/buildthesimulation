// Validate wider apertures for rival screening. Recheck final commands rather
// than the ranking heuristic. Produce example waveforms from the same solver.
#include "sources.hpp"
#include <cassert>
int main(int argc,char**argv){
  if(argc!=4){cerr<<"usage: checks sheet.txt active.csv output_prefix\n";return 1;}
  auto [cells,commands,group,all]=Replay(argv[1],argv[2]);
  Lookup lut(.01);vector<Cable> cables;
  for(double s:{.8,.9,1.,1.1,1.2}){
    cables.emplace_back(lut,1,s);
    auto& ax=cables.back();Field empty{};
    assert(!ax.run(empty,0,10,false).veto());
    auto f=ax.field({0,0,5,0,0},0,0);
    assert(ax.run(f,1,10,false).hit());
    double sum=0;for(int i=0;i<ax.count;i++)sum+=f.source[i];
    assert(abs(sum)<1e-9);
  }
  assert(abs(potential(0,0,5)-39.58)<.01);
  assert(abs(potential(9,3,4)-potential(-9,-3,4))<1e-8);
  auto mask=group;mt19937 rng(7121);
  for(int j=int(mask.size())-1;j>0;j--)swap(mask[j],mask[rng()%(j+1)]);
  int id=mask[0];cerr<<"example cell "<<id+1<<"\n";
  auto& ax=cables[id%5];
  for(int n:{1,1000,4706,9412}){
    Sources src;
    for(int i=0;i<n;i++)src.add(commands[mask[i]]);
    auto f=combine(ax,cells[id],src,60),exact=combine(ax,cells[id],src,10000);
    ofstream out(string(argv[3])+"-"+to_string(n)+".csv");
    out<<"time,soma,distal_ais,shaft,tip,any_peak\n";
    auto r=ax.run(f,1,5,false,&out),e=ax.run(exact,1,5,false);
    cerr<<n<<" hit "<<r.hit()<<" exact "<<e.hit()<<" soma "<<r.soma<<" exact "<<e.soma<<" axon "<<r.axon<<" tip "<<r.tip<<"\n";
  }
  // Top 60 drives and first 60 shuffled examples, taking unique cells.
  auto sorted=group;
  stable_sort(sorted.begin(),sorted.end(),[&](int i,int j){return commands[i].amp>commands[j].amp;});
  set<int> ids(sorted.begin(),sorted.begin()+60);
  for(int j:mask){if(ids.size()>=120)break;ids.insert(j);}
  vector<int> sample(ids.begin(),ids.end());
  int lost=0,veto=0,invalid=0,extra=0,total=0;
  #pragma omp parallel for schedule(dynamic) reduction(+:lost,veto,invalid,extra,total)
  for(int j=0;j<int(sample.size());j++){
    int i=sample[j];Command cmd=commands[i];
    double x=5+(cmd.site%385)*10,y=5+(cmd.site/385)*10;
    for(int k=0;k<N;k++){
      auto c=cells[k];double u=cos(c.angle),v=sin(c.angle);
      double dx=x-c.x,dy=y-c.y,t=dx*u+dy*v,d2=sq(dx*v-dy*u);
      double da=d2+sq(t-clamp(t,-15.,15.)),db=d2+sq(t-clamp(t,-35.,480.));
      if(da>2500&&db>625)continue;
      auto& cable=cables[k%5];
      auto f=cable.field(c,x,y);
      for(double mult:{.9,1.,1.1}){
        auto r=cable.run(f,cmd.amp*mult,5,false);
        if(i==k)lost+=!r.hit();
        else veto+=r.veto();
        invalid+=r.invalid;total++;extra+=da>625&&db>100;
      }
    }
  }
  cerr<<"Full 5 ms audit. Commands "<<sample.size()<<" replays "<<total<<" newly screened "<<extra<<" lost "<<lost<<" veto "<<veto<<" invalid "<<invalid<<"\n";
}
