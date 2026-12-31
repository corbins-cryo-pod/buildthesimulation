// Labels identify exact original model nodes, not new physical part geometry.
const part=(id,label,nodes,view,note)=>Object.freeze({id,label,nodes:Object.freeze(nodes),view,note});
export const parts=Object.freeze([
 part('shell','Orange main enclosure',['Orange_main_shell'],'whole','OEM photograph supports the broad legacy orange housing; authored edges are approximate.'),
 part('fascia','Sloping yellow operator fascia',['Yellow_sloping_operator_fascia'],'front','Manufacturer cover shows the sloping front panel. Its exact surface geometry is an authored estimate.'),
 part('screen','Inactive touchscreen and bezel',['Inactive_dark_touchscreen','Inactive_screen_bezel'],'front','A documented front touchscreen; the preserved display is blank, inert and not a working interface.'),
 part('top','Closed upper panel',['Raised_closed_lid_top','Orange_top_perimeter'],'top','The retained upper panel is closed; real accessory mounting and internal structure are not represented.'),
 ...Array.from({length:8},(_,i)=>part('cover-'+(i+1),'Closed stylized cover '+(i+1),['Fixed_dry_external_cover_'+(i<4?1:2)+'_'+(i%4+1)],'top','This opaque fixed source cover marks an authored location. It is not a measured heater, tube, or operational part.')),
 part('feet','Dark support feet',['Dark_foot_-107_-177','Dark_foot_-107_178','Dark_foot_107_-177','Dark_foot_107_178'],'side','Dark feet are visible in OEM photography; the authored shapes are approximate.'),
 part('rear','Rear blank plate and ribs',['Rear_blank_outer_plate',...Array.from({length:8},(_,i)=>'Rear_closed_shadow_rib_'+(i+1))],'side','Inferred closed rear surface. No ports or internals are asserted.'),
 part('plaque','Separate shape-comparison plaque',['Plaque_paper_frame','Plaque_Change_Shape','Plaque_Overlay_Disk'],'chart','Existing invented comparison plaque. Its two controls select only a static drawing; it is unrelated to the instrument.')
]);
export const partById=id=>typeof id==='string'?parts.find(p=>p.id===id)??null:null;
