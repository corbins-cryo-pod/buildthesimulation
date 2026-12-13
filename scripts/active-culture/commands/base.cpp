// Use the earlier open-loop steering algorithm exactly for each fresh mask.
#define STEERING_AUDIT
#include "../steering.cpp"
int main(int argc,char**argv){
 if(argc<6){cerr<<"base spaced.txt spaced.csv 16 folder masks [first last]\n";return 1;}
 Engine e(argv,4,1);Grid g(e.db,e.cables[0]);e.time("grid");
 string dest=string(argv[4])+"/base";
 Experiment test(e,g,dest);ifstream in(argv[5]);
 for(int p=1;p<=40;p++){
  string bits;in>>bits;if(bits.size()!=N)return 2;
  if(p<(argc>6?stoi(argv[6]):11)||p>(argc>7?stoi(argv[7]):40))continue;
  e.db.all.clear();for(int i=0;i<N;i++)if(bits[i]=='1')e.db.all.push_back(i);
  if(e.db.all.size()!=K)throw runtime_error("mask");
  test.run("all",p,false,false,.06);
 }
}
