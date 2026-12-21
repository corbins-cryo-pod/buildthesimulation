import {hologramSubjects} from './hologram-specimens.js';
import {createHologramLibrary} from './hologram-library.js';
import {entries as anatomyEntries, levelNames} from './anatomy/catalog.js';
import {browserApps} from './browser-apps.js';
import * as THREE from 'three';
import {minDiagonal, maxDiagonal, monitorLimit} from './desktop-monitors.js';

const W=1200,H=880,PW=1.36,PH=PW*H/W;
const tabs=[['home','Overview'],['modes','Modes'],['locations','Locations'],['build','Build'],['environment','Environment'],['graphics','Graphics'],['session','Session']];
const monitorGuide=[
  'Display a window on a Palace monitor',
  '1. Connect Quest Link or Air Link to your PC. Open the Palace in Chrome or Edge on the PC.',
  '2. Open Google or YouTube in another tab. In Desktop monitors, add a monitor and share that tab.',
  '3. Select Enter VR on the Palace page. Use your PC mouse and keyboard to control the source.',
  'Use Windows with a standalone Quest',
  'On Windows 11, install Mixed Reality Link. On Quest, open Quick Settings, then Virtual Display.',
  'Choose Add a new device, then Windows 11. Pair on the same network with your PC unlocked.',
  'The Quest manages this desktop panel. Palace monitors keep their own positions in the room.'
];
export const MENU_TABS=tabs.map(([id])=>id);
export function menuPageItems(items,index,size=8){
  const page=Math.min(Math.max(0,Math.floor(Number(index)||0)),Math.max(0,Math.ceil(items.length/size)-1));
  return {page,pages:Math.max(1,Math.ceil(items.length/size)),items:items.slice(page*size,(page+1)*size)};
}
export function createPalaceCommandMenu({scene,host,getState,dispatch,getConstruction,onClose}){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d');const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(PW,PH),new THREE.MeshBasicMaterial({map:texture,depthTest:false,depthWrite:false,side:THREE.FrontSide}));
  panel.name='Palace command menu';panel.renderOrder=2000;panel.visible=false;scene.add(panel);
  const desktop=document.createElement('section');desktop.hidden=true;desktop.setAttribute('aria-label','Laboratory control menu');desktop.style.cssText='border:1px solid #9c9076;padding:12px;margin:10px 0;gap:8px;flex-wrap:wrap;align-items:center';host.append(desktop);
  const library=createHologramLibrary(()=>paint());
  const stage=host.querySelector('.palace-stage');
  let revision=0,objectPage=0;
  const targets=[];let open=false,xr=false,tab='home',locPage=0,locGroup='places',confirmation=null,note='',hovered=null,disposed=false;
  const pos=new THREE.Vector3(),dir=new THREE.Vector3(),q=new THREE.Quaternion(),ray=new THREE.Raycaster(undefined,undefined,.01,8);
  const dot=new THREE.Mesh(new THREE.CircleGeometry(.009,16),new THREE.MeshBasicMaterial({color:0xf5d293,depthTest:false,depthWrite:false}));dot.renderOrder=2001;dot.visible=false;panel.add(dot);
  function text(s,x,y,size=26,color='#e6dfce',bold=false){ctx.fillStyle=color;ctx.font=(bold?'600 ':'')+size+'px system-ui,sans-serif';ctx.fillText(s,x,y);}
  function fit(s,w,size){ctx.font='500 '+size+'px system-ui,sans-serif';const full=String(s);let t=full;if(ctx.measureText(t).width<=w)return t;while(t.length&&ctx.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…';}
  function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
  function button(x,y,w,h,label,key,{selected=false,disabled=false,detail='',danger=false}={}){
    const target={x,y,w,h,label,key,disabled,detail,selected};targets.push(target);
    const hi=hovered===key&&!disabled;rect(x,y,w,h,disabled?'#323833':hi?'#706747':selected?'#645943':danger?'#523e36':'#3b453e');
    ctx.strokeStyle=selected||hi?'#d9be86':'#777866';ctx.lineWidth=selected?2.5:1;ctx.strokeRect(x+.5,y+.5,w-1,h-1);
    text(fit(label,w-24,24),x+12,y+(detail?31:h/2+8),24,disabled?'#91978e':'#f2ecdc',true);
    if(detail)text(fit(detail,w-24,18),x+12,y+55,18,disabled?'#777e74':'#c6c7b5');
  }
  function pair(list,y=182,h=78){list.forEach((a,i)=>button(38+i%2*566,y+Math.floor(i/2)*(h+12),548,h,a[0],a[1],a[2]||{}));}
  function heading(t,sub){text(t,38,139,32,'#efe2c5',true);if(sub)text(fit(sub,1115,21),38,168,21,'#aeb9aa');}
  let lastCountLabel='';
  function detailCount(visible,total){
    const label=visible+' / '+total+' devices at simulation detail';
    if(label===lastCountLabel)return;
    lastCountLabel=label;
    if(xr){
      rect(38,490,1100,58,'#222b26');text(label,38,529,24);texture.needsUpdate=true;
    }else{
      const output=desktop.querySelector('[data-detail-count]');
      if(output)output.textContent=label;
    }
  }
  function paint(){
    if(disposed||!open)return;
    const s=getState(),env=s.environment||{};targets.length=0;
    rect(0,0,W,H,'#222b26');ctx.strokeStyle='#a49a7d';ctx.lineWidth=3;ctx.strokeRect(3,3,W-6,H-6);
    text('CRYSTAL PALACE',38,47,32,'#dec89b',true);text('LABORATORY CONTROL',345,47,22,'#b6c0b0');button(1030,15,132,42,'Close','close');
    const projection=tab.startsWith('hologram');
    if(projection)button(38,68,300,44,'Laboratory menu','tab:home');
    else tabs.forEach(([id,label],i)=>button(38+i*161,67,153,45,label,'tab:'+id,{selected:tab===id}));
    if(confirmation){
      heading(confirmation.title,confirmation.detail);button(38,205,548,80,'Confirm', 'confirm',{danger:true});button(604,205,548,80,'Cancel','cancel'); 
    }else if(tab==='home'){
      heading('Laboratory command center',s.construction?'Construction draft active · normal instrument physics paused':'Scientific simulation active');
      pair([['Modes','tab:modes',{detail:'Operate, inspect, move or construct'}],['Go to location','tab:locations',{detail:'Named viewpoints and equipment stops'}],['Furniture & devices','tab:build',{detail:'Build, add, remove and save'}],['Weather & lighting','tab:environment',{detail:'Time, lamps, rain and storms'}],['Graphics','tab:graphics',{detail:'Headset performance and equipment detail'}],['Save & session','tab:session',{detail:'Draft, shared session and exit VR'}],['Design Atlas','atlas',{disabled:s.construction,detail:'Neural interface design bench'}],['Internet workstation','desk',{disabled:s.construction,detail:'Open the in-room browser'}]],193,94);
      button(38,625,548,65,'Desktop monitors','tab:monitors');
      button(604,625,267,65,'Avatar','tab:avatar');
      button(885,625,267,65,'Posture & chair','tab:posture');
      button(38,701,548,48,'Holograms','tab:holograms',{disabled:s.construction});
      button(604,701,267,48,'Nerve experiment','research',{disabled:s.construction});
      button(885,701,267,48,'Neuron validation','validation',{disabled:s.construction});
    }else if(tab==='holograms'){
      heading('Hologram controls','Choose a model to add it to the room.');
      button(365,68,348,44,'Nerve experiment','research',{disabled:s.construction});
      button(730,68,422,44,'Anatomy atlas','tab:hologram-anatomy',{disabled:s.construction});
      pair([['Neuron atlas','browse:neurons',{detail:'Allen cells and H01 neurite reconstructions'}],
        ['Neural devices','browse:devices',{detail:'Device geometry and component diagrams'}],
        ['Move, rotate & scale','tab:hologram-controls',{detail:s.hologramLabel||'Select a model',disabled:!s.hologram}],
        ['Objects in room ('+s.objects.length+')','tab:hologram-objects',{disabled:!s.objects.length}],
        ...Object.entries(hologramSubjects).map(([id,[name,detail]])=>[name,'hologram:'+id,{detail,selected:s.hologram===id}]),
        ['Bring back to my hands','hologram:recall',{disabled:!s.hologram}],['Remove selected object','hologram:hide',{disabled:!s.hologram}]],184,84);
      if(s.anatomy)button(38,670,548,62,'Identify & isolate structures','tab:hologram-structures');
      button(604,670,548,62,s.fields?'Field controls':'Neural electric fields',s.fields?'tab:hologram-fields':'hologram:neural-fields',{disabled:s.construction});
    }else if(tab==='hologram-fields'){
      button(364,68,294,44,'Hologram controls','tab:holograms');
      heading('Neural electric fields',s.hologramLabel);
      if(s.fields)button(680,68,472,44,'Membrane polarization','fields:membrane',{selected:s.fields.layer==='membrane'});
      if(s.fields){
        const f=s.fields;
        pair([['Stimulation','fields:stim',{selected:f.mode==='stim'}],['Recording','fields:record',{selected:f.mode==='record'}],
          ...['x','y','z'].flatMap(axis=>['-','+'].map(sign=>[axis.toUpperCase()+' '+sign+'10 µm','fields:'+axis+sign,{detail:'Anchor at '+f[axis]+' µm'}])),
          ['Potential','fields:voltage',{selected:f.layer==='voltage'}],['Field magnitude','fields:field',{selected:f.layer==='field'}],
          ['Hide slice','fields:off',{selected:f.layer==='off'}],['Back to projection','close']],186,76);
      }
    }else if(tab==='hologram-anatomy'){
      heading('Anatomy atlas','Illustrative 3D models · Select a surface on the projection to identify it. Grip to rotate or resize.');
      button(364,68,294,44,'Hologram controls','tab:holograms');
      if(s.anatomy)button(676,68,476,44,'Identify & isolate structures','tab:hologram-structures');
      for(const [i,e] of anatomyEntries.entries()){
        button(38+e.level*375,199+Math.floor(i/3)*127,364,105,e.name+' · '+levelNames[e.level],
          'hologram:'+e.id,{detail:e.title,selected:s.hologram===e.id});
      }
    }else if(tab==='hologram-structures'){
      heading(s.hologramLabel,'Select a structure to highlight it and read its description on the station display.');
      button(364,68,294,44,'Anatomy atlas','tab:hologram-anatomy');
      button(676,68,385,44,'Hologram controls','tab:holograms');
      if(s.anatomy){
        pair(s.anatomy.plate.structures.map(([label],i)=>[label,'structure:'+i,{selected:i===s.anatomy.active}]),194,86);
        button(38,610,548,76,'Show all structures','structure:all');
        button(604,610,548,76,'Isolate selection','structure:isolate',{disabled:s.anatomy.active<0});
      }
    }else if(tab==='hologram-objects'){
      const list=menuPageItems(s.objects,objectPage,8);objectPage=list.page;
      heading('Objects in room','Select a projection to change its position, scale or appearance.');
      button(364,68,294,44,'Add another model','tab:holograms');
      pair(list.items.map(item=>['#'+item.id+' · '+item.label,'object:'+item.id,{selected:item.id===s.selectedObject}]),184,89);
      button(38,638,252,63,'Previous','objects:prev',{disabled:!list.page});
      text((list.page+1)+' / '+list.pages,331,676,24);
      button(476,638,252,63,'Next','objects:next',{disabled:list.page+1>=list.pages});
    }else if(tab==='hologram-controls'){
      heading('Move, rotate & scale',s.hologramLabel||'Atrium projector');
      if(s.anatomy)button(364,68,476,44,'Identify & isolate structures','tab:hologram-structures');
      pair([['Smaller','adjust:smaller'],['Larger','adjust:larger'],['Turn left','adjust:left'],['Turn right','adjust:right'],
        ['Raise model','adjust:up'],['Lower model','adjust:down'],['Bring back to my hands','hologram:recall'],
        ['Return to projector','hologram:dock'],['Remove selected object','hologram:hide'],['Objects in room','tab:hologram-objects'],
        ...(s.deviceView===null?[]:[['Blue hologram','appearance:blue',{selected:s.deviceView}],['Original materials','appearance:original',{selected:!s.deviceView}]])],184,75);
    }else if(tab==='hologram-library'){
      const v=library.view();
      heading(v.title,v.group|| (v.listing?'All entries':'Choose a collection'));
      button(364,68,294,44,'Hologram controls','tab:holograms');
      if(!v.ready){
        if(v.error)button(38,206,548,72,'Retry catalog','library:retry');
        text(v.error?'Could not open the catalog.':'Opening catalog…',38,316,26);
      }else{
        pair(v.items.map(([label,key,options])=>[label,key,{...options,selected:key==='hologram:'+s.hologram}]),184,94);
        if(!v.total)text('No matching entries',38,234,25);
        if(v.listing)button(38,634,300,67,'Collections','library:groups');
        button(394,634,220,67,'Previous','library:prev',{disabled:v.page===0});
        text((v.page+1)+' / '+v.pages,646,676,26);
        button(797,634,300,67,'Next','library:next',{disabled:v.page+1>=v.pages});
      }
    }else if(tab==='posture'){
      heading('Posture & rolling chairs','Choose your virtual eye height while physically sitting or standing.');
      pair([['Standing height','posture:standing',{selected:s.posture==='standing',detail:'Stand at the workbench'}],
        ['Seated height','posture:seated',{selected:s.posture==='seated',detail:'Lower your view to chair height'}],
        ['Use headset height','posture:tracked',{selected:s.posture==='tracked',detail:'Follow the tracked floor and eye height'}],
        [s.riding?'Leave rolling chair':'Bring a chair and sit',s.riding?'posture:leave':'posture:chair',{disabled:s.construction}]],194,91);
      text('Point at a chair and pull the trigger to sit. Use the left stick to roll.',38,445,23);
      text('Grip a nearby tabletop or wall and push your hand away to glide.',38,487,23);
      text('Click the right stick to brake. Choose Leave rolling chair to get up.',38,529,23);
    }else if(tab==='avatar'){
      const a=s.avatar;
      heading('Avatar',a.message || 'Choose the body you see in the laboratory.');
      pair([['Male','avatar:male',{selected:a.choice==='male'}],['Female','avatar:female',{selected:a.choice==='female',disabled:!a.femaleAvailable,detail:a.femaleAvailable?'':'Model pending'}],
        ['No avatar','avatar:none',{selected:a.choice==='none'}],[a.preview?'Wear in first person':'View full body','avatar:inspect',{disabled:!a.loaded}],
        ['Fit to my eye height','avatar:fit',{disabled:!xr||!a.loaded}],['Posture & chair','tab:posture']],195,94);
    }else if(tab==='monitors'){
      const m=s.monitors, empty=!m.number;
      const status=empty?'Add a screen where you are looking.':'Monitor '+m.number+' · '+m.inches+'″ diagonal · '+(m.sharing?'Sharing':'No source');
      heading('Desktop monitors',status);
      pair([
        ['Add monitor here','monitor:add',{disabled:m.count>=monitorLimit}],
        ['Select next monitor','monitor:next',{disabled:m.count<2}],
        ['Move selected monitor here','monitor:move',{disabled:empty}],
        ['Remove selected monitor','monitor:remove',{disabled:empty}],
        ['Smaller by 1″','monitor:size-down',{disabled:empty||m.inches<=minDiagonal}],
        ['Larger by 1″','monitor:size-up',{disabled:empty||m.inches>=maxDiagonal}],
        ['Set to 32″','monitor:size-32',{disabled:empty}],['Set to 55″','monitor:size-55',{disabled:empty}],
        [m.pending?'Choosing a source…':m.sharing?'Change shared source':'Share a tab, window or screen','monitor:share',{disabled:empty||xr||!m.canCapture||m.pending}],
        ['Stop sharing','monitor:stop',{disabled:!m.sharing||m.pending}],
        ['Source audio '+(m.sound?'on':'off'),'monitor:sound',{disabled:!m.hasAudio}],
        ['Connection guide','tab:monitor-guide']
      ],190,64);
      Object.entries(browserApps).forEach(([id,app],i)=>button(38+i*377,685,360,58,app.label+' ↗','app:'+id));
      text('Open apps in your browser, without a PC.',38,673,19,'#d9c89e');
    }else if(tab==='monitor-guide'){
      heading('Connect your computer','Choose how you want to use your desktop.');
      monitorGuide.forEach((line,i)=>text(line,38,225+i*43,i===0||i===4?27:21,i===0||i===4?'#efe2c5':'#d0d5ca',i===0||i===4));
      button(38,610,548,60,'Back to monitors','tab:monitors');
    }else if(tab==='modes'){
      heading('Interaction modes','Choose what your controllers do in the room.');
      pair([['Operate instruments','mode:parts',{selected:!s.construction&&s.mode==='parts',detail:'Use handles, knobs and moving parts'}],['Move instruments','mode:station',{selected:!s.construction&&s.mode==='station',detail:'Physical weight and placement rules'}],['Inspect equipment','mode:inspect',{selected:!s.construction&&s.mode==='inspect',detail:'Read references and documentation'}],['Patch BNC cables','mode:patch',{selected:!s.construction&&s.mode==='patch',detail:'Aim the trigger at documented jacks and plugs'}],['Construction mode','mode:construction',{selected:s.construction,detail:'Layout draft; unrestricted placement'}],['Design Atlas','atlas',{disabled:s.construction}],['Internet workstation','desk',{disabled:s.construction}],['Phase I · Film & signals','pilot',{disabled:s.construction,detail:'Carry a coupon and patch a live waveform'}],['Phase II · Contact mask','lift',{disabled:s.construction,detail:'Design, align and lift off a patterned film'}],['Phase II · Maskless','etch',{disabled:s.construction,detail:'Write directly, etch and compare wafers'}],['Phase III · Package','package',{disabled:s.construction}],['Phase III · Bond & seal','bond',{disabled:s.construction}],['Phase III · Test bench','bench',{disabled:s.construction}],['Phase IV · Recording','record',{disabled:s.construction}],['Phase V · Microscopy','micro',{disabled:s.construction}],['Phase V · Imaging archive','archive',{disabled:s.construction}],['Phase VI · Durability','durability',{disabled:s.construction}],['Phase VI · Sensory','sensory',{disabled:s.construction}]],185,59);
    }else if(tab==='locations'){
      heading('Travel within the Palace','Select a destination. Blocked locations are not available.');
      for(const [i,[label,key]] of [['Room viewpoints','places'],['Working controls','controls'],['Instrument register','instruments'],['Running benches','running']].entries())
        button(38+i*224,185,216,49,label,'locations:'+key,{selected:locGroup===key});
      button(934,185,218,49,'Main hall','entrance');
      const items=(s.locations||[]).filter(v=>locGroup==='running'?v.running:locGroup==='instruments'?v.instrument:locGroup==='controls'?v.control:!v.instrument&&!v.control),p=menuPageItems(items,locPage,8);locPage=p.page;
      items.length?p.items.forEach((v,i)=>button(38+i%2*566,250+Math.floor(i/2)*83,548,72,v.label,'location:'+v.index,{disabled:!v.available,selected:v.current,detail:v.available?(v.running?'Running · Return to bench':v.instrument?'Open at its bench':'Teleport to viewpoint'):'Blocked by current layout'})):text(locGroup==='running'?'Open an instrument at its bench to start it.':'No locations in this group.',38,300);
      button(38,595,350,55,'Previous','locations:prev',{disabled:p.page===0});text('Page '+(p.page+1)+' / '+p.pages,476,630,24);button(802,595,350,55,'Next','locations:next',{disabled:p.page+1>=p.pages});
    }else if(tab==='build'){
      heading('Furniture & equipment',s.construction?'Edit the full-scale draft. Trigger to choose; grip to move.':'Open construction to edit the room without altering the shared simulation.');
      if(!s.construction)pair([['Enter construction','build:enter',{detail:'Start editing the actual room'}],['Start empty room','build:empty',{detail:'Clear movable items from a draft'}],['Open saved draft','build:saved',{detail:'Continue on this headset'}]],194,98);
      else{
        const model=getConstruction();const items=model?.items||[];
        text(fit(model?.title||'Construction tools',1100,24),38,204,24,'#dec89b',true);
        items.forEach((v,i)=>button(38+i%2*566,222+Math.floor(i/2)*58,548,51,v.text,'construct:'+v.key));
        
      }
    }else if(tab==='environment'){
      heading('Environment','Changes apply immediately in the actual room.');
      const groups=[['Time of day','time',[['Day','day'],['Dusk','dusk'],['Night','night']]],['Weather','weather',[['Clear','clear'],['Rain','rain'],['Storm','storm']]],['Interior lamps','lamps',[['Auto','auto'],['On','on'],['Off','off']]]];
      groups.forEach(([label,k,options],i)=>{const y=188+i*88;text(label,38,y+40,25);options.forEach(([t,v],j)=>button(320+j*280,y,270,65,t,'env:'+k+':'+v,{selected:env[k]===v}));});
      const h=Number.isFinite(env.hour)?env.hour:({day:14.5,dusk:17.8,night:22}[env.time]??12),mins=Math.round(h*60)%1440,clock=String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');
      text('Solar time '+clock,38,494,25);button(320,450,270,60,'− 30 minutes','hour:-.5');button(600,450,270,60,'+ 30 minutes','hour:.5');button(880,450,270,60,'Clock '+(env.clock?'on':'off'),'env:clock:'+(!env.clock),{selected:env.clock});
      pair([['Lightning: '+(env.lightning?'on':'off'),'env:lightning:'+(!env.lightning),{selected:env.lightning}],['Weather sound: '+(env.sound?'on':'off'),'env:sound:'+(!env.sound),{selected:env.sound}]],535,65);
      text('Ironwork finish',38,642,25);
      for(const [i,finish] of ['charcoal','white'].entries())button(320+i*280,614,270,54,finish==='white'?'White':'Charcoal','env:finish:'+finish,{selected:env.finish===finish});
      text('Room ambience',38,710,25);
      ['off','quiet','normal','full'].forEach((level,i)=>button(320+i*210,681,197,56,level[0].toUpperCase()+level.slice(1),'ambience:'+level,{selected:s.ambience===level}));
    }else if(tab==='graphics'){
      lastCountLabel='';
      heading('Graphics & performance','Equipment detail applies in Operate mode.');
      pair([
        ['Balanced performance','performance:balanced',{selected:s.performance==='balanced'||(xr&&s.performance==='cinematic'),detail:'Standard render resolution and headset foveation'}],
        ['Fast performance','performance:fast',{selected:s.performance==='fast',detail:'Lower desktop resolution and stronger headset foveation'}],
      ],194,105);
      if(!xr) button(38,560,1114,92,'Cinematic lighting','performance:cinematic',{
        selected:s.performance==='cinematic', disabled:!s.cinematicSupported,
        detail:s.cinematicSupported?'Desktop · 4K shadows, ambient occlusion and sun shafts':'Requires floating-point render targets and 4K textures'});
      text('Equipment detail',38,353,26);
      pair([
        ['Half-room detail','detail:nearby',{selected:!s.allDeviceDetail,detail:'Prioritize nearby benches within 15 metres'}],
        ['All 199 devices at simulation detail','detail:all',{selected:s.allDeviceDetail,detail:'Stream every placed device, nearest first'}]
      ],377,88);
    }else if(tab==='session'){
      heading('Save and session',s.account||'Shared-world status unavailable');
      pair([['Save construction draft','draft:save',{disabled:!s.construction,detail:'Save on this browser/headset'}],['Load construction draft','build:saved',{detail:'Open the saved local layout'}],['Queue shared save','world:save',{disabled:!s.owner,detail:'Owner only · five-minute checkpoint'}],['Reset original equipment','world:reset',{disabled:s.construction,danger:true,detail:'Restore original instrument positions'}],['Exit VR','session:exit',{disabled:!xr,detail:'Return to the browser'}],['Return to simulation','mode:parts',{detail:'Leave construction without publishing'}]],194,90);
      text('Construction publishing is not available yet.',38,560,22,'#d9c89e');
    }
    rect(28,761,1144,87,'#1c241f');text(fit(note||(tab==='build'?getConstruction()?.message:'')||'Aim and pinch thumb to index, or pull the trigger. Thumb to ring or left stick closes.',1115,22),40,795,22,'#d6c9aa');text(projection?'Select a model to project it in the atrium.':tab==='avatar'?'Your choice is saved in this browser.':tab==='monitors'?(s.monitors.saved?'Monitor positions save on this browser. Choose a source again each session.':'Placement is temporary because browser storage is unavailable.'):tab==='posture'?'Your posture preference is saved on this headset.':tab==='environment'?'Room ambience volume is personal to this headset.':'Draft changes are separate from the permanent laboratory.',40,828,18,'#aeb9aa');texture.needsUpdate=true;
    if(!xr){
      const searchFocused=desktop.querySelector('input')===document.activeElement;
      const caret=searchFocused?document.activeElement.selectionStart:null;
      const parent=projection?stage:host;
      if(parent && desktop.parentNode!==parent)parent.append(desktop);
      desktop.classList.toggle('palace-hologram-menu',projection);
      desktop.replaceChildren();
      const title=document.createElement('strong');
      title.textContent='Laboratory Control · '+tab;
      if(tab==='monitors'){
        const m=s.monitors;
        title.textContent=m.number?'Monitor '+m.number+' · '+m.inches+'″ diagonal · '+(m.sharing?'Sharing':'No source'):'Desktop monitors';
      }
      if(projection)title.textContent=tab==='hologram-objects'?'Objects in room':tab==='hologram-library'?library.view().title:tab==='hologram-controls'?'Move, rotate & scale':'Hologram controls';
      if(tab==='hologram-anatomy')title.textContent='Anatomy atlas';
      if(tab==='hologram-structures'||tab==='hologram-fields')title.textContent=s.hologramLabel;
      if(projection)title.setAttribute('class','palace-hologram-title');
      if(tab==='avatar')title.textContent='Avatar';
      if(tab==='monitor-guide')title.textContent='Connect your computer';
      desktop.append(title);
      if(tab==='hologram-library' && library.view().ready){
        const input=document.createElement('input');input.type='search';input.placeholder='Search name, ID or type';
        input.setAttribute('aria-label','Search hologram catalog');input.value=library.view().query;
        input.oninput=()=>{revision++;note='';library.search(input.value);paint();};
        desktop.append(input);
        if(searchFocused){input.focus({preventScroll:true});input.setSelectionRange(caret,caret);}
      }
      for(const target of targets){
        const button=document.createElement('button');
        button.type='button';
        button.textContent=target.key.startsWith('ambience:')?'Room ambience '+target.label.toLowerCase():target.label;
        button.disabled=target.disabled;
        if(target.detail){
          button.title=target.detail;
          if(tab==='hologram-library'||tab==='hologram-anatomy'){
            const detail=document.createElement('small');detail.textContent=target.detail;button.append(detail);
          }
        }
        button.setAttribute('aria-pressed',String(target.selected||false));
        button.onclick=()=>choose(target.key);desktop.append(button);
      }
      if(tab==='graphics'){
        const count=document.createElement('p');count.dataset.detailCount='';
        count.style.flexBasis='100%';desktop.append(count);
      }
      if(tab==='monitor-guide'){
        const guide=document.createElement('div');guide.style.flexBasis='100%';
        for(const line of monitorGuide){const row=document.createElement('p');row.textContent=line;guide.append(row);}
        const links=[['Open Google','https://www.google.com/'],['Open YouTube','https://www.youtube.com/'],
          ['Meta Quest Link setup','https://www.meta.com/help/quest/509273027107091/'],['Windows desktop pairing','https://www.meta.com/help/quest/1370025034331518/']];
        for(const [label,url] of links){
          const link=document.createElement('a');link.href=url;link.textContent=label;link.target='_blank';
          link.rel='noopener noreferrer';link.style.marginRight='1rem';guide.append(link);
        }
        desktop.append(guide);
      }
      const message=document.createElement('p');message.textContent=(tab==='avatar'&&s.avatar.message)||note;message.setAttribute('role','status');
      if(tab==='holograms'&&!note)message.textContent='Each selection adds a separate projection. Pick one in the room or in Objects in room. Drag to rotate, Shift-drag or right-drag to pan, and scroll to zoom. On touchscreens, use two fingers to pan or pinch to zoom.';
      if(tab==='hologram-library'&&!note){
        const v=library.view();message.textContent=!v.ready?(v.error?'Could not open the catalog.':'Opening catalog…'):
          (v.group?v.group+' · ':'')+(v.total?'Page '+(v.page+1)+' of '+v.pages:'No matching entries');
      }
      if(tab==='hologram-controls'&&!note)message.textContent=s.hologramLabel;
      if(tab==='hologram-anatomy'&&!note)message.textContent='Each selection adds a separate illustrative model. Click or tap a surface to identify it. Drag to rotate and scroll to zoom.';
      if(tab==='hologram-structures'&&!note)message.textContent=s.anatomy?.plate.structures[s.anatomy.active]?.[1]||'Select a structure to highlight it on the model.';
      if(tab==='monitors'&&!note)message.textContent=s.monitors.saved?'Placement saves on this browser. Choose a source again each session.':'Browser storage is unavailable. Placement lasts for this visit.';
      message.style.flexBasis='100%';desktop.append(message);
    }
  }
  function close(){if(!open)return;revision++;open=false;panel.visible=false;dot.visible=false;desktop.hidden=true;desktop.style.display='none';confirmation=null;hovered=null;onClose?.();}
  function choose(key){
    revision++;
    if(key==='objects:prev'||key==='objects:next'){objectPage+=key==='objects:next'?1:-1;paint();return;}
    if(key==='tab:hologram-objects')objectPage=0;
    if(key.startsWith('browse:')){tab='hologram-library';library.open(key.slice(7));note='';paint();return;}
    if(key.startsWith('library:')){library.navigate(key.slice(8));note='';paint();return;}
    if(key==='close'){close();return;}
    if(key.startsWith('tab:')){tab=key.slice(4);confirmation=null;note='';paint();return;}
    if(key==='cancel'){confirmation=null;paint();return;}
    if(key==='confirm'){const action=confirmation?.key;confirmation=null;if(action)execute(action);return;}
    if(key==='locations:places'||key==='locations:controls'||key==='locations:instruments'||key==='locations:running'){locGroup=key.split(':')[1];locPage=0;paint();return;}
    if(key==='locations:prev'||key==='locations:next'){locPage+=key.endsWith('next')?1:-1;paint();return;}
    if(key==='world:reset'){confirmation={key,title:'Reset original equipment?',detail:'Original instrument positions will be restored.'};paint();return;}
    execute(key);
  }
  function execute(key){const current=revision;try{const result=dispatch(key);if(result?.tab)tab=result.tab;if(result?.close){close();return;}note=result?.note||'';paint();if(result?.promise)result.promise.then(v=>{if(!disposed&&open&&current===revision){note=typeof v==='string'?v:'';paint();}}).catch(e=>{if(!disposed&&open&&current===revision){note=e.message||'Action failed.';paint();}});}catch(e){note=e.message||'Action failed.';paint();}}
  function show({camera,position,quaternion,isXR=false,page='home'}={}){
    if(disposed)return;open=true;xr=isXR;tab=page;note='';confirmation=null;hovered=null;
    desktop.hidden=xr;desktop.style.display=xr?'none':'flex';panel.visible=xr;
    if(xr){if(position&&quaternion){pos.copy(position);q.copy(quaternion);dir.set(0,0,-1).applyQuaternion(q);}else if(camera){camera.updateWorldMatrix(true,false);camera.getWorldPosition(pos);camera.getWorldDirection(dir);}dir.y=0;if(dir.lengthSq()<.001)dir.set(0,0,-1);dir.normalize();panel.position.copy(pos).addScaledVector(dir,1.48);panel.position.y-=.05;panel.lookAt(pos);panel.updateMatrixWorld(true);}
    paint();
  }
  function hit(controller){if(!controller.visible)return null;controller.getWorldPosition(ray.ray.origin);controller.getWorldQuaternion(q);ray.ray.direction.set(0,0,-1).applyQuaternion(q);const h=ray.intersectObject(panel,false)[0];if(!h?.uv)return null;const x=h.uv.x*W,y=(1-h.uv.y)*H;return {h,target:targets.find(t=>x>=t.x&&x<=t.x+t.w&&y>=t.y&&y<=t.y+t.h)};}
  function select(controller){if(!open)return false;const h=hit(controller);if(h?.target&&!h.target.disabled)choose(h.target.key);return true;}
  function frame(controllers){if(!open||!xr)return;let next=null;dot.visible=false;for(const item of controllers){item.aiming=false;item.line.visible=item.controller.visible;item.line.material.color.setHex(0xe5c68d);const h=hit(item.controller);item.line.scale.z=h?.h.distance||1.5;if(h){next=h.target?.key||null;dot.position.copy(panel.worldToLocal(h.h.point.clone()));dot.position.z=.004;dot.visible=true;}}if(next!==hovered){hovered=next;paint();}}
  return {getEntry:library.get,get revision(){return revision;},get isOpen(){return open;},get page(){return tab;},show,close,select,frame,detailCount,refresh:paint,dispose(){disposed=true;library.dispose();close();panel.removeFromParent();panel.geometry.dispose();panel.material.dispose();dot.geometry.dispose();dot.material.dispose();texture.dispose();desktop.remove();}};
}
