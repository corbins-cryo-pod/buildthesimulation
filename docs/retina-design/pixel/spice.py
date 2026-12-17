"""An independent ngspice check for the isolated-pixel differential equations.

Run after verify.py to use the same field solver's access resistances. The
SPICE deck expresses both physical electrode capacitors separately in SI.
"""
from argparse import ArgumentParser
from pathlib import Path
from tempfile import TemporaryDirectory
import csv
import json
import os
import re
import subprocess
import numpy as np

from . import Pixel

HERE=Path(__file__).resolve().parent
SPEC=json.loads((HERE.parent/'spec.json').read_text())


def netlist(d,gap,Re,e=2.):
    """Standalone netlist. Separate physical capacitors. All times in seconds."""
    # Recompute from design dimensions to catch front-end SI conversion errors.
    a, b, c = [float(d[k])*1e-6 for k in ('r','inner','outer')]
    area = np.pi*((b-1e-6)**2-(a+1e-6)**2)
    j = e*1000*area*.51
    ca = 60.*np.pi*a*a
    cr = 60.*np.pi*(c*c-b*b)
    return f"""Retinal pixel {d['id']} | chip-to-INL gap {gap:g} um | single photodiode | isolated return
* Simulation fixture. Independent of the mesh-return PRIMA circuit.
* 880 nm, {e:g} mW/mm2 at aperture. Each flash lasts 9.8 ms in a 40 ms frame.
* Values without a suffix are SI. Ground is the return metal.
* Capacitances assume 60 F/m2 on the disk and ring. All initial voltages are zero.
* vsense positive current runs from active metal to the electrolyte.
.temp 36.85
.options tnom=36.85 gmin=1e-18 reltol=1e-8 abstol=1e-17 vntol=1e-11 numdgt=13
Iphoto 0 diode PULSE(0 {j:.15g} 0 1n 1n 9.799999m 40m)
Dphoto diode 0 SiPx
.model SiPx D(Is=3e-13 N=1.5 Tnom=36.85 Cjo=0 Tt=0)
Rshunt diode 0 {d['shunt']*1e3:.15g}
Vsense diode metal 0
Cactive metal active {ca:.15g} IC=0
Rload active ret {Re*1e3:.15g}
Creturn ret 0 {cr:.15g} IC=0
Bpol stored 0 V=V(metal,active)+V(ret)
.tran 1u 80m 0 1u UIC
.meas tran onset1 FIND i(Vsense) AT=10n
.meas tran end1 FIND i(Vsense) AT=9.79999m
.meas tran rec1 FIND i(Vsense) AT=9.80001m
.meas tran q1 INTEG i(Vsense) FROM=0 TO=9.8m
.meas tran qdark1 INTEG i(Vsense) FROM=9.8m TO=40m
.meas tran vmax1 MAX v(diode) FROM=0 TO=9.8m
.meas tran stored1 FIND v(stored) AT=40m
.meas tran onset2 FIND i(Vsense) AT=40.00001m
.meas tran q2 INTEG i(Vsense) FROM=40m TO=49.8m
.meas tran qdark2 INTEG i(Vsense) FROM=49.8m TO=80m
.meas tran stored2 FIND v(stored) AT=80m
.end
"""


def run(program,deck):
    with TemporaryDirectory() as tmp:
        path = Path(tmp)/'single.cir'
        path.write_text(deck)
        cp = subprocess.run([program,'-n','-b',path.name],cwd=tmp,
                            text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,
                            env={**os.environ,'OMP_NUM_THREADS':'1'},timeout=30)
        fields=dict((key,float(x)) for key,x in re.findall(
            r'(?m)^\s*([a-z]+[12])\s*=\s*([-+0-9.eE]+)', cp.stdout))
        if cp.returncode or len(fields)!=11:
            raise ArithmeticError(cp.stdout)
        return fields


def compare(p, fields, e):
    s1 = p.step(e)
    s2 = p.step(e,s1['next'])
    onset, end, recover = p.trace(e,0.,[1e-5,p.flash-1e-5,p.flash+1e-5])
    later = p.trace(e,s1['next'],[1e-5])[0]
    ref=dict(onset1=onset, end1=end, rec1=recover, q1=s1['charge'],
             qdark1=(s1['next']-s1['top'])*p.C*.001,vmax1=s1['terminal'],
             stored1=s1['next'], onset2=later, q2=s2['charge'],
             qdark2=(s2['next']-s2['top'])*p.C*.001,stored2=s2['next'])
    actual = {}
    diffs = {'i':[],'q':[],'v':[]}
    rel = []
    for k,x in fields.items():
        kind,scale=('q',1e9) if k.startswith('q') else (
            ('v',1e3) if k.startswith(('stored','vmax')) else ('i',1e6))
        actual[k]=x*scale
        diff=abs(actual[k]-ref[k])
        diffs[kind].append(diff)
        rel.append(diff/abs(ref[k]))
    return dict(current_error_uA=max(diffs['i']),charge_error_nC=max(diffs['q']),
                voltage_error_mV=max(diffs['v']),max_fraction=max(rel),
                spice_q1_nC=actual['q1'],reference_q1_nC=ref['q1'],
                spice_q2_nC=actual['q2'],reference_q2_nC=ref['q2'],
                spice_stored_mV=actual['stored1'],reference_stored_mV=ref['stored1'])


def main():
    ap=ArgumentParser()
    ap.add_argument('--program', default='ngspice')
    ap.add_argument('--out', type=Path)
    ap.add_argument('--decks',type=Path,help='Also write the standalone text deck for each simulation')
    ap.add_argument('--id')
    args=ap.parse_args()
    if args.decks:
        args.decks.mkdir(exist_ok=True,parents=True)
    designs={d['id']:d for d in SPEC['designs']}
    rows=[]
    with (HERE/'pulse.csv').open() as file:
        for entry in csv.DictReader(file):
            name=entry['id']
            if args.id and name!=args.id:
                continue
            e=float(entry['irradiance_mW_mm2'])
            D=float(entry['gap_um'])
            Re=float(entry['access_kohm'])
            d=designs[name]
            deck=netlist(d,D,Re,e)
            if args.decks:
                (args.decks/f'{name}-{D:g}-{e:g}.cir').write_text(deck)
            if args.out and D==SPEC['gap'] and e==SPEC['peak'] and name=='S28':
                (args.out.parent/'S28.cir').write_text(deck)
            f=run(args.program,deck)
            data=compare(Pixel(d,Re),f,e)
            rows.append(dict(id=name,gap_um=D,irradiance_mW_mm2=e,**data))
    if not rows:
        raise ValueError('No matching data')
    for k in ('current_error_uA','charge_error_nC','voltage_error_mV','max_fraction'):
        print(k, max(x[k] for x in rows))
    print('Runs:',len(rows))
    if args.out:
        with args.out.open('w',newline='') as fp:
            w=csv.DictWriter(fp,fieldnames=list(rows[0]),lineterminator='\n')
            w.writeheader()
            for row in rows:
                w.writerow({k:f'{v:.10g}' if not isinstance(v,str) else v for k,v in row.items()})
    if max(x['max_fraction'] for x in rows)>1e-4:
        raise ArithmeticError('Deviation exceeds 0.01%')


if __name__=='__main__':
    main()
