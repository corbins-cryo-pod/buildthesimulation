import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registryEvidenceData } from '../src/lib/registry-evidence-data.mjs';
import { plotValue, metricClaim } from '../src/lib/device-evidence.mjs';
import { getPlateRecord, dedicatedPoster } from '../src/lib/registry-plate/records.js';
import { loadPlateGeometry } from '../src/lib/registry-plate/geometry.js';
import { aniMap } from '../src/lib/registry-plate/atlas-2026.js';

const sheets = Object.entries(registryEvidenceData).filter(([slug]) => {
  const n = parseInt(slug,10);
  return n>=221 && n<=279;
});
const metric = (n,key) => plotValue(metricClaim(sheets.find(([slug])=>parseInt(slug,10)===n)[1],key),key);
test('the 2026 additions distinguish physical sites, independent outputs and animal evidence', () => {
  assert.equal(sheets.length,59);
  for (const [slug,record] of sheets) {
    const text = fs.readFileSync('src/content/designs/'+slug+'.md','utf8');
    for (const label of ['Developer','Target tissue','Development stage','Evidence date','Physical contacts or emitters','Channels and independent outputs','Contact pitch','Dimensions','Materials','Power','Data link']) {
      assert.ok(text.includes('| '+label+' | '), slug+' missing '+label);
    }
    for (const claim of record.claims) for (const source of claim.sources) {
      assert.ok(text.includes(source.url), slug+' missing '+source.url);
    }
  }
  assert.equal(metric(221,'recordingChannels'),5376);
  assert.equal(metric(221,'stimulationDrivers'),32);
  assert.equal(metric(252,'independentStimulationChannels'),null);
  assert.equal(metric(279,'physicalSites'),19);
  assert.equal(metric(279,'independentStimulationChannels'),12);
  assert.equal(metric(279,'stimulationDrivers'),24);
  assert.equal(metric(225,'physicalSites'),64);
  assert.equal(metric(225,'recordingChannels'),32);
  assert.equal(metric(271,'recordingChannels'),null);
  assert.equal(metric(274,'physicalSites'),null);
  assert.equal(metric(276,'physicalSites'),15);
  assert.equal(metric(276,'stimulationContacts'),12);
  assert.equal(metric(277,'stimulationContacts'),null);
  const wrs=registryEvidenceData['181-stairmed-wrs02-256-channel-wireless-bci'];
  assert.equal(plotValue(metricClaim(wrs,'recordingChannels'),'recordingChannels'),null);
});

test('2026 reference meshes match the catalog configuration and have local posters',async()=>{
  for(const n of [221,264,271,276]){
    const id='BTSD-ATLAS-0'+n;
    assert.ok(fs.existsSync('public'+dedicatedPoster(id)));
    const geo=await loadPlateGeometry(getPlateRecord(id));
    try {
      const parts=Object.fromEntries(geo.parts.map(part=>[part.id,part]));
      const contacts=parts.contacts;
      assert.equal(contacts.count,metric(n,n===276?'stimulationContacts':'physicalSites'));
      const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001, n+' / '+a+' vs '+b);
      if(n===221||n===271){
        const pitch=metric(n,'sitePitchUm')/1000;
        const diameter=metric(n,'contactDiameterUm')/1000;
        close(contacts.bounds.max.x-contacts.bounds.min.x,(n===221?83:19)*pitch+diameter);
        close(contacts.bounds.max.y-contacts.bounds.min.y,(n===221?63:15)*pitch+diameter);
      }
      if(n===264){
        close(contacts.bounds.max.x-contacts.bounds.min.x,36.015);
        close(contacts.bounds.max.z-contacts.bounds.min.z,1.070);
      }
      if(n===276){
        assert.equal(parts.shanks.count,15);
        assert.equal(parts.unwired.count,3);
        assert.equal(new Set(aniMap.flat()).size,15);
        close(parts.shanks.bounds.max.z,.84);
      }
    } finally { geo.dispose(); }
  }
});
