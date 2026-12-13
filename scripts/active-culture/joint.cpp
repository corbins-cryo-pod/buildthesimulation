// Replay calibrated commands synchronously, with all 10,000 active cells.
// Uses the exact rectangle within R; outside R sum the individual point sources.
#include "sources.hpp"
int main(int argc,char**argv){
  if(argc!=6&&argc!=7){cerr<<"usage: joint sheet.txt active.csv max_repeats exact_radius output_prefix [soma_um]\n";return 1;}
  int reps=stoi(argv[3]);double radius=stod(argv[4]);
  double diameter=argc==7?stod(argv[6]):30;
  if(diameter!=30&&diameter!=16)return 1;
  Lookup lut(.01);vector<Cable> cables;
  for(double s:{.8,.9,1.,1.1,1.2})cables.emplace_back(lut,1,s,1,diameter);
  auto [cells,commands,group,all]=Replay(argv[1],argv[2]);
  cout<<unitbuf<<"repeat,requested,contacts,target_hits,target_soma,target_invalid,off_hits,off_soma,off_veto,off_invalid,quiet,target_distal,off_distal,target_early_soma,off_early_soma\n";
  auto replay=[&](int rep,const vector<int>& mask,int n){
    vector<int> wanted(N);Sources src;set<int> unique;
    for(int j=0;j<n;j++){
      int i=mask.at(j);wanted[i]=1;src.add(commands[i]);unique.insert(commands[i].site);
    }
    vector<char> labels(N);
    int hit=0,soma=0,unknown=0,off=0,body=0,veto=0,bad=0,dtarg=0,doff=0,etarg=0,eoff=0;
    #pragma omp parallel for schedule(dynamic,16) reduction(+:hit,soma,unknown,off,body,veto,bad,dtarg,doff,etarg,eoff)
    for(int i=0;i<N;i++){
      auto& ax=cables[i%5];auto f=combine(ax,cells[i],src,radius);
      auto r=ax.run(f,1);
      if(wanted[i]){
        dtarg+=r.distal();etarg+=r.earlySoma;
        hit+=r.hit();soma+=!r.invalid&&r.soma>=0;unknown+=r.invalid;
        labels[i]=r.invalid?'4':r.hit()?'3':'2';
      }else{
        doff+=r.distal();eoff+=r.earlySoma;
        off+=r.hit();body+=!r.invalid&&r.soma>=0;veto+=r.veto();bad+=r.invalid;
        labels[i]=r.invalid?'4':r.veto()?'1':'0';
      }
    }
    cout<<rep<<','<<n<<','<<unique.size()<<','<<hit<<','<<soma<<','<<unknown<<','<<off<<','<<body<<','<<veto<<','<<bad<<','<<N-n-veto<<','<<dtarg<<','<<doff<<','<<etarg<<','<<eoff<<'\n';
    ofstream out(string(argv[5])+"-"+to_string(rep)+"-"+to_string(n)+".txt");
    out.write(labels.data(),N);
  };
  // Nested patterns, shuffled independently of placement. Fixed MT draws.
  for(int rep=1;rep<=reps;rep++){
    mt19937 rng(7120+rep);
    auto mask=group;
    for(int j=int(mask.size())-1;j>0;j--)swap(mask[j],mask[rng()%(j+1)]);
    for(int n:{1,10,100,1000,int(mask.size()/2)})replay(rep,mask,n);
    if(rep==1){
      replay(rep,group,group.size());
      replay(rep,all,N); // Additive field stress only. Some commands share a contact.
    }
  }
}
