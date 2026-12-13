#include "assay.hpp"
int main(int argc,char**argv){
 if(argc!=4)return 1;
 Assay s(argv[1]);auto xy=positions(s.base,s.ref);Grid grid(s.base,s.ref,0,&xy);
 cerr<<"Grid "<<omp_get_wtime()-s.start<<endl;
 for(int p=stoi(argv[2]);p<=stoi(argv[3]);p++){
  string name=s.folder+"before-"+to_string(p);
  if(fs::exists(name+".csv"))continue;
  while(!fs::exists(s.baseName(p)+".bin")||fs::file_size(s.baseName(p)+".bin")!=contacts*sizeof(double))this_thread::sleep_for(chrono::seconds(1));
  auto weights=s.drive(p);
  grid.apply(weights,s.ref,s.fields,s.ref.parent);
  s.storeField(name+".field");
  s.simulate("network",1,horizon);
  s.report(p,name+".csv");
 }
}
