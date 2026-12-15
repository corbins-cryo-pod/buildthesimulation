#pragma once
#define REACH_LOG
#define VOLUME_ENGINE_ONLY
#include "../volume/active.cpp"
struct Pose { double site[3][3],dir[3]; };
static_assert(sizeof(Pose)==12*sizeof(double));
constexpr double factor=3000./(4*pi); // µA, µm, 1/3 S/m -> mV
// A uniform spherical shell source, radius 3 µm, in an unbounded homogeneous
// medium. Inside the shell the potential is constant. No displaced volume.
inline double voltage(const Point& p,const Pose& pos,int tripole,double offset){
    double sum=0;
    for(int k=0;k<(tripole?3:1);++k){
        double r2=0;
        for(int j=0;j<3;++j)r2+=sq(p[j]-(pos.site[k][j]+offset*pos.dir[j]));
        sum+=(k?-.5:1.)/sqrt(max(9.,r2));
    }
    return factor*sum;
}
