// Complete the original spaced mask 9131 with nine disjoint target sets.
#define STEERING_AUDIT
#include "../steering.cpp"
int main(int argc,char** argv){
  if(argc!=5){cerr<<"usage: partition spaced.txt spaced.csv 16 prefix\n";return 1;}
  Engine e(argv,4,1);Grid g(e.db,e.cables[0]);e.time("grid");
  Experiment test(e,g,argv[4]);
  auto ids=e.db.all;
  mt19937 rng(9131);
  for(int j=N-1;j>0;j--)swap(ids[j],ids[rng()%(j+1)]);
  // Experiment::run reshuffles each 1000-cell slice. Its membership is fixed.
  for(int group=2;group<=10;group++){
    e.db.all.assign(ids.begin()+K*(group-1),ids.begin()+K*group);
    test.run("all",9200+group,false,false,.06);
  }
}
