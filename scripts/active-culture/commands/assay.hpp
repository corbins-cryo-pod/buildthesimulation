#pragma once
#define NETWORK_EMBED
#include "../network/replay.cpp"
#include <filesystem>
#include <thread>
namespace fs=std::filesystem;
constexpr int columns=385,rows=210,contacts=columns*rows;
using Drive=vector<double>;
using Fields=vector<Field>;
using Results=vector<Track>;
struct Assay : Circuit {
 string folder; const Tree& ref; vector<string> masks;
 Assay(string folder):Circuit(folder,"spaced"),folder(folder+"/"),ref(*templates[22]){
  ifstream in(dir+"masks");masks.emplace_back();
  for(int j=1;j<=40;j++){
    string s;in>>s;if(s.size()!=N||count(s.begin(),s.end(),'1')!=1000)throw runtime_error("bad mask");masks.push_back(s);
  }
 }
 string baseName(int p){return folder+"base-all-"+to_string(p)+"-40-steered";}
 Drive drive(int p){
  string name=baseName(p);
  ifstream in(name+".bin",ios::binary);
  Drive d(contacts);
  if(!in.read(reinterpret_cast<char*>(d.data()),contacts*sizeof(double)))throw runtime_error("missing drive "+name);
  string old;ifstream prev(name+".txt");prev>>old;
  if(old.size()!=N)throw runtime_error("missing mask");
  for(int i=0;i<N;i++)if((old[i]=='2'||old[i]=='3')!=(masks[p][i]=='1'))throw runtime_error("changed target");
  return d;
 }
 void saveDrive(const string& file,const Drive& d){
   double pos=0,neg=0;
   for(auto x:d){
    if(!(abs(x)<=1.2000001))throw runtime_error("site");
    if(x>0)pos+=x;else neg-=x;
   }
   if(abs(pos-neg)>1e-6||pos>900.00001)throw runtime_error("limit");
   ofstream f(file,ios::binary);
   if(!f.write(reinterpret_cast<const char*>(d.data()),d.size()*sizeof(double)))throw runtime_error("save weights");
 }
 void storeField(const string& path){
  ofstream f(path,ios::binary);
  for(auto& b:fields)if(!f.write(reinterpret_cast<const char*>(b.source.data()),ref.count*sizeof(double)))throw runtime_error("write field");
 }
 void loadField(const string& path){
  ifstream f(path,ios::binary);
  for(auto& b:fields)if(!f.read(reinterpret_cast<char*>(b.source.data()),ref.count*sizeof(double)))throw runtime_error("read field");
 }
 Results readResult(int p,string file){
  ifstream f(file);string line;getline(f,line);
  Results result(N);
  for(int i=0;i<N;i++){
    if(!getline(f,line))throw runtime_error("missing event "+file);
    replace(line.begin(),line.end(),',',' ');istringstream row(line);
    int k,m,prev,inhib;double a,b;
    auto&r=result[i];
    if(!(row>>k>>m>>prev>>a>>b>>inhib>>r.body>>r.shaft>>r.tip>>r.side[0]>>r.side[1]>>r.count)||k!=i+1||m!=masks[p][i]-'0'||inhib!=type[i])throw runtime_error("identity");
  }
  return result;
 }
 void report(int p,string file,int end=horizon){
  string tmp=file+".tmp";ofstream out(tmp);
  out<<"cell_id,requested,prior_full,ais_factor,distal_factor,inhibitory,soma_step,shaft_step,trunk_tip_step,side_a_step,side_b_step,soma_events,full_5ms,full_end\n";
  string prev;ifstream orig(baseName(p)+".txt");orig>>prev;
  int hit=0,extra=0,any=0,strict=0;
  for(int i=0;i<N;i++){
   const auto& r=neurons[i].seen;
   if(r.invalid)throw runtime_error("invalid solution");
   bool wanted=masks[p][i]=='1';
   if(wanted){hit+=r.full(end);strict+=r.full(end)&&min(r.side[0],r.side[1])>0;}
   else{extra+=r.full(end);any+=max({r.body,r.tip,r.side[0],r.side[1]})>0;}
   out<<i+1<<','<<wanted<<','<<(prev[i]=='1'||prev[i]=='3')<<','<<.9+.1*(indices[i]/5%3)<<",1,"<<type[i]<<','<<r.body<<','<<r.shaft<<','<<r.tip<<','<<r.side[0]<<','<<r.side[1]<<','<<r.count<<','<<r.full(500)<<','<<r.full(end)<<'\n';
  }
  out.close();if(!out)throw runtime_error("result write");fs::rename(tmp,file);
  cerr<<file<<" hits "<<hit<<" extras "<<extra<<" strict "<<strict<<" veto "<<any<<" elapsed "<<omp_get_wtime()-start<<endl;
 }
};
