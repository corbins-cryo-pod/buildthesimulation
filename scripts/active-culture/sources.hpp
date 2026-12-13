#pragma once
#include "cable.hpp"
#include <omp.h>
#include <random>
#include <sstream>
#include <set>
struct Command {int site,status; double amp;};
constexpr int N=10000;
struct Sources {
  vector<double> x,y,w;
  vector<int> tiles[39][21];
  void add(Command c){
    double a=5+10*(c.site%385),b=5+10*(c.site/385);
    tiles[int(a/100)][int(b/100)].push_back(x.size());
    x.push_back(a); y.push_back(b); w.push_back(c.amp);
  }
  double voltage(double a,double b,double z,double radius)const{
    double p=0,z2=z*z,coef=1000/(2*pi*.7);
    int n=x.size();
    #pragma omp simd reduction(+:p)
    for(int j=0;j<n;j++){
      double dx=a-x[j],dy=b-y[j];
      p+=w[j]/sqrt(dx*dx+dy*dy+z2);
    }
    p*=coef;
    for(int k=max(0,int((a-radius)/100));k<=min(38,int((a+radius)/100));k++)
    for(int l=max(0,int((b-radius)/100));l<=min(20,int((b+radius)/100));l++)
      for(int j:tiles[k][l]){
        double dx=a-x[j],dy=b-y[j],d2=dx*dx+dy*dy+z2;
        if(d2<=radius*radius)p+=w[j]*(potential(dx,dy,z)-coef/sqrt(d2));
      }
    return p;
  }
};

struct Replay {
  vector<Cell> cells=vector<Cell>(N);
  vector<Command> commands=vector<Command>(N);
  vector<int> group,all;
  Replay(const char* path,const char* csv){
  ifstream sheet(path),file(csv);string line;getline(file,line);

  for(int i=0;i<N;i++){
    Cell& c=cells[i];
    if(!(sheet>>c.x>>c.y>>c.z>>c.angle>>c.previous)||!getline(file,line))throw runtime_error("bad command file");
    replace(line.begin(),line.end(),',',' ');istringstream row(line);
    int id;double unused;
    if(!(row>>id)||id!=i+1)throw runtime_error("bad command file");
    for(int j=1;j<=8;j++)row>>unused;
    auto& cmd=commands[i];if(!(row>>cmd.status>>cmd.site>>cmd.amp)||cmd.site<0)throw runtime_error("bad command file");
    if(cmd.status==3)group.push_back(i);
    all.push_back(i);
  }
  }
};
inline Field combine(const Cable& ax, Cell c,const Sources& src,double radius){
  double u=cos(c.angle),v=sin(c.angle),prev=0;
  Field f;
  for(int k=0;k<ax.count;k++){
    double s=ax.along[k]-20;
    double p=src.voltage(c.x+s*u,c.y+s*v,ax.high[k]?ax.high[k]:c.z,radius);
    f.source[k]=0;
    if(k){
      double flux=ax.edge[k]*(p-prev);
      f.source[k-1]+=flux;f.source[k]-=flux;
    }
    prev=p;
  }
  return f;
}
