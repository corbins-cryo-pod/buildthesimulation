// FFT convolution of a smooth far field, plus sparse finite-opening corrections.
// The calls below use the double precision FFTW3 C ABI, no vendor headers needed.
#pragma once
#include "sources.hpp"
#include <complex>
#include <memory>
extern "C" {
  struct fftw_plan_s;
  using Plan=fftw_plan_s*;
  Plan fftw_plan_dft_r2c_2d(int,int,double*,void*,unsigned);
  Plan fftw_plan_dft_c2r_2d(int,int,void*,double*,unsigned);
  void fftw_execute(const Plan);
  void fftw_destroy_plan(Plan);
}
struct Grid {
  static constexpr int nx=896,ny=540,n=nx*ny,nf=ny*(nx/2+1);
  using Spec=vector<complex<double>>;
  vector<double> work=vector<double>(n);
  Spec temp=Spec(nf), drive=Spec(nf);
  vector<Spec> kernel;
  vector<vector<double>> planes;
  Plan forward,inverse;
  struct Sample {
    int x,y,plane;
    double u[4],v[4],dz;
  };
  struct Patch {int site;float gain;};
  vector<Sample> sample;
  vector<int> starts;
  vector<Patch> patches;
  int nodes;
  // Match 1/r and its first three derivatives at 60 um.
  static double smooth(double r2){
    double t=1-r2/3600.;
    return 1000/(2*pi*.7)*(t>0?(1+t*(.5+t*(.375+t*.3125)))/60:1/sqrt(r2));
  }
  static void cubic(double p,double *w){
    w[0]=-p*(p-1)*(p-2)/6;w[1]=(p+1)*(p-1)*(p-2)/2;
    w[2]=-(p+1)*p*(p-2)/2;w[3]=(p+1)*p*(p-1)/6;
  }
  Grid(const Replay& db,const Cable& ax,double shift=0,
       const vector<pair<double,double>>* coordinates=nullptr):nodes(ax.count){
    forward=fftw_plan_dft_r2c_2d(ny,nx,work.data(),temp.data(),64);
    inverse=fftw_plan_dft_c2r_2d(ny,nx,temp.data(),work.data(),64);
    if(!forward||!inverse)throw runtime_error("FFTW plan failed");
    vector<double> heights={4,5,6};
    for(int i=0;i<=ax.soma;i++)heights.push_back(ax.high[i]);
    for(double z:heights){
      for(int y=0;y<ny;y++)for(int x=0;x<nx;x++)
        work[y*nx+x]=smooth(sq(z)+sq(10.*min(x,nx-x))+sq(10.*min(y,ny-y)))/n;
      fftw_execute(forward);kernel.push_back(temp);planes.emplace_back(n);
    }
    // Reserve one local patch list per compartment. Positions are fixed per sheet.
    int count=N*nodes;
    sample.resize(count);starts.resize(count+1);
    vector<double> xs(count),ys(count),zs(count);
    for(int i=0;i<N;i++){
      Cell c=db.cells[i];
      for(int j=0;j<nodes;j++){
        int p=i*nodes+j;
        double a=ax.along[j]-20;
        double px=coordinates?(*coordinates)[p].first:c.x+a*cos(c.angle);
        double py=coordinates?(*coordinates)[p].second:c.y+a*sin(c.angle);
        double x=xs[p]=(px+shift-5)/10;
        double y=ys[p]=(py-5)/10;
        double z=zs[p]=j<=ax.soma?ax.high[j]:c.z;
        auto& s=sample[p];
        s.plane=j<=ax.soma?j+3:1;s.dz=z-5;
        int ix=int(floor(x)),iy=int(floor(y));
        if(ix-1-384< -nx/2||ix+2>nx/2||iy-1-209< -ny/2||iy+2>ny/2)
          throw runtime_error("field grid too small");
        s.x=ix-1+nx;s.y=iy-1+ny;
        cubic(x-ix,s.u);cubic(y-iy,s.v);
        starts[p+1]=starts[p];
        if(z<60){
          for(int b=max(0,iy-6);b<=min(209,iy+6);b++){
            double r2=36-sq(y-b)-sq(z/10);
            if(r2<=0)continue;
            double t=sqrt(r2);
            int left=max(0,int(ceil(x-t))),right=min(384,int(floor(x+t)));
            starts[p+1]+=max(0,right-left+1);
          }
        }
      }
    }
    patches.resize(starts.back());
    #pragma omp parallel for schedule(static)
    for(int p=0;p<count;p++){
      double x=xs[p],y=ys[p],z=zs[p];int k=starts[p],iy=int(floor(y));
      if(k==starts[p+1])continue;
      for(int b=max(0,iy-6);b<=min(209,iy+6);b++){
        double r2=36-sq(y-b)-sq(z/10);
        if(r2<=0)continue;
        double t=sqrt(r2);
        int left=max(0,int(ceil(x-t))),right=min(384,int(floor(x+t)));
        for(int a=left;a<=right;a++){
          double dx=(x-a)*10,dy=(y-b)*10;
          double weight=potential(dx,dy,z)-smooth(sq(dx)+sq(dy)+sq(z));
          patches[k++]={b*385+a,float(weight)};
        }
      }
      if(k!=starts[p+1])abort();
    }
  }
  Grid(const Grid&)=delete;
  ~Grid(){fftw_destroy_plan(forward);fftw_destroy_plan(inverse);}
  void apply(const vector<double>& weights,const Cable& ax,vector<Field>& bank,
             const int* parents=nullptr){
    fill(work.begin(),work.end(),0.);
    for(int i=0;i<385*210;i++)work[i/385*nx+i%385]=weights[i];
    fftw_execute(forward);drive=temp;
    for(int z=0;z<int(kernel.size());z++){
      for(int j=0;j<nf;j++)temp[j]=drive[j]*kernel[z][j];
      fftw_execute(inverse);planes[z]=work;
    }
    #pragma omp parallel for schedule(static)
    for(int i=0;i<N;i++){
      Vec potentialByNode;
      for(int k=0;k<nodes;k++){
        int p=i*nodes+k;
        auto& s=sample[p];
        auto interp=[&](int z){
          auto& a=planes[z];double sum=0;
          for(int b=0;b<4;b++){
            double row=0;int y=(s.y+b)%ny;
            for(int j=0;j<4;j++)row+=s.u[j]*a[y*nx+(s.x+j)%nx];
            sum+=s.v[b]*row;
          }
          return sum;
        };
        double potentialMv=interp(s.plane);
        if(s.plane==1){
          double l=interp(0),h=interp(2);
          potentialMv+=s.dz*.5*((h-l)+s.dz*(h+l-2*potentialMv));
        }
        for(int j=starts[p];j<starts[p+1];j++){
          auto term=patches[j];potentialMv+=weights[term.site]*term.gain;
        }
        auto& f=bank[i].source;
        f[k]=0;
        if(k){
          int parent=parents?parents[k]:k-1;
          double flux=ax.edge[k]*(potentialMv-potentialByNode[parent]);
          f[parent]+=flux;f[k]-=flux;
        }
        potentialByNode[k]=potentialMv;
      }
    }
  }
};
