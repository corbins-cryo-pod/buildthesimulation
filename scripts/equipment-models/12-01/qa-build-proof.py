"""Exact actual ordinary built-dist technical alias and source favicon copy receipts."""
import hashlib,json,pathlib,sys
SHA=lambda b:hashlib.sha256(b).hexdigest()
out=pathlib.Path(sys.argv[1]);proof=out/'technical-css-proof';proof.mkdir()
icons={'/favicon.ico':(2630,'6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5'),'/favicon-32.png':(821,'c9c57e4132d54359b0b75fb550778c7d5218f1169bddf8ef9cb930d27b5b0b3e'),'/favicon-16.png':(438,'cbff309e6b2dfd6f36253d92c9f6725f94062ffadbe14dbfa51e032835ff0b58')}
iconproof=out/'favicon-proof';iconproof.mkdir();manifest={}
for path,(size,digest) in icons.items():
 f=path[1:];raw=(pathlib.Path('public')/f).read_bytes();published=(pathlib.Path('dist')/f).read_bytes();assert raw==published and len(raw)==size and SHA(raw)==digest
 rf=iconproof/('raw-'+f);pf=iconproof/('published-'+f);rf.write_bytes(raw);pf.write_bytes(published);manifest[path]={'raw':str(rf.relative_to(out)),'published':str(pf.relative_to(out)),'bytes':size,'sha256':digest}
(out/'favicon-source-published.json').write_text(json.dumps(manifest,indent=2)+'\n')
raw=pathlib.Path('public/styles/technical-publication.css').read_bytes();theme=pathlib.Path('public/styles/theme.css').read_bytes();served=pathlib.Path('dist/styles/technical-publication.css').read_bytes();ledger=(out/'technical-publication.json').read_bytes()
assert (len(raw),SHA(raw))==(5799,'c552dbbcd5712b1bcf949ae4e6cb06c2dc3813e8f9ceb1e7cfba8e427b331b79')and (len(theme),SHA(theme))==(1496,'8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b')
text=theme.decode('utf-8','strict');rules=[]
for selector,count in [(':root',24),('html[data-theme="dark"]',7)]:
 anchor=selector+' {';assert text.count(anchor)==1;body=text.split(anchor,1)[1].split('\n}',1)[0];rows=[v for v in body.splitlines()if v.startswith('  --')];assert len(rows)==count and all(v.endswith(';')and ': 'in v for v in rows)
 vals=[v.replace('  --','  --bts-site-',1).replace('var(--','var(--bts-site-')for v in rows];rules.append(anchor+'\n'+'\n'.join(vals)+'\n}')
prefix=('\n'.join(rules)+'\n').encode();expected=prefix+raw
assert(len(prefix),SHA(prefix))==(1234,'9e3eb7b94e51fa5e241e5936f4048dc56ae938ac0ae31efbed3601076c4d1811')and expected==served and (len(served),SHA(served))==(7033,'11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb')and json.loads(ledger)['/styles/technical-publication.css']==SHA(served)
for name,data in [('raw.css',raw),('theme.css',theme),('alias-prefix.css',prefix),('expected.css',expected),('served.css',served)]:(proof/name).write_bytes(data)
(proof/'receipt.json').write_text(json.dumps({'scope':'actual standard build served alias CSS, independent raw source prefix, not native browser request','publisherSHA':SHA(pathlib.Path('scripts/technical-publication.mjs').read_bytes()),'viewerPublisherSHA':SHA(pathlib.Path('scripts/viewer-publication.mjs').read_bytes()),'rawSHA':SHA(raw),'themeSHA':SHA(theme),'prefixSHA':SHA(prefix),'servedSHA':SHA(served),'ledgerSHA':SHA(ledger)},indent=2)+'\n')
