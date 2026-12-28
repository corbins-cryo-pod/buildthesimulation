/**
 * Reference-link correction for the displayed web edition of one exact
 * frozen prototype. This is not a general HTML sanitizer, a media license,
 * or a change to the archived source. The publisher verifies the manifest
 * and this module verifies the same original bytes before touching markup.
 */
import {createHash} from 'node:crypto';

export const ARCHIVE_08_02 = Object.freeze({
  path:'equipment-prototypes/08-02/index.html',
  sourceSha256:'0e4ad197ce8a6947157f2dee0d537376cdf7ceedd8522eafaa3ff1a966224316',
  sourceGitBlob:'a2273421493e34ba4908aa6e127fc2ae82efc091',
  manufacturerPortal:'https://www.kns.com/software/',
  institutionGallery:'https://www.nanophys.kth.se/nanolab/bonder/bonder.html',
});

const oldManual='https://apachepersonal.miun.se/~gorthu/K%26S%204524/94500-000D-000-01.pdf#page=';
const oldPhoto='https://www.nanophys.kth.se/nanolab/bonder/nikon-pics/DSCN';
const manualCounts=Object.freeze({'26':1,'43':1,'52':1,'76':1,'95':1,'96':2,'97':1,'143':1,'175':1});
const photoCounts=Object.freeze({'0775':2,'0777':2,'0778':1,'0780':1,'0782':1,'0783':2,'0784':1,'0785':1});
const shortPhotoLabels=Object.freeze({
  'KTH front-left photograph':'0775',
  'KTH front-right photograph':'0777',
  'KTH panel and Multi Mouse':'0783',
});
const scriptBoundary='</main><script>/*!';
const evidenceOpen='<div id="evidence">';
const evidenceClose='</div></details></section>';
const sha256=value=>createHash('sha256').update(value).digest('hex');
const sha1=value=>createHash('sha1').update(value).digest('hex');
const count=(text,token)=>text.split(token).length-1;
const reject=reason=>{throw new Error('08-02 archive publication refused: '+reason);};
function exactOnce(text,before,after){
  if(count(text,before)!==1)reject('expected one exact authored markup span');
  return text.replace(before,after);
}
function sameCounts(seen,expected){
  return Object.keys(seen).length===Object.keys(expected).length&&
    Object.keys(expected).every(key=>seen[key]===expected[key]);
}

/** Return every other job unchanged. The only admitted correction is the
 * original manifest-pinned 08-02 source; new content needs a new review.
 */
