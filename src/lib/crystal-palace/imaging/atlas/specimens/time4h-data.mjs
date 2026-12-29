// All distances in micrometres in the drawing frame. No patient coordinates.
export const params={
  id:'BTSD-0006',revision:'Guiho 2021 / TIME-4H · 1.0.0',
  strip:350,run:11700,first:5000,pitch:750,offset:375,aperture:80,landing:100,
  groundPitch:125,groundRows:[[33,3.5],[39,0],[37,4.5]],groundX:3900,groundY:45,
  base:5,cap:5,lowerSiC:.05,pt:.30,upperSiC:.04,ir:.1,oxide:.8,
  trace:10,trackCenters:[0,-60,-76,-92,-108,-124,-140],
  foldRadius:100,radiusRange:[75,300],cable:100000,connector:4600,
  wireCount:16,wireRadius:34,jacketRadius:46,windRadius:660,windTurns:18,
  tubeRadius:1050,threadD:125,filmEnd:20800,
  sigma:1.5,currentUA:100,widthUS:20,gapUS:100,
  EIS:{Hz:1000,active:{ohm:5700,deg:-9.8},ground:{ohm:500,deg:-1.1},condition:'Hydrated SIROF, PBS, 10 mV three-electrode EIS. Separate TIME-4H series. No transfer to the pulse model.'}
};
const G='https://www.mdpi.com/1424-8220/21/21/7219',C='https://doi.org/10.1038/s41528-023-00284-x';
const S='https://static-content.springer-cdn.net/esm/art%3A10.1038%2Fs41528-023-00284-x/MediaObjects/41528_2023_284_MOESM1_ESM.pdf';
const K='https://pmc.ncbi.nlm.nih.gov/articles/PMC5521907/';
const W='https://assets-eu.researchsquare.com/files/rs-6188325/v2_covered_6a80d066-8da0-463f-a77c-f8df24150e13.pdf';
export const evidence=[
 ['guiho',G,'Reported · Fig. 2a and §2.2.2','Seven active sites per face, 750 µm pitch, 375 µm stagger. Two separate groups of 109 openings. All diameters 80 µm. L-shaped film, screen-printed ceramic, 16 PEI-insulated MP35N conductors in silicone, 10 cm cable, NCP-16-DD and Prolene sling.'],
 ['mask',C,'Reported · Figs. 7–8 and Design considerations','125 µm triangular ground lattice, three rows, 100 µm buried ground pads. Both groups use Ir and SIROF. The 4.875 mm combined span confirms the half-step.'],
 ['stack',S,'Reported · Supplementary Fig. 1, pp. 1–2','BPDA-PPD polyimide 5 + 5 µm. SiC / Pt / SiC tracks 50 / 300 / 40 nm. Ir / SIROF 100 / 800 nm over Pt at openings. Same design family, separate production series.'],
 ['eis',S,'Reported · Supplementary Table 1, p. 3','1 kHz in PBS, 10 mV. Active 5.7 kΩ ∠−9.8°, return 0.5 kΩ ∠−1.1°. Separate measurements against Ag/AgCl with a Pt counter.'],
 ['aux',K,'Reported · §2.2','Approx. 11 µm film, 4.6 mm connector and 125 µm suture context. The 40 cm human lead is excluded.'],
 ['row',C,'Image estimate · Fig. 4d VI','Right ground, explant 17-0058. Counted 33 / 39 / 37 circles. Longitudinal starts 3½ / 0 / 4½ pitches. Opposite pattern assumed congruent.'],
 ['outline',C,'Image estimate · Fig. 8a','Nominal arm length 11.7 mm, transition ends at 20.8 mm. Flap and MFI outlines estimated. The 1 mm enlarged strip figure is schematic.'],
 ['strip',W,'Assumed · Neuroelectric module','350 µm strip taken as a later computational proxy. Physical width unresolved. The old 160 µm crop is archived.'],
 ['pose',G,'Assumed · Fig. 2a','100 µm neutral radius and 75–300 µm sensitivity. Trace art, axial origin, layer steps, mount, winding, suture pose and cable projection are reconstructions. Pin order unknown.'],
 ['finish',C,'Illustrative · Fig. 4b,d','Visual finishes and porous contrast are qualitative. No pore metrology, damage, sensitivity or impedance is inferred from appearance.'],
 ['bench',G,'Calculated · §2.2.3','One active terminal and a single same-face return in an illustrative 1.5 S/m half-space. The other return is open. No hardware tie is inferred.']
].map(([id,source,status,note])=>({id,source,status,note,uncertainty:null}));
export function stack(p=params){
  const metal=p.base+p.lowerSiC+p.pt,track=metal+p.upperSiC,total=track+p.cap;
  return {metal,track,total,surface:metal+p.ir+p.oxide,neutral:total/2};
}
export function positions(p=params){
  const out=[],s=stack(p);
  function disk(side,x,y,id,terminal,role){
    const sign=side==='L'?1:-1;
    const area=Math.PI*(p.aperture/2)**2;
    out.push({index:out.length,id,side,role,terminal,instance:'oxide-'+id,part:'sirof',face:'top',
      center:[x,y,sign*(p.foldRadius+s.surface-s.neutral)],normal:[0,0,sign],diameterUm:p.aperture,
      areaUm2:area,wetAreaUm2:area,effectiveAreaUm2:null,region:terminal});
  }
  for(const side of ['L','R'])for(let i=0;i<7;i++){
    const id=side+(i+1);
    disk(side,0,p.first+i*p.pitch+(side==='R'?p.offset:0),id,id,'drive');
  }
  for(const side of ['L','R']){
    const t='G'+side;
    for(const [row,[count,start]] of p.groundRows.entries())for(let j=0;j<count;j++){
      disk(side,p.groundX+(start+j)*p.groundPitch,p.groundY+(row-1)*p.groundPitch*Math.sqrt(3)/2,t+'-'+(row+1)+'-'+String(j+1).padStart(2,'0'),t,'return');
    }
  }
  return out;
}
export function terminalTable(sites){
  return [...new Set(sites.map(o=>o.terminal))].map((id,i)=>{
    const a=sites.filter(o=>o.terminal===id);
    return {id,role:a[0].role,channel:i<14?i:null,instance:a[0].instance,instances:a.map(s=>s.instance),
      lead:'net-'+id,hardwarePin:null,areaUm2:a.reduce((v,s)=>v+s.areaUm2,0)};
  });
}
