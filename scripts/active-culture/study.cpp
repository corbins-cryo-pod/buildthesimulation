// One contact per command. No active thresholds or spike decisions are interpolated.
#include "cable.hpp"
#include <omp.h>
#include <iomanip>
#include <memory>
struct Link {int index; double score;};
struct Output {
  int status=0,contact=-1,first=0,tried=0,failed=-1;
  int solves=0,invalid=0,prox=0,shaft=0,somatic=0;
  double ua=0,weak=0,peak=-300,delay=-1;
};
constexpr int cols=385,rows=210,sites=cols*rows;
double xsite(int site){return 5+10*(site%cols);}
double ysite(int site){return 5+10*(site/cols);}
constexpr double scales[]={.8,.9,1,1.1,1.2};
int main(int argc,char**argv){
  if(argc!=5&&argc!=6){cerr<<"usage: study sheet.txt targets shaft_scale refine [soma_um]\n";return 1;}
  int n=stoi(argv[2]),ref=stoi(argv[4]);
  double shaftScale=stod(argv[3]),diameter=argc==6?stod(argv[5]):30;
  if(diameter!=30&&diameter!=16)return 1;
  if(n<1||n>10000||ref<1||ref>2)return 1;
  vector<Cell> cells(10000);
  ifstream input(argv[1]);
  for(auto &c:cells)if(!(input>>c.x>>c.y>>c.z>>c.angle>>c.previous))return 1;
  Lookup lut(.01/ref);
  vector<Cable> cables;
  for(double s:scales)cables.emplace_back(lut,ref,s,shaftScale,diameter);
  vector<vector<Link>> candidates(cells.size()),rivals(sites);
  // The scale assignment repeats every five independently sampled positions.
  // Earlier synthetic threshold factors play no part in these dynamics.
  for(int i=0;i<int(cells.size());i++){
    auto c=cells[i];
    double u=cos(c.angle),v=sin(c.angle);
    auto cx=[&](double t){return c.x+t*u;};
    auto cy=[&](double t){return c.y+t*v;};
    // Segment distances in the culture plane.
    int x0=max(0,int((min(cx(-35),cx(480))-31)/10)),x1=min(cols-1,int((max(cx(-35),cx(480))+31)/10));
    int y0=max(0,int((min(cy(-35),cy(480))-31)/10)),y1=min(rows-1,int((max(cy(-35),cy(480))+31)/10));
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
      int site=y*cols+x;
      double dx=xsite(site)-c.x,dy=ysite(site)-c.y,t=dx*u+dy*v,d2=sq(dx*v-dy*u);
      double da=d2+sq(t-clamp(t,-15.,15.)),db=d2+sq(t-clamp(t,-35.,480.));
      if(da<=sq(25.)||db<=sq(10.))rivals[site].push_back({i,da});
      if(da<=sq(9.)){
        // Rank by transverse proximity, mildly favor distal AIS over ends.
        candidates[i].push_back({site,da+.08*sq(t-6)});
      }
    }
  }
  auto byScore=[](Link a,Link b){return a.score==b.score?a.index<b.index:a.score<b.score;};
  for(auto& r:rivals)sort(r.begin(),r.end(),byScore);
  double start=omp_get_wtime();
  vector<Output> runs(n);
  int completed=0;
  #pragma omp parallel for schedule(dynamic,8)
  for(int i=0;i<n;i++){
    Output& o=runs[i];
    auto& choices=candidates[i];
    sort(choices.begin(),choices.end(),byScore);
    for(auto [site,score]:choices){
      if(o.tried==6||o.status==3)break;
      o.tried++;
      auto exposure=[&](int id){return cables[id%5].field(cells[id],xsite(site),ysite(site));};
      auto test=[&](int id,const Field& f,double ua){
        auto r=cables[id%5].run(f,ua);
        o.solves++;o.invalid+=r.invalid;
        if(id==i&&r.soma>=0&&!r.invalid)o.somatic=1;
        return r;
      };
      auto field=exposure(i);
      // Search a sampled onset on the low-drive branch and replay the
      // exact selected commands. The search can miss isolated windows.
      int lo=0,hi=49;
      Response hit;
      while(hi-lo>1){
        int j=(hi+lo)/2;
        auto r=test(i,field,.025*j);
        if(r.hit()){hi=j;hit=r;}else lo=j;
      }
      if(hi==49)continue;
      double low=.025*hi,mid=low/.9,high=mid*1.1;
      int status=1,blocker=-1;
      Response target=hit;
      bool robust=mid<=1.20000001;
      if(robust){
        auto center=test(i,field,mid);
        if(center.hit()&&test(i,field,high).hit())target=center;
        else robust=false;
      }
      bool clear=true;
      for(auto [id,dist2]:rivals[site]){
        if(id==i)continue;
        auto f=exposure(id);
        auto check=[&](double drive){
          (dist2<=625?o.prox:o.shaft)++;
          return test(id,f,drive).veto();
        };
        if(check(low)){clear=false;blocker=id;break;}
        if(robust&&(check(high)||check(mid))){robust=false;blocker=id;}
      }
      if(clear)status=robust?3:2;
      if(o.tried==1)o.first=status;
      if(status>o.status){
        o.status=status;o.contact=site;o.ua=status==3?mid:low;
        o.weak=low;o.failed=blocker;
        if(status!=3)target=hit;
        o.peak=target.soma;o.delay=target.tt;
      }
    }
    int done;
    #pragma omp atomic capture
    done=++completed;
    if(done%500==0||done==n)cerr<<done<<" targets after "<<omp_get_wtime()-start<<" s\n";
  }
  cout<<setprecision(12)<<"cell_id,ais_x_um,ais_y_um,z_um,theta_rad,ais_na_scale,old_class,soma_observed,first_class,class,contact_zero_based,nominal_uA,lowest_hit_uA,soma_peak_to_detection_mV,tip_event_ms,blocking_cell_id,contacts_tried,solves,invalid,proximal_rival_solves,shaft_rival_solves\n";
  for(int i=0;i<n;i++){
    auto c=cells[i];auto r=runs[i];
    cout<<i+1<<','<<c.x<<','<<c.y<<','<<c.z<<','<<c.angle<<','<<scales[i%5]<<','<<c.previous<<','<<r.somatic<<','<<r.first<<','<<r.status<<','<<r.contact<<','<<r.ua<<','<<r.weak<<','<<r.peak<<','<<r.delay<<','<<r.failed+1<<','<<r.tried<<','<<r.solves<<','<<r.invalid<<','<<r.prox<<','<<r.shaft<<'\n';
  }
}