export function correctArchive08ReferenceLinks(html,job){
  if(job?.path!==ARCHIVE_08_02.path)return html;
  if(job.kind!=='equipment'||job.sha!==ARCHIVE_08_02.sourceSha256||typeof html!=='string')
    reject('unexpected publication identity');
  const bytes=Buffer.from(html,'utf8');
  if(sha256(bytes)!==ARCHIVE_08_02.sourceSha256||
    sha1(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]))!==ARCHIVE_08_02.sourceGitBlob)
    reject('frozen source drift');
  if(count(html,scriptBoundary)!==1)reject('ambiguous original script boundary');
  const scriptStart=html.indexOf(scriptBoundary);
  let markup=html.slice(0,scriptStart);
  const untouchedScript=html.slice(scriptStart);
  if(count(markup,evidenceOpen)!==1||count(markup,evidenceClose)!==1)
    reject('ambiguous original reference block');
  const start=markup.indexOf(evidenceOpen);
  const end=markup.indexOf(evidenceClose)+evidenceClose.length;
  if(start<0||end<=start)reject('invalid original reference block');
  let evidence=markup.slice(start,end);
  const seenManual=Object.create(null),seenPhotos=Object.create(null);
  // These exact links in the verified reference block contain either plain
  // labels or one strong label. Keep their content, not the old navigation.
  evidence=evidence.replace(/<a href="([^"]+)">([\s\S]*?)<\/a>/g,(all,url,label)=>{
    if(!url.startsWith(oldManual)&&!url.startsWith(oldPhoto))return all;
    if(!/^(?:[^<>]+|<strong>[^<>]+<\/strong>)$/.test(label))
      reject('unexpected reference-label structure');
    if(url.startsWith(oldManual)){
      const page=url.slice(oldManual.length);
      if(!Object.hasOwn(manualCounts,page))reject('unreviewed OEM reference');
      seenManual[page]=(seenManual[page]??0)+1;
      return label;
    }
    const match=/^(\d{4})-web\.JPG$/.exec(url.slice(oldPhoto.length));
    const id=match?.[1];
    if(!id||!Object.hasOwn(photoCounts,id))reject('unreviewed institutional photo reference');
    seenPhotos[id]=(seenPhotos[id]??0)+1;
    if(Object.hasOwn(shortPhotoLabels,label)){
      if(shortPhotoLabels[label]!==id)reject('institutional photo citation mismatch');
      return label+' (DSCN'+id+'; gallery citation)';
    }
    if(!label.includes(id))reject('institutional photo citation missing its source ID');
    return label;
  });
  if(!sameCounts(seenManual,manualCounts)||!sameCounts(seenPhotos,photoCounts))
    reject('unexpected reference counts');

  const gallery=ARCHIVE_08_02.institutionGallery,portal=ARCHIVE_08_02.manufacturerPortal;
  // Only source-availability wording changes. The original descriptions,
  // vectors, reconstruction renders, controls and executable suffix stay.
  evidence=exactOnce(evidence,
    'The lab photos below are the round-wire installation; the handbook documents the 90° ribbon head.',
    'The cited KTH gallery shows the round-wire installation; the handbook bibliography describes the 90° ribbon head.');
  evidence=exactOnce(evidence,
    'Four renders of the editable workshop model, paired with views of the real instrument. The camera angles are approximate, not a photographic registration.',
    'Four renders of the editable workshop model, keyed to cited views of the real instrument. The camera angles are approximate, not a photographic registration.');
  evidence=exactOnce(evidence,
    '<h2>Photographs of the 4523D at KTH</h2>',
    '<h2>KTH 4523D photograph references</h2>');
  evidence=exactOnce(evidence,
    '<a href="'+gallery+'">Albanova Nano-Fab-Lab, KTH / Stockholm University</a>. Use both angles for handedness and fixture context.',
    '<a href="'+gallery+'" target="_blank" rel="noopener noreferrer">Albanova Nano-Fab-Lab, KTH / Stockholm University (original gallery)</a>. Gallery citation only; facility photographs are not hosted here. Use both angles for handedness and fixture context.');
  evidence=exactOnce(evidence,'<p class="muted">Additional image: ','<p class="muted">Additional photo citation: ');
  evidence=exactOnce(evidence,
    '<h2>Manufacturer’s illustrated handbook</h2>',
    '<h2>Manufacturer handbook bibliography</h2>');
  evidence=exactOnce(evidence,
    'The figure links open the original published document.',
    'The figure references are bibliographic only. Licensed manual reading copy unavailable. <a href="'+portal+'" target="_blank" rel="noopener noreferrer">Manufacturer technical publications portal</a> (specific manual availability unverified).');
  evidence=exactOnce(evidence,
    'Source photographs are linked, not redistributed. No photographic or manual pixels are embedded in the original schematics.',
    'KTH gallery is cited; facility photographs and a licensed OEM handbook copy are not hosted here. The original project drawings and reconstruction renders are retained.');
  markup=markup.slice(0,start)+evidence+markup.slice(end);

  const note='<p class="muted" data-bts-archive-source-sha256="'+ARCHIVE_08_02.sourceSha256+'"><strong>Reference-link corrected web edition.</strong> Original teaching exercise and source artwork retained. Frozen source SHA-256: <code style="overflow-wrap:anywhere">'+ARCHIVE_08_02.sourceSha256+'</code>. This displayed web edition is not the byte-for-byte archive. Its built-file digest is listed in the <a href="/technical-publication.json">publication manifest</a>.</p>';
  markup=exactOnce(markup,
    '<section class="paper"><p class="stamp">HANDBOOK WALK-THROUGH</p>',
    '<section class="paper">'+note+'<p class="stamp">TEACHING WALK-THROUGH</p>');
  const corrected=markup+untouchedScript;
  if(/apachepersonal\.miun\.se|device\.report|nanophys\.kth\.se\/nanolab\/bonder\/nikon-pics\//i.test(corrected)||
     count(corrected,portal)!==1||count(corrected,gallery)!==1||
     !corrected.includes('href="'+portal+'"')||!corrected.includes('href="'+gallery+'"'))
    reject('unreviewed source navigation remains');
  return corrected;
}
