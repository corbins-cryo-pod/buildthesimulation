// Apply a symmetry of the conductor to each cell location before interpolation.
#include <algorithm>
#include <cmath>
#include <stdexcept>
extern "C" int interpolate(const double* v,const unsigned char* mask,const float* xyz,
                          const unsigned char* status,float* out,int count,int n,int sym) {
    int bad=0;
    #pragma omp parallel for reduction(+:bad) schedule(static)
    for(int k=0;k<count;k++){
        if(status[k/123]){out[k]=0;continue;}
        double x=xyz[3*k],y=xyz[3*k+1],z=xyz[3*k+2];
        if(sym&4)std::swap(x,y);
        if(sym&1)x=500-x;
        if(sym&2)y=500-y;
        if(sym&8)z=500-z;
        x=x*n/500-.5;y=y*n/500-.5;z=z*n/500-.5;
        if(std::min({x,y,z})<0||std::max({x,y,z})>=n-1){bad++;continue;}
        int i=(int(x)*n+int(y))*n+int(z);
        x-=int(x);y-=int(y);z-=int(z);
        double sum=0,fluid=0;
        for(int h=0;h<8;h++){
            int j=i+(h&1?1:0)+(h&2?n:0)+(h&4?n*n:0);
            if(mask && mask[j])continue;
            double w=(h&4?x:1-x)*(h&2?y:1-y)*(h&1?z:1-z);
            sum+=w*v[j];fluid+=w;
        }
        if(fluid<1.e-8){bad++;continue;}
        out[k]=sum/fluid;
    }
    return bad;
}
