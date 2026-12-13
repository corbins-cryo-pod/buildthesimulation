#include "tree.hpp"
int main(int argc,char**argv){
  if(argc!=3&&argc!=4){cerr<<"usage: prepare work_dir original|spaced [--partition]\n";return 1;}
  string dir=string(argv[1])+"/",sheet=argv[2];
  bool packed=sheet=="spaced";
  if(!packed&&sheet!="original")return 1;
  bool partition=argc==4;
  if(partition&&(!packed||string(argv[3])!="--partition"))return 1;
  double start=omp_get_wtime();
  Replay db((dir+(packed?"spaced.txt":"sheet.txt")).c_str(),(dir+(packed?"spaced.csv":"active.csv")).c_str());
  Lookup lut(dt);Tree ax(lut,1,packed?16:30,true);
  auto points=positions(db,ax);
  Grid g(db,ax,0,&points);
  cerr<<"Prepared "<<sheet<<" in "<<omp_get_wtime()-start<<" s\n";
  vector<Field> fields(N);
  for(int rep=partition?2:1;rep<=(partition?10:4);rep++){
    string seed=to_string((partition?9200:packed?9130:8130)+rep);
    string key=dir+"s-"+sheet+"-all-"+seed+"-40-steered";
    vector<double> drive(385*210);
    ifstream in(key+".bin",ios::binary);
    if(!in.read(reinterpret_cast<char*>(drive.data()),drive.size()*sizeof(double)))throw runtime_error("missing prior currents");
    if(abs(accumulate(drive.begin(),drive.end(),0.))>1.e-7)throw runtime_error("net current");
    g.apply(drive,ax,fields,ax.parent);
    ofstream out(dir+"net-"+seed+".field",ios::binary);
    for(auto& f:fields){
      if(abs(accumulate(f.source.begin(),f.source.begin()+ax.count,0.))>1.e-7)throw runtime_error("charge");
      out.write(reinterpret_cast<const char*>(f.source.data()),ax.count*sizeof(double));
    }
    if(!out)throw runtime_error("field output");
    cerr<<seed<<" "<<omp_get_wtime()-start<<" s\n";
  }
}
