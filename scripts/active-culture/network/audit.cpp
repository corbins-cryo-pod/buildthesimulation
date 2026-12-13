// Compare cached fields to a sum of the analytic rectangles, and repeat the
// latter with half steps. Isolated branched cells only, fixed spatial mesh.
#include "tree.hpp"
#include <memory>
int check(const Tree& t,const Field& f,int refine){
  Neuron n;t.reset(n);auto& a=n.state;
  Track& r=n.seen;
  for(int j=0;j<500*refine;j++){
    if(!t.tick(n,f,j<20*refine?-1:j>=30*refine&&j<50*refine?1:0))throw runtime_error("voltage");
    if(j<50*refine)continue;
    auto sense=[&](int pos,int& stamp,double threshold=0.){
      if(stamp<0&&a[pos].v>=threshold)stamp=j+1;
    };
    sense(t.soma,r.body);sense(t.probe,r.shaft,-20);
    sense(t.ends[0],r.tip);sense(t.ends[1],r.side[0]);sense(t.ends[2],r.side[1]);
  }
  return r.full(500*refine)+2*(r.body>0)+4*(r.tip>0)+8*(r.side[0]>0)+16*(r.side[1]>0);
}
int main(int argc,char**argv){
  if(argc!=2)return 1;
  string dir=string(argv[1])+"/";
  cout<<"pattern_id,cell_id,requested,saved,grid_scalar,exact,exact_half_step\n";
  for(bool spaced:{false,true}){
    string name=spaced?"spaced":"original",tag=spaced?"9131":"8131";
    Replay db((dir+(spaced?"spaced.txt":"sheet.txt")).c_str(),(dir+(spaced?"spaced.csv":"active.csv")).c_str());
    Lookup coarse(.01),fine(.005);
    vector<unique_ptr<Tree>> trees;
    for(auto* rates:{&coarse,&fine})for(int q=0;q<15;q++)
      trees.emplace_back(make_unique<Tree>(*rates,(.8+.1*(q%5))*(.9+.1*(q/5)),spaced?16:30,true));
    auto& ax=*trees[0];auto xy=positions(db,ax);
    vector<double> d(385*210);
    ifstream drive(dir+"s-"+name+"-all-"+tag+"-40-steered.bin",ios::binary);
    if(!drive.read(reinterpret_cast<char*>(d.data()),sizeof(double)*d.size()))return 2;
    vector<int> sites;
    for(int k=0;k<int(d.size());k++)if(d[k]!=0)sites.push_back(k);
    ifstream replay(dir+"net-"+tag+"-ais.csv"),grid(dir+"net-"+tag+".field",ios::binary);
    string line;getline(replay,line);
    int hits=0,quiet=0;
    for(int i=0;i<N;i++){
      Field f{},exact{};
      if(!grid.read(reinterpret_cast<char*>(f.source.data()),ax.count*sizeof(double)))return 3;
      if(!getline(replay,line))return 4;
      replace(line.begin(),line.end(),',',' ');istringstream row(line);
      int id,req,old,inh,s,h,t,a,b,n,full;double ais,distal;
      if(!(row>>id>>req>>old>>ais>>distal>>inh>>s>>h>>t>>a>>b>>n>>full)||id!=i+1)return 5;
      int saved=full+2*(s>0&&s<=500)+4*(t>0&&t<=500)+8*(a>0&&a<=500)+16*(b>0&&b<=500);
      // All errors and partial responses plus the first 20 ordinary hits
      // and 20 quiet unrequested cells per mask, in ascending ID order.
      if(req&&saved==31&&hits++>=20)continue;
      if(!req&&!saved&&quiet++>=20)continue;
      Vec v{};
      for(int j=0;j<ax.count;j++){
        auto [x,y]=xy[i*ax.count+j];
        double z=j<=ax.soma?ax.high[j]:db.cells[i].z;
        for(int k:sites)v[j]+=d[k]*potential(x-5-k%385*10,y-5-k/385*10,z);
        if(j){
          int p=ax.parent[j];double flux=ax.edge[j]*(v[j]-v[p]);
          exact.source[p]+=flux;exact.source[j]-=flux;
        }
      }
      int q=i%5+5*int(unit(i,10)*3);
      int g=check(*trees[q],f,1),e=check(*trees[q],exact,1),fineCode=check(*trees[q+15],exact,2);
      cout<<tag<<','<<id<<','<<req<<','<<saved<<','<<g<<','<<e<<','<<fineCode<<'\n';
      if(g!=saved)throw runtime_error("scalar discrepancy");
    }
  }
}
