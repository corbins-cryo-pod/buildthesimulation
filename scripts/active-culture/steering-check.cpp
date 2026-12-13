// Replays use only the saved physical weights. No recalibration.
#define STEERING_AUDIT
#include "steering.cpp"
int main(int argc,char**argv){
  if(argc!=8){cerr<<"usage: check sheet.txt commands.csv soma_um config prefix shift_um refine\n";return 1;}
  double shift=stod(argv[6]);int ref=stoi(argv[7]);
  if(ref!=1&&ref!=2)return 1;
  Engine e(argv,4,ref);
  Bank fields(N);
  unique_ptr<Grid> grid;
  bool direct=shift==0&&ref==1;
  if(!direct)grid=make_unique<Grid>(e.db,e.cables[0],shift);
  ifstream tasks(argv[4]);if(!tasks)return 1;
  int r,seed,remote,stress;string pool;
  auto control=e.run(fields,1);
  if(control.veto||control.invalid||control.hit||control.distal||control.early||control.otherEarly)
    throw runtime_error("all-off control");
  cout<<"pool,seed,shift_um,refinement,method,hits,misses,off_hits,off_warnings,invalid,changed_classes\n";
  while(tasks>>pool>>seed>>r>>remote>>stress){
    if(direct&&seed!=7125)continue;
    if(ref==2&&seed!=7125)continue;
    if(seed<7125)continue;
    e.select(seed,pool!="screened");
    string stem=string(argv[5])+"-"+pool+"-"+to_string(seed)+"-"+to_string(r*10)+"-steered";
    Drives drive(S);
    ifstream f(stem+".bin",ios::binary);
    if(!f.read(reinterpret_cast<char*>(drive.data()),S*sizeof(double)))throw runtime_error("weights");
    ifstream saved(stem+".txt");string labels;saved>>labels;
    if(labels.size()!=N)throw runtime_error("map");
    if(direct){fields.assign(N,Field{});e.add(fields,drive);}
    else grid->apply(drive,e.cables[0],fields);
    auto m=e.run(fields,1);
    int diff=0;
    for(int i=0;i<N;i++)diff+=m.map[i]!=labels[i];
    cout<<pool<<','<<seed<<','<<shift<<','<<ref<<','<<(direct?"direct":"grid")<<','
        <<m.hit<<','<<K-m.hit<<','<<m.off<<','<<m.veto<<','<<m.invalid<<','<<diff<<endl;
  }
}
