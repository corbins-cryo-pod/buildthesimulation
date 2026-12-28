/** Correct only the two actionable OEM mirror references in the displayed
 * edition of the one manifest-pinned packed revised exhibit. Its authored
 * packed source, models, images and executable assets are never rewritten. */
import {createHash} from 'node:crypto';

export const REVISED_08_02=Object.freeze({
  path:'equipment-revised/08-02/index.html',
  sourceSha256:'3c29ec28c14e28f5a8ec21e4d6b3ddcec8617fa3daf7fc8404696f2d69d03fe2',
  sourceBytes:8167,
  manufacturerPortal:'https://www.kns.com/software/',
  institutionGallery:'https://www.nanophys.kth.se/nanolab/bonder/bonder.html',
});
const mirror='https://apachepersonal.miun.se/~gorthu/K%26S%204524/94500-000D-000-01.pdf#page=';
const marker='<details><summary>Source photographs, mechanical evidence, and verification</summary>';
const originalReferences='<p><a href="'+mirror+'43">K&amp;S manual P/N 94500-000D-000-01 Rev 03/02</a> · <a href="'+mirror+'95">K&amp;S Fig. 5-12 ribbon spool</a> · <a href="'+REVISED_08_02.institutionGallery+'">KTH 4523D facility page</a>. The renderings below are original simulation views, not source photographs.</p>';
const correctedReferences='<p>K&amp;S manual P/N 94500-000D-000-01 Rev 03/02 · K&amp;S Fig. 5-12 ribbon spool (bibliographic references). Licensed manual reading copy unavailable. <a href="'+REVISED_08_02.manufacturerPortal+'" target="_blank" rel="noopener noreferrer">Manufacturer technical publications portal</a> (specific manual availability unverified). <a href="'+REVISED_08_02.institutionGallery+'" target="_blank" rel="noopener noreferrer">KTH 4523D facility page (original gallery)</a>. Gallery citation only; facility photographs are not hosted here. The renderings below are original simulation views, not source photographs.</p>';
const note='<p class="muted" data-bts-revised-source-sha256="'+REVISED_08_02.sourceSha256+'"><strong>Reference-link corrected web edition.</strong> The original packed exhibit remains unchanged (source SHA-256: '+REVISED_08_02.sourceSha256+'). This displayed edition is not the byte-for-byte packed source; see the <a href="/technical-publication.json">published file digest</a>.</p>\n';
const count=(s,t)=>s.split(t).length-1;
const reject=reason=>{throw new Error('08-02 revised publication refused: '+reason);};
const digest=b=>createHash('sha256').update(b).digest('hex');
export function correctRevised08ReferenceLinks(html,job){
  if(job?.path!==REVISED_08_02.path)return html;
  if(job.kind!=='equipment'||job.sha!==REVISED_08_02.sourceSha256||typeof html!=='string')
    reject('unexpected publication identity');
  const bytes=Buffer.from(html,'utf8');
  if(bytes.length!==REVISED_08_02.sourceBytes||digest(bytes)!==REVISED_08_02.sourceSha256)
    reject('packed source drift');
  const executable='</main><script type="module" src="viewer.bundle.js"></script></html>';
  if(count(html,marker)!==1||count(html,originalReferences)!==1||count(html,executable)!==1||
    count(html,mirror)!==2||count(html,REVISED_08_02.institutionGallery)!==1||count(html,REVISED_08_02.manufacturerPortal)!==0)
    reject('unexpected authored reference or executable boundary');
  const at=html.indexOf(executable),details=html.indexOf(marker),references=html.indexOf(originalReferences);
  if(details<0||references<=details||references>=at)reject('references outside authored details');
  const untouched=html.slice(at);
  const markup=html.slice(0,at).replace(marker,note+marker).replace(originalReferences,correctedReferences);
  const result=markup+untouched;
  if(/apachepersonal\.miun\.se|device\.report|nanophys\.kth\.se\/nanolab\/bonder\/nikon-pics\//i.test(result)||
    count(result,REVISED_08_02.manufacturerPortal)!==1||count(result,REVISED_08_02.institutionGallery)!==1||!result.endsWith(untouched))
    reject('unexpected corrected reference or executable bytes');
  return result;
}
