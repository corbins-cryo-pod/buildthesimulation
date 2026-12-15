// Sample the homogeneous conductor with the same cell-centred trilinear rule as the shank model.
#include <cmath>
#include <algorithm>
extern "C" void sample(const double* field,const float* points,float* output,int count,int n,int sym){
    #pragma omp parallel for schedule(static)
    for(int k=0;k<count;k++){
        double x=points[3*k],y=points[3*k+1],z=points[3*k+2];
        if(sym&4)std::swap(x,y);
        if(sym&1)x=500-x;
        if(sym&2)y=500-y;
        x=x*n/500-.5;y=y*n/500-.5;z=z*n/500-.5;
        const double* p=field+(int(x)*n+int(y))*n+int(z);
        x-=int(x);y-=int(y);z-=int(z);
        auto bilinear=[&](const double* a){
            return (1-y)*((1-z)*a[0]+z*a[1])+y*((1-z)*a[n]+z*a[n+1]);
        };
        output[k]=(1-x)*bilinear(p)+x*bilinear(p+n*n);
    }
}
