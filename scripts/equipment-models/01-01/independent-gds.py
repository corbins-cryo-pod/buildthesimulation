"""Pinned third-party GDS geometry readback, independent of the source JS evaluator. No connectivity/DRC/production claim."""
import argparse,json,math,hashlib,importlib.metadata,sys
from pathlib import Path
import gdstk,numpy as np
pa=argparse.ArgumentParser();pa.add_argument("--public",required=True);pa.add_argument("--browser",required=True);pa.add_argument("--canonical",required=True);pa.add_argument("--wheel-dir",required=True);pa.add_argument("--out",required=True);pa.add_argument("--archives-only",action="store_true");args=pa.parse_args()
browser=Path(args.browser);public=Path(args.public);dest=Path(args.out);sha=lambda b:hashlib.sha256(b).hexdigest();wheels=json.loads(Path(__file__).with_name("parser-wheels.json").read_text())
assert gdstk.__version__==importlib.metadata.version("gdstk")=="0.9.61" and np.__version__==importlib.metadata.version("numpy")=="1.26.4"
for w in wheels:
 b=(Path(args.wheel_dir)/w["filename"]).read_bytes();assert len(b)==w["size"] and sha(b)==w["sha256"]
fixtures={x["name"]:json.loads(x["raw"])["state"]["layout"] for x in json.loads(Path(args.canonical).read_text())};assert len(fixtures)==13
rows=[]
def readback(path,layout,n,source,check=None):
 b=path.read_bytes();lib=gdstk.read_gds(str(path));assert abs(lib.unit-1e-6)<=1e-16 and math.isclose(lib.precision,layout["dbuUm"]*1e-6,rel_tol=1e-14,abs_tol=1e-19) and len(lib.cells)==1
 cell=lib.cells[0];assert cell.name==layout["sampleId"] and not cell.paths and not cell.labels and not cell.references
 expected={"OUTLINE:NONE":(10,0,layout["outline"])}
 for k,dt in [("pads",1),("traces",2)]:
  for q in layout[k]:expected[q["id"]+":"+q["net"]]=(1,dt,q["bounds"])
 got={};coords=[]
 for poly in cell.polygons:
  label=poly.get_gds_property(1);assert isinstance(label,str);label=label.rstrip("\0");assert label in expected and label not in got
  layer,dtype,bounds=expected[label];points=poly.points;assert poly.layer==layer and poly.datatype==dtype and points.shape==(4,2)
  scaled=points/layout["dbuUm"];integers=np.rint(scaled).astype(np.int64);residual=float(np.max(np.abs(scaled-integers)));assert residual<1e-6,(n,label,residual)
  actual=[int(integers[:,0].min()),int(integers[:,1].min()),int(integers[:,0].max()),int(integers[:,1].max())];assert actual==bounds and set(map(tuple,integers.tolist()))=={(bounds[0],bounds[1]),(bounds[2],bounds[1]),(bounds[2],bounds[3]),(bounds[0],bounds[3])}
  got[label]=dict(layer=layer,datatype=dtype,bounds=actual,pointsDBU=integers.tolist(),residualDBU=residual)
  if dtype==1 and layer==1:coords.append((label,points.mean(axis=0).tolist()))
 assert set(got)==set(expected) and len(coords)==2
 coords.sort();assert [x[0].split(":")[0] for x in coords]==["P1","P2"]
 measured=math.dist(coords[0][1],coords[1][1]);centers=[[(p["bounds"][0]+p["bounds"][2])/2,(p["bounds"][1]+p["bounds"][3])/2] for p in layout["pads"]];expected_space=math.dist(*centers)*layout["dbuUm"]
 assert abs(measured-expected_space)<=layout["dbuUm"],(measured,expected_space)
 if check is not None:assert check["contactIds"]==["P1","P2"] and abs(check["spacingUm"]-measured)<=layout["dbuUm"]
 row=dict(name=n,provenance=source,path=str(path),bytes=len(b),sha256=sha(b),cell=cell.name,userUnitM=lib.unit,databaseUnitM=lib.precision,dbuUm=layout["dbuUm"],contactProperties=[x[0] for x in coords],contactCentersUm=[x[1] for x in coords],spacingUm=measured,expectedSpacingUm=expected_space,toleranceUm=layout["dbuUm"],rectangles=got,traceRectangles=len(layout["traces"]),independentConnectivityClaim=False,sourceCheck=check)
 rows.append(row);return row
for n,layout in [("intact",fixtures["initial"]),("open",fixtures["bare-open"])]:
 v=readback(public/"equipment/01-01"/("example-"+n+".gds"),layout,n,"immutable original archive")
 assert v["contactProperties"]==["P1:N1","P2:N1"] and abs(v["spacingUm"]-40)<=.001 and v["traceRectangles"]==(1 if n=="intact" else 2)
if not args.archives_only:
 exports=json.loads((browser/"gds-exports.json").read_text());assert [x["name"] for x in exports]==["hidden-route","intact","opened","added-route","separated","width","short-width","diagonal"]
 for x in exports:
  path=browser/x["file"];v=readback(path,x["layout"],x["name"],"actual browser native download",x["check"]);assert v["sha256"]==x["sha256"] and v["bytes"]==x["bytes"]
  if x["exactArchive"]:assert path.read_bytes()==(public/"equipment/01-01"/("example-"+x["exactArchive"]+".gds")).read_bytes()
 result=dict(mode="archived and actual browser exported GDS",rows=rows)
else:result=dict(mode="local immutable archive parser only",rows=rows)
module=Path(gdstk.__file__);extensions=[x for x in module.parent.glob("*.so")];assert extensions
result.update(gdstk=gdstk.__version__,numpy=np.__version__,python=sys.version,module=dict(path=str(module),sha256=sha(module.read_bytes())),extensions=[dict(path=str(x),bytes=x.stat().st_size,sha256=sha(x.read_bytes())) for x in extensions],thirdPartyWheelSources=wheels,scope="Independent units, shape ID/net property 1, exact integer rectangle coordinates, layer/datatype, count, contact-center spacing within one DBU; no independent connectivity, full CAD, physical mask or DRC.")
dest.write_text(json.dumps(result,indent=2)+"\n");print("Independent actual gdstk",gdstk.__version__,"NumPy",np.__version__,"rows",len(rows),"exact rectangle/units/ID geometry; spacing within one DBU; no connectivity claim.")
