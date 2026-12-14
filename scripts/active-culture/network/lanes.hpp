#pragma once
// Eight independent trees grouped by geometry. The scalar path in tree.hpp
// remains available for cross-checks and machines without AVX-512.
#if defined(__AVX512F__) && !defined(NET_SCALAR)
#include <immintrin.h>
using V=__m512d;
struct Packed {
  V v,m,h,n;
};
template<class F> inline V gatherEight(F read){
  return _mm512_setr_pd(read(0),read(1),read(2),read(3),read(4),read(5),read(6),read(7));
}
inline void integrate(const Tree* const* models,Neuron* cells,const Field* fields,int begin,int end,const Input* inputs,const double* secondary=nullptr){
  auto& ax=*models[0];
  Packed a[M];V na[M],source[M],D[M],rhs[M];
  static_assert(sizeof(Gate)==6*sizeof(double));
  for(int j=0;j<ax.count;j++){
    a[j].v=gatherEight([&](int i){return cells[i].state[j].v;});
    a[j].m=gatherEight([&](int i){return cells[i].state[j].m;});
    a[j].h=gatherEight([&](int i){return cells[i].state[j].h;});
    a[j].n=gatherEight([&](int i){return cells[i].state[j].n;});
    na[j]=gatherEight([&](int i){return models[i]->na[j];});
    source[j]=gatherEight([&](int i){return fields[i].source[j];});
  }
  V ge=gatherEight([&](int i){return cells[i].ge;});
  V gi=gatherEight([&](int i){return cells[i].gi;});
  const double decE=exp(-dt/3.7),decI=exp(-dt/8.6);
  for(int s=begin;s<end;s++){
    if(inputs){
      ge+=gatherEight([&](int i){return inputs[i].e[s-begin];});
      gi+=gatherEight([&](int i){return inputs[i].i[s-begin];});
    }
    const double amp=s<50?(s<20?-1:s>=30?1:0):(secondary?secondary[s]:0);
    for(int j=0;j<ax.count;j++){
      Packed& p=a[j];
      if(_mm512_cmp_pd_mask(p.v,_mm512_set1_pd(-250),_CMP_NGE_UQ)||
         _mm512_cmp_pd_mask(p.v,_mm512_set1_pd(150),_CMP_NLE_UQ))abort();
      __m256i off=_mm256_mullo_epi32(_mm512_cvtpd_epi32(p.v*50.),_mm256_set1_epi32(6));
      auto* rates=ax.rate[j];
      auto get=[&](const double* ptr){return _mm512_i32gather_pd(off,ptr,8);};
      p.m+=get(&rates->dm)*(get(&rates->m)-p.m);
      p.h+=get(&rates->dh)*(get(&rates->h)-p.h);
      p.n+=get(&rates->dn)*(get(&rates->n)-p.n);
      V nk=p.n*p.n;nk*=nk;nk*=nk;
      V gn=na[j]*p.m*p.h,gk=ax.k[j]*nk;
      D[j]=ax.diag[j]+gn+gk;
      rhs[j]=ax.cap[j]*p.v+70.*gn-90.*gk-75*ax.leak[j]+amp*source[j];
    }
#ifdef SYNAPSE_STUDY
    if(sensitivity::site==1){
      D[5]+=ge+gi;rhs[5]-=80.*gi;
    }else if(sensitivity::site==2){
      D[5]+=ge;D[ax.soma]+=gi;rhs[ax.soma]-=80.*gi;
    }else
#endif
    {D[ax.soma]+=ge+gi;rhs[ax.soma]-=80.*gi;}
    ge*=decE;gi*=decI;
    for(int j=ax.count-1;j>0;j--){
      int parent=ax.parent[j];V f=ax.edge[j]/D[j];
      D[parent]-=f*ax.edge[j];rhs[parent]+=f*rhs[j];
    }
    a[0].v=rhs[0]/D[0];
    for(int j=1;j<ax.count;j++)a[j].v=(rhs[j]+ax.edge[j]*a[ax.parent[j]].v)/D[j];
#ifdef COMMAND_AUDIT
    if(traceCell>=cells&&traceCell<cells+8){
      const int i=int(traceCell-cells);
      recordSample(s+1,a[ax.soma].v[i],a[ax.probe].v[i],a[ax.ends[0]].v[i],ge[i],gi[i]);
    }
#endif
#ifdef SYNAPSE_STUDY
#ifdef SYNAPSE_OBSERVE
    for(int i=0;i<8;i++)recording::observe(int(cells+i-static_cast<const Neuron*>(recording::startAddress)),s,ax.probe,[&](int j){return double(a[j].v[i]);});
#endif
    if(sensitivity::masked(s))continue;
    int t=s+1-sensitivity::onset;
    int clockStep=s+1;
#else
    if(s<50)continue;
    int t=s+1,clockStep=t;
#endif
#ifdef REACH_LOG
    for(int j=0;j<ax.count;j++){
      unsigned bits=_mm512_cmp_pd_mask(a[j].v,_mm512_setzero_pd(),_CMP_GE_OQ);
      while(bits){cells[__builtin_ctz(bits)].seen.note(j,t);bits&=bits-1;}
    }
#endif
    for(int i=0;i<8;i++){
      auto& r=cells[i].seen;double v=a[ax.soma].v[i];
      r.somaPeak=max(r.somaPeak,v);
      if(v<-40)r.below=true;
      if(v>=0&&r.below){r.below=false;r.count++;if(r.body<0)r.body=t;}
      if(a[ax.probe].v[i]>=-20&&r.shaft<0)r.shaft=t;
      for(int b=0;b<(ax.split==ax.count?1:3);b++){
        double tip=a[ax.ends[b]].v[i];
        if(tip>=0){
          int& event=b?r.side[b-1]:r.tip;
          if(event<0)event=t;
          if(inputs&&r.lastRelease[b]<0){cells[i].release.push_back({clockStep,b});r.lastRelease[b]=clockStep;}
        }else if(tip<-40&&r.lastRelease[b]>=0&&clockStep-r.lastRelease[b]>=200)r.lastRelease[b]=-10000;
      }
    }
  }
  for(int i=0;i<8;i++){
    cells[i].ge=ge[i];cells[i].gi=gi[i];
    for(int j=0;j<ax.count;j++)cells[i].state[j]={a[j].v[i],a[j].m[i],a[j].h[i],a[j].n[i]};
  }
}
#else
inline void integrate(const Tree* const* models,Neuron* cells,const Field* fields,int begin,int end,const Input* inputs,const double* secondary=nullptr){
  for(int i=0;i<8;i++)models[i]->window(cells[i],fields[i],begin,end,
      inputs?inputs[i].e:nullptr,inputs?inputs[i].i:nullptr,inputs!=nullptr,secondary);
}
#endif
