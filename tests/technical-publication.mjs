import test from 'node:test';
import assert from 'node:assert/strict';
import {restyleCSS,restyleHTML,warmColor} from '../scripts/technical-publication.mjs';

test('publication recolors site chrome, not experimental colors, selectors or data URIs',()=>{
 const css=`
 .hero { color:#244a41; background:linear-gradient(#244a41,#c5d9ce); }
 .status.ready, .laser-beam, .plot { color:#244a41; }
 svg rect { fill:#244a41; color:#244a41; }
 :root { --pass:#2c8e50; --surface:#244a41; }
 #abcdef { background:url(data:image/svg+xml,#244a41) #244a41; }
 @media (prefers-color-scheme: dark) { :root { --ink:#b1cec4; } .a:is(a,b), .b[data-c=","] { background:#244a41; } }
 `;
 const actual=restyleCSS(css);
 assert.notEqual(warmColor('#244a41'),'#244a41');
 assert.match(actual,/color:#44423e/);
 assert.match(actual,/\.status\.ready, \.laser-beam, \.plot \{ color:#244a41/);
 assert.match(actual,/svg rect \{ fill:#244a41; color:#244a41/);
 assert.match(actual,/--pass:#2c8e50;/);
 assert.match(actual,/#abcdef \{ background:url\(data:image\/svg\+xml,#244a41\)/);
 assert.match(actual,/:root\[data-theme=dark\]/);
 assert.match(actual,/html\[data-theme=dark\] \.a:is\(a,b\),html\[data-theme=dark\] \.b\[data-c=","\]/);
});
test('packaged technical UI preserves scripts, SVG and skip-first ordering',()=>{
 const model='<script type="application/json" id="fixture">{"color":"#155657"}</script><svg><path fill="#155657"/></svg>';
 const html='<!DOCTYPE html><html lang=en><head><title>Fixture</title><style>.a{color:#244a41}</style></head><body><a href="#a" class="skip">Skip</a><main id="a">'+model+'</main></body>';
 const actual=restyleHTML(html,'equipment','(()=>{})();');
 assert.match(actual,/<html data-bts-technical="equipment" lang=en>/);
 assert.ok(actual.indexOf('class="skip"')<actual.indexOf('id="bts-technical-mast"'));
 assert.ok(actual.includes(model));
 assert.match(actual,/<link rel="stylesheet" href="\/styles\/technical-publication\.css"><script>/);
 assert.match(actual,/href="\/simulations\/equipment\/"[^>]*>Equipment register/);
});
test('HTML without explicit head and body tags retains its existing content',()=>{
 const actual=restyleHTML('<!doctype html><html lang="en"><title>A machine</title><style>body{color:#244a41}</style><main>Hello</main>','equipment','');
 assert.match(actual,/<title>A machine<\/title>.*<script><\/script><div id="bts-technical-mast".*<main>Hello<\/main>/);
});
