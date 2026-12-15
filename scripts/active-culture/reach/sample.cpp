// Fluid-renormalized trilinear samples from the same 32 representative fields.
// Inverse maps the neuron coordinate to the canonical shank for each symmetry.
#include <algorithm>
#include <array>
#include <cmath>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <vector>
#include <omp.h>
using namespace std;
namespace fs=std::filesystem;
constexpr int N=10000,nodes=123;
template<class T>vector<T> readData(fs::path f,size_t n){
    vector<T> v(n);
    if(fs::file_size(f)!=n*sizeof(T)||!ifstream(f,ios::binary).read((char*)v.data(),n*sizeof(T))) throw runtime_error(f.string());
    return v;
}
struct Vertex {int i;double x,y,z,inverse;};
int main(int argc,char**argv){
    if(argc!=4)return 2;
    const fs::path root=argv[1],cell=root/argv[2],grid=root/("grid-"+string(argv[3])),dest=cell/("fields-"+string(argv[3]));
    const double h=stod(argv[3]);const int n=round(500/h);
    fs::create_directories(dest);
    auto xyz=readData<array<float,3>>(cell/"points.bin",N*nodes);
    auto flags=readData<unsigned char>(cell/"status.bin",N);
    auto mask=readData<unsigned char>(grid/"mask.bin",n*n*n);
    const int offset[8]={0,1,n,n+1,n*n,n*n+1,n*n+n,n*n+n+1};
    for(int shank=0;shank<8;shank++){
        const double begin=omp_get_wtime();
        vector<Vertex> v(N*nodes);
        for(int j=0;j<N*nodes;j++){
            double x=xyz[j][0],y=xyz[j][1],z=xyz[j][2];
            if(shank&4)swap(x,y);
            if(shank&1)x=500-x;
            if(shank&2)y=500-y;
            x=x/h-.5;y=y/h-.5;z=z/h-.5;
            if(min({x,y,z})<0||max({x,y,z})>=n-1)throw runtime_error("out of box");
            int i=(int(x)*n+int(y))*n+int(z);x-=int(x);y-=int(y);z-=int(z);
            double fluid=0;
            for(int k=0;k<8;k++) if(!mask[i+offset[k]])
                fluid+=(k&4?x:1-x)*(k&2?y:1-y)*(k&1?z:1-z);
            if(!flags[j/nodes]&&fluid<1.e-8)throw runtime_error("no fluid");
            v[j]={i,x,y,z,flags[j/nodes]?0.:1./fluid};
        }
        #pragma omp parallel for schedule(dynamic)
        for(int pad=0;pad<32;pad++){
            fs::path file=dest/(to_string(32*shank+pad)+".bin");
            if(fs::exists(file))continue;
            auto phi=readData<double>(grid/(to_string(pad)+".bin"),n*n*n);
            vector<float> result(N*nodes);
            for(int j=0;j<N*nodes;j++){
                const auto [idx,x,y,z,inverse]=v[j];
                const auto l=[&](int i){
                    const double *p=&phi[i];
                    return (1-y)*((1-z)*p[0]+z*p[1])+y*((1-z)*p[n]+z*p[n+1]);
                };
                result[j]=((1-x)*l(idx)+x*l(idx+n*n))*inverse;
            }
            auto tmp=file.string()+".tmp";
            ofstream out(tmp,ios::binary);
            out.write((char*)result.data(),result.size()*sizeof(float));out.close();
            if(!out)throw runtime_error("output");
            fs::rename(tmp,file);
        }
        cout<<cell<<" "<<h<<" "<<shank<<" "<<omp_get_wtime()-begin<<endl;
    }
}
