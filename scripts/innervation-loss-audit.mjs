// Node 22+, from repo root. Only change hazard coefficients in a disposable module copy.
import {mkdtempSync, writeFileSync, readFileSync, copyFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const dir = mkdtempSync(join(tmpdir(),'innervation-'))
const src = 'src/lib/innervation/'
const nerve = JSON.parse(readFileSync('public/innervation/nerve.json'))
const rows = []
try {
  writeFileSync(join(dir,'package.json'),'{"type":"module"}')
  for(const file of ['array-cell.js','array-run.js','array-geometry.js','array-host.js','array-signal.js','array-taper.js','primary.json','taper-map.json']) {
    copyFileSync(src+file,join(dir,file))
  }
  const code = readFileSync(src+'array-support.js','utf8')
  const line = 'c.hazard+=.0445323404737764*acute*c.injury*(1.5-R)+.014822805994105792*c.primed'
  assert.ok(code.includes(line),'Recheck hazard equation')
  let early=1, damage=1
  globalThis.hazardWeights = ()=>[early,damage]
  writeFileSync(join(dir,'array-support.js'),code.replace(line,
    'const [a,b]=globalThis.hazardWeights();c.hazard+=a*.0445323404737764*acute*c.injury*(1.5-R)+b*.014822805994105792*c.primed'))
  const {simulate} = await import(pathToFileURL(join(dir,'array-run.js')))
  for(const seed of [621907,621908,621909,621910,621911,728010,728011,728012,728013,728014]) {
    for(const key of ['D30','shelf']){
      for(const weights of seed<700000?[[1,1],[.75,1],[1,.75]]:[[1,1]]){
        ;[early,damage] = weights
        const r = simulate(nerve,key,{seed,compact:true,centered:true,span:500})
        const {openings,admitted,eligible,attempts} = r.host
        const fits = attempts.flat().filter(a=>a.fit && a.arrived<=90)
        rows.push({seed,key,early,damage,seeded:r.n,alive21:r.series[21].alive,...r.series[90],
          ...(key==='shelf'?{inlet_profiles:openings,admitted_parents:admitted.length,
            eligible_motor:eligible,parents_with_fit:new Set(fits.map(a=>a.j)).size,
            sites_with_fit:attempts.filter(l=>l.some(a=>a.fit && a.arrived<=90)).length}:
            {inlet_profiles:'',admitted_parents:'',eligible_motor:'',parents_with_fit:'',sites_with_fit:''})})
      }
    }
    console.log(seed)
  }
  writeFileSync('public/innervation/loss-audit.csv',
    [Object.keys(rows[0]).join(','),...rows.map(r=>Object.values(r).join(','))].join('\n')+'\n')
} finally {
  delete globalThis.hazardWeights
  rmSync(dir,{recursive:true,force:true})
}
