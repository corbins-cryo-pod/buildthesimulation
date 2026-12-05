import test from 'node:test';
import assert from 'node:assert/strict';
import {MENU_TABS,menuPageItems} from '../src/lib/crystal-palace/palace-command-menu.js';
test('unified menu exposes the seven major laboratory functions',()=>{
  assert.deepEqual(MENU_TABS,['home','modes','locations','build','environment','graphics','session']);
});
test('location paging is bounded and preserves every destination',()=>{
  const rows=Array.from({length:19},(_,i)=>i);
  assert.deepEqual(menuPageItems(rows,0).items,rows.slice(0,8));
  assert.deepEqual(menuPageItems(rows,1).items,rows.slice(8,16));
  assert.deepEqual(menuPageItems(rows,99),{page:2,pages:3,items:[16,17,18]});
  assert.deepEqual(menuPageItems([],4),{page:0,pages:1,items:[]});
  assert.equal(menuPageItems(rows,-4).page,0);
});
