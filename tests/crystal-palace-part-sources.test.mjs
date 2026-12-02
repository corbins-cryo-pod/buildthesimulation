import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import joints from '../src/lib/crystal-palace/equipment-parts.json' with {type:'json'};

// Calibration v2, Crystal-Palace-Jungle-Refined. Source node triangle centres
// were matched to the joined Blender geometry within 0.2 mm before simplification.
// The MA6 holder matched 1,584 of 1,596 source triangles. Its drawer front and
// tray have beveled native equivalents with matching bounds within 1 µm. The
// master contains the chuck assembly without the source model’s loose wafer.
// The remaining modeled components
// matched every source face. Stroke and angle reproduce these web simulators'
// authored demonstration poses. They are not additional manufacturer measurements.
const sources = [
  ['02-01','ma6-gen4.glb','02-01/client.mjs',{mask_holder:.12,transport:.16}],
  ['02-02','mjb3.glb','02-02/client.mjs',{mask_holder:.12,contact_lever:Math.PI,separation_lever:.45,transport:.12}],
  ['02-03','mla150.gltf','02-03/client.mjs',{loading_window:.72}],
  ['02-04','dwl2000.glb','02-04/client.mjs',{Viewport_lift:.63}],
  ['02-08','cee-200cbx.glb','02-08/client.mjs',{spin_lid:1.31,bake_lid:1.31}],
  ['02-09','yes310ta.glb','02-09/client.mjs',{door_hinge:100*Math.PI/180}],
  ['02-10','delta12aq.glb','02-10-viewer.js',{loading_door:.44}],
  ['05-01','dektakxt.glb','05-01/client.mjs',{hood_hinge:64*Math.PI/180,stylus_tower:.044}],
  ['05-06','resmap-178.glb','05-06/client.mjs',{shield_hinge:1.7}],
  ['05-10','labram-hr-evolution.glb','05-10/client.mjs',{door_hinge:62*Math.PI/180}],
  ['05-11','nicolet-is50.glb','05-11/browser.mjs',{sample_lid_hinge:1.32}],
  ['09-02','b1500a.glb','09-02/client.mjs',{probe_travel:.014}],
];

// A handle moves with its source assembly even when it is a separate named mesh.
const handlesByJoint = {
  '02-01': {transport:['drawer_handle','handle_mount_-65','handle_mount_65']},
  '02-02': {transport:['transport_handle'],contact_lever:['contact_lever_grip'],separation_lever:['sep_grip']},
  '02-04': {Viewport_lift:['Window_lower_handle']},
  '02-08': {spin_lid:['cover_handle'],bake_lid:['bake_handle','handle_post_-58','handle_post_58']},
  '02-09': {door_hinge:['latch_block','latch_handle']},
  '02-10': {loading_door:['door_grip']},
  '05-01': {hood_hinge:['hood_handle']},
  '05-10': {door_hinge:['door_grip']},
  '05-11': {sample_lid_hinge:['lid_handle']},
};

function descendantNames(nodes, node) {
  return (node.children ?? []).flatMap(i => [nodes[i].name,...descendantNames(nodes,nodes[i])]);
}

test('each calibrated palace joint corresponds to geometry in its station model and a simulator stroke', () => {
  assert.deepEqual(Object.keys(joints).sort(),sources.map(([id])=>id).sort());
  for (const [id,file,controller,strokes] of sources) {
    const raw=readFileSync(new URL(`../public/equipment/${id}/${file}`,import.meta.url));
    const model=JSON.parse(file.endsWith('.gltf')?raw.toString():raw.toString('utf8',20,20+raw.readUInt32LE(12)));
    assert.ok(readFileSync(new URL(`../src/lib/equipment/${controller}`,import.meta.url)).length);
    assert.deepEqual(Object.keys(joints[id]).sort(),Object.keys(strokes).sort());
    for (const [key,stroke] of Object.entries(strokes)) {
      const node=model.nodes.find(node=>node.name===key);
      assert.ok(node && (Number.isInteger(node.mesh)||node.children?.length),id+' '+key);
      for (const handle of handlesByJoint[id]?.[key] ?? []) {
        assert.ok(descendantNames(model.nodes,node).includes(handle),id+' '+handle+' belongs to '+key);
      }
      const joint=joints[id][key];
      assert.ok(joint.type==='hinge'||joint.type==='slide');
      assert.ok(joint.pivot.every(Number.isFinite));
      assert.ok(Math.abs(Math.hypot(...joint.axis)-1)<1e-6);
      assert.equal(joint.min,0);
      assert.ok(Math.abs(joint.max-stroke)<1e-6,id+' '+key);
    }
  }
});
