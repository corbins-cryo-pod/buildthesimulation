// Three shared, conserved accessories. The film carrier is a metrology
// witness of the Phase I run. The original coupon stays in the film room.
import {hardware,joint,paint} from '../culture/fixtures-geometry.js';

const top=-Math.PI/2;
export function item(id){
  const group=joint(null,'Imaging · '+id);
  const h=hardware(),{box,disc,ring,text,steel,dark,green,enamel}=h;
  const gold=paint('Edge contacts',0xe8b966,.71,.24);
  const navy=paint('Anodized indigo',0x183856,.48,.28);
  const film=paint('Witness coating',0xe6ad56,.58,.29);
  const chip=joint(group,'Registered surface');
  if(id==='img-data'){
    box(group,navy,0,.006,0,.091,.012,.065,.002);
    box(group,steel,0,.0122,0,.084,.0008,.043);
    box(group,dark,0,.0114,-.026,.066,.002,.01);
    for(let i=-6;i<=6;i++)box(group,gold,i*.0047,.0128,-.026,.003,.0005,.009);
    for(let k=0;k<4;k++)box(group,dark,0,.0124,.023+k*.0024,.069,.001,.001);
    text(group,'CP   /   IMG    01',0,.013,0,.072,.017,top,'#f4eacb','#16343a');
    for(const x of [-.037,.037])disc(group,dark,x,.0126,-.016,.002,.001);
    box(chip,green,0,.0134,.015,.048,.001,.004);
  }else{
    const ref=id==='img-ref';
    box(group,dark,0,.003,0,.116,.006,.081,.002);
    box(group,steel,0,.006,0,.111,.001,.076);
    box(group,navy,0,.0067,-.005,.096,.001,.053);
    if(ref){
      for(let x=-5;x<=5;x++)for(let y=-3;y<=3;y++){
        const l=(x||y)?.0028:.005;
        box(group,enamel,x*.008,.00745,y*.007-.005,l,.00025,.00055);
        box(group,enamel,x*.008,.00745,y*.007-.005,.00055,.00025,l);
      }
      ring(group,gold,0,.0075,-.005,.0032,.00035);
    }else box(chip,film,.024,.00743,-.005,.048,.00045,.053);
    for(const x of [-1,1])for(const z of [-1,1])disc(group,dark,x*.051,.0066,z*.032,.002,.001);
    text(group,ref?'REF   /   100 µm':'C–01    /   FILM',0,.007,.029,.078,.011,top);
    box(group,gold,-.052,.0068,-.019,.004,.001,.015);
  }
  h.flush();
  return {group,update(s){
    if(id==='img-data')chip.visible=!!s.lab?.archive.saved.length;
    if(id==='img-film')chip.visible=!!s.lab?.links.film;
  }};
}
