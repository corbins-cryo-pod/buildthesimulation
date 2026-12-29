// Minev 2015 spinal strip only. Micrometres, except where named.
export const P={width:3000,length:25000,base:100,pass:20,Cr:.005,Au:.035,
  diameter:300,raise:18,track:76,land:166,pitch:800,row:6000,extra:80,
  gap:50,lumen:100,portOffset:2000,inlet:17000,wireOD:300,capID:203.2,capOD:355.6,
  powder:[.5,1.2],youngPa:1.3e6,nu:.49,compositePa:1e7,rhoIdeal:2.44e-8,
  fluidViscosity:.001,pulseUs:200,pulseUA:100,rateHz:40};
// [frequency Hz, relaxed |Z| ohm, angle deg, at 45% |Z|, angle, recovered |Z|, angle].
// Manual graph reads (representative trace, not pooled data). Figure 3A.
export const eis=[[10,10300,-34,11600,-14,10100,-34],[100,4900,-26,10100,-9,4800,-26],
 [1000,2900,-17,9500,-6,2900,-17],[10000,2200,-10,9400,-6,2200,-10],
 [100000,1900,-10,9200,-12,1900,-10]];
export function section(strain=0,n=31){
 if(!Number.isFinite(strain)||strain<0||strain>.45)throw RangeError('Outside the illustrated 0–45% interval');
 const L=1+strain,t=1/Math.sqrt(L),width=P.lumen*t,clear=P.gap*t,length=(P.inlet-P.row-P.portOffset)*L;
 // Fully developed Stokes flow, rectangular duct. No catheter or entrance losses.
 let sum=0;
 for(let k=1;k<=n;k+=2)sum+=Math.tanh(k*Math.PI*width/(2*clear))/k**5;
 const correction=1-192/Math.PI**5*(clear/width)*sum;
 const Rh=12*P.fluidViscosity*length*1e-6/((width*1e-6)*(clear*1e-6)**3*correction);
 const main=P.base+P.pass;
 return {strain,L,t,width,clear,length,main:main*t,local:(main+P.extra)*t,roof:(P.extra-P.gap)*t,
  areaUm2:width*clear,volumeNL:width*clear*length/1e6,RhPaSm3:Rh,kPaPerUlS:Rh*1e-12,
  D0Nm:P.youngPa*(main*1e-6)**3/(12*(1-P.nu**2)),EA0N:P.youngPa*P.width*main*1e-12};
}
export function readout(s,index,amp=P.pulseUA,balance=1){
 const a=s.sites[index],t=s.terminals.find(x=>x.id===a.terminal);
 if(!a.activeMask?.count||!t||t.instance!==a.instance||a.face!=='top'||!a.areaUm2)throw Error('No exposed electrical site');
 const q=amp*P.pulseUs/1000; // µA µs -> nC
 const R=t.lengthUm*1e-6*P.rhoIdeal/(P.track*P.Au*1e-12);
 return {site:a.id,terminal:t.id,center:a.center,projectedUm2:a.areaUm2,wetUm2:a.wetAreaUm2,
 effectiveUm2:null,routeUm:t.lengthUm,idealLeadOhm:R,idealLeadDropMV:amp*R/1000,
 cathodicNC:-q,anodicNC:q*balance,residualNC:q*(balance-1),phaseUCcm2:q*1e5/a.areaUm2,
 returnNC:q*(1-balance),rateHz:P.rateHz,selected:1,unselected:6};
}
export function evidence(){
 const paper='https://doi.org/10.1126/science.1260318',sm='https://dash.harvard.edu/server/api/core/bitstreams/7312037d-70d8-6bd4-e053-0100007fdf3b/content',
 fig=sm+'#page=13',supp=sm+'#page=42';
 const entry=(id,status,source,note,uncertainty=null)=>({id,status,source,note,uncertainty});
 return [
 entry('spinal','Reported',paper,'Fig. 1 & Methods pp. 41–43. Seven spinal sites in three rows. The 25 × 3 mm anatomical span sets an approximate strip envelope.'),
 entry('stack','Reported',supp,'S1, pp. 41–43. Sylgard 184 base 100 µm, evaporated Cr/Au 5/35 nm, permanent 20 µm cover. Upper 20 µm stencil removed.'),
 entry('face','Reported',supp,'Fig. 1D, S1, S2, S13. Ø300 µm Pt–silicone bumps. Powder 0.5–1.2 µm. About 10 MPa in a 4:1 test pillar.'),
 entry('lumen','Reported',supp,'Methods p. 43. Local 80 µm PDMS, 100 × 50 µm lumen ending 2 mm caudal to the last triad. Roof 30 µm by subtraction.'),
 entry('join','Reported',supp,'Methods pp. 43–44. PE tube 0.008/0.014 inch ID/OD. 300 µm insulated steel wires, H27D joints, silicone seal. Inputs cropped.'),
 entry('fit','Inferred',fig,'Figs. 1C–F. Flat strip, 0.8 mm lateral pitch, 6 mm row interval, 18 µm crown, 76 µm routes, connector outline and vertical inlet are reconstructions.'),
 entry('surface','Illustrative',fig,'Fig. 1D and S13 guide the fixed relief. Particle positions, gold fissures, optical colors, transparency, SE yields and finish are synthetic. No damaged or fatigued surface is modeled.'),
 entry('mechanics','Estimated',fig,'Fig. 1B, S9. 1.3 MPa from ≈0.13 MPa at 10% elongation. ν = 0.49 assumed. The affine poses preserve volume, without predicting local stress.',200000),
 entry('eis','Reported',sm+'#page=15','Fig. 3A,E. In vitro 5.2 ± 0.8 kΩ at 1 kHz, n = 28. Example spectra are separate manual graph readings, about ±0.5 kΩ and ±3°. S12 fatigue is measured after unloading.',800),
 entry('pulses','Reported',sm+'#page=49','S11, Methods pp. 47–48. PBS, SCE, Pt counter. 100 µA balanced pulses, 200 µs/phase, 40 Hz in endurance test.'),
 entry('ideal','Assumed',paper,'Fig. 3 and S3 benchmarks only. Ideal homogeneous Au resistivity 24.4 nΩ m and waterlike viscosity 1 mPa s are scenario inputs. Real cracked film resistance, pure interface impedance and noise are unknown.'),
 entry('supplement','Source', 'https://infoscience.epfl.ch/bitstreams/dcdbff5d-c42a-493c-87de-725acb6892bc/download','EPFL supplement. The linked Harvard author copy includes the fabrication methods and primary figures.')];
}
