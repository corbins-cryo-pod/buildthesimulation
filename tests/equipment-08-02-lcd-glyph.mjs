import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/three.module.js';
import {lcdDisplay,buttonLegend} from '../public/equipment-prototypes/08-02/current/lcd.mjs';
import {createSession,advanceSession} from '../public/equipment-prototypes/08-02/current/session.mjs';
const PLUS=['00000','00100','00100','11111','00100','00100','00000'];
const SLASH=['00001','00001','00010','00100','01000','10000','10000'];
const QUESTION=['01110','10001','00001','00010','00100','00000','00100'];
test('actual physical 20×4 LCD texture renders B2/2, SAVE/LOAD slot +/− and modes slash without question substitutions',()=>{
 const root=new T.Group(),lcd=lcdDisplay(T,root);
 assert.deepEqual(lcd.glyphAt(0,0),Array(7).fill('00000'));
 assert.equal(lcd.glyphAt(-1,0),null);assert.equal(lcd.glyphAt(0,20),null);
 let s=createSession(),now=0;
 const go=(type,p={})=>{const r=advanceSession(s,{type,now:now+=1000,...p});assert.equal(r.ok,true,r.notice);s=r.session;};
 const key=(key)=>go('programKey',{key});
 const paint=info=>lcd.paint(s.device,info);
 const cell=(r,char,bitmap)=>{const row=lcd.rows()[r],c=row.indexOf(char);assert.ok(c>=0,row);assert.deepEqual(lcd.glyphAt(r,c),bitmap,row);assert.notDeepEqual(lcd.glyphAt(r,c),QUESTION);};
 go('power');key('plus');key('down');key('down');key('down');paint();
 assert.match(lcd.rows()[0],/^B2\/2 SRCH/);cell(0,'/',SLASH);
 key('save');paint({slot:1,slotRevision:null});
 assert.match(lcd.rows()[2],/EMPTY SLOT \+\/-/);cell(2,'+',PLUS);cell(2,'/',SLASH);cell(3,'/',SLASH);
 key('escape');key('load');paint({slot:1,slotRevision:2});
 assert.match(lcd.rows()[2],/OCCUPIED R2 \+\/-/);cell(2,'+',PLUS);cell(2,'/',SLASH);cell(3,'/',SLASH);
 key('escape');key('down');key('down');key('down');paint();
 assert.match(lcd.rows()[3],/SHORT\/LONG RAW/);cell(3,'/',SLASH);
 // Geometry and data texture orientation remain the exact original display.
 assert.equal(lcd.mesh.geometry.parameters.width,.085);assert.equal(lcd.mesh.geometry.parameters.height,.027);
 lcd.dispose();assert.equal(root.children.length,0);
});
test('shared dot-legend renderer uses distinct new plus and slash textures, not a fallback question mark',()=>{
 const a=buttonLegend(T,['+']),b=buttonLegend(T,['/']),q=buttonLegend(T,['?']);
 assert.notDeepEqual(a.image.data,q.image.data);assert.notDeepEqual(b.image.data,q.image.data);assert.notDeepEqual(a.image.data,b.image.data);
 for(const t of [a,b,q])t.dispose();
});
