#pragma once
// A warm-up keeps a single causal release clock. Observations use stimulus time.
namespace sensitivity{
inline int onset=0,blank=0,site=0;
inline bool masked(int step){
    if(step<onset)return false;
    int s=step-onset;
    return blank==1?(s<450&&s%100<50):(blank==0&&s<50);
}
}
