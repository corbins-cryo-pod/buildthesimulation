"""Only the exact pinned historically observed UTF-8 BOM representation."""
import hashlib,urllib.parse
PATH='/vendor/three/OrbitControls.js';RAW_SHA='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48';RAW_SIZE=38797;STRIPPED_SHA='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991';STRIPPED_SIZE=38794
SHA=lambda b:hashlib.sha256(b).hexdigest()
def is_orbit(url):
 u=urllib.parse.urlsplit(url);return u.path==PATH and not u.query and not u.fragment
def representation(raw,published):
 assert len(published)==RAW_SIZE and SHA(published)==RAW_SHA and published[:3]==b'\xef\xbb\xbf'
 assert (len(raw),SHA(raw),raw) in [(RAW_SIZE,RAW_SHA,published),(STRIPPED_SIZE,STRIPPED_SHA,published[3:])]
 return 'exact-native-raw' if raw==published else'exact-pinned-BOM-stripped-native-text'
def wire_key(url,size,sha,body):
 return (RAW_SIZE,RAW_SHA,'published-bodies/'+RAW_SHA+'.bin')if is_orbit(url)else(size,sha,body)
