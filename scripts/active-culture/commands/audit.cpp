// Independently load the selected weights, extend the observation interval
// through 30 ms and sample an illustrative cell at every integration step.
#include <array>
#include <vector>
struct Neuron;
Neuron* traceCell=nullptr;
std::vector<std::array<double,5>> samples;
void recordSample(int t,double soma,double shaft,double tip,double e,double i){
  samples.at(t)={soma,shaft,tip,e,i};
}
#define COMMAND_AUDIT
#include "optimize.cpp"
Drive loadDrive(const string& path){
  Drive d(contacts);
  ifstream in(path,ios::binary);
  if(!in.read(reinterpret_cast<char*>(d.data()),d.size()*sizeof(double)))throw runtime_error("read drive");
  return d;
}
int main(int argc,char**argv){
  if(argc<4)return 1;
  const int id=stoi(argv[2]),end=3000;
  if(id<1||id>N)return 2;
  Optimize s(argv[1]);
  const auto& a=s.ref;
  samples.resize(end+1);s.wave.resize(end);
  for(int k=3;k<argc;k++){
    int p=stoi(argv[k]);
    for(string arm:{"before","fit"}){
      string tag=s.dir+arm+"-"+to_string(p);
      bool extended=arm=="fit";
      Drive primary=extended?loadDrive(tag+"-main.bin"):s.drive(p);
      s.grid.apply(primary,s.ref,s.fields,s.ref.parent);
      if(extended)s.grid.apply(loadDrive(tag+"-late.bin"),s.ref,s.after,s.ref.parent);
      traceCell=&s.neurons[id-1];
      const auto& cell=*s.templates[15+s.indices[id-1]%15];
      recordSample(0,cell.rest[a.soma].v,cell.rest[a.probe].v,cell.rest[a.ends[0]].v,0,0);
      s.simulate("network",1,end,extended?&s.after:nullptr,extended?&s.wave:nullptr);
      traceCell=nullptr;
      auto prior=s.readResult(p,tag+".csv");
      auto truncateTime=[](int t){return t<=horizon?t:-1;};
      for(int i=0;i<N;i++){
        auto r=s.neurons[i].seen;
        if(truncateTime(r.body)!=prior[i].body||truncateTime(r.shaft)!=prior[i].shaft||
           truncateTime(r.tip)!=prior[i].tip||truncateTime(r.side[0])!=prior[i].side[0]||
           truncateTime(r.side[1])!=prior[i].side[1]||r.count<prior[i].count)
          throw runtime_error("15 ms event mismatch");
      }
      s.report(p,tag+"-extended.csv",end);
      ofstream out(tag+"-trace-"+to_string(id)+".csv");
      out<<"step,soma_mV,shaft_mV,tip_mV,gE_uS,gI_uS\n"<<setprecision(12);
      for(int t=0;t<=end;t++){
        out<<t;for(auto v:samples[t])out<<','<<v;
        out<<'\n';
      }
      if(!out)throw runtime_error("trace write");
    }
  }
}
