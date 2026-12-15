"""Auditable inputs and logs for every headline comparison, plus design study drawings."""
from report import *
def tab(z,name,rows):
    buf=io.StringIO();csv.writer(buf).writerows(rows);z.writestr(name,buf.getvalue())
def designs(z,result):
    from drawing import make
    z.writestr('designs/Four-shank-layouts.svg',make()+'\n')
    # A plan view for each physical plane. Units are micrometres, origin at shank base centre.
    # Backside uses through-substrate alignment, not a mirrored reticle.
    def sheet(kind,face):
        import ezdxf
        d=ezdxf.new('R2010',units=13)
        drawing=d.modelspace()
        def outline(layer,pts):
            if layer not in d.layers:d.layers.add(layer,color=2 if layer.startswith('CONTACT')else 5)
            drawing.add_lwpolyline(pts,close=True,dxfattribs={'layer':layer})
        surface=face=='surface'
        if surface:outline('CULTURE_REFERENCE',[(0,0),(500,0),(500,-500),(0,-500)])
        else:outline('SHANK_PROFILE',[(-10,0),(10,0),(10,-400),(0,-450),(-10,-400)])
        patches=[(0,85+10*j,2.5,4.5)for j in range(32)]
        if surface:patches=[(a,b,4.5 if i>=10 else 2.5,2.5 if i>=10 else 4.5)for i in range(8,12)for a,b,c in result['pads'][i]]
        for a,b,u,v in patches:
            outline('CONTACT_'+face.upper(),[(a-u,-b+v),(a+u,-b+v),(a+u,-b-v),(a-u,-b-v)])
        output=io.StringIO();d.write(output)
        check=ezdxf.read(io.StringIO(output.getvalue()))
        assert check.units==13 and not check.audit().has_errors
        assert len(check.modelspace())==len(patches)+1 and all(e.closed for e in check.modelspace())
        z.writestr(f'designs/{kind}-{face}.dxf',output.getvalue())
    for k in ['twin','hybrid']:
        for face in ['front','back'if k=='twin'else 'surface']:sheet(k,face)
    rows=[['design','site_zero_based','row','support','side','x_um','y_um','depth_um','extent_x_um','extent_y_um','extent_z_um']]
    for k in ['twin','hybrid']:
        for i,r in enumerate(layout(k)):
            for j,p in enumerate(r):
                surface=k=='hybrid'and i>=4
                ext=([9,5,0]if i>=6 else [5,9,0])if surface else([0,5,9]if i%4>=2 else [5,0,9])
                rows.append([k,i*32+j,i+1,'' if surface else i%4+1,'surface'if surface else 'front'if i<4 else 'back',*p['xyz'],*ext])
    tab(z,'designs/contacts.csv',rows)
    z.writestr('designs/READ-ME.txt',
    'Concept geometry in micrometres. Each front/back file is a single shank profile repeated four times.\n'
    'For the shank, x = across the face, y = negative depth. Back shown through the substrate without a mask flip.\n'
    'For the surface, x = culture x, y = negative culture y. The square is a reference only.\n'
    'See contacts.csv for assembled 3D coordinates. The four centers are (125,250), (375,250), (250,125), (250,375).\n'
    'Front faces point toward decreasing y on supports 1 and 2, decreasing x on 3 and 4.\n'
    'No traces, passivation, interconnects, registered layers, process compensation or insertion tooling.\n'
    'Do not use these outlines as fabrication masks or device control files.\n')
def write(root,base,study,result,dest):
    log=[['design','seed','run','command','requested','full_requested','misses','extra','extra_without_soma','exact','transmissions','target_ids','hit_ids','extra_ids','pad_weights_json']]
    def emit(z,k,seed,folder,name,filterfn=lambda t:True):
        d=folder/name
        for tag,p in plan(d).items():
            if not filterfn(tag):continue
            item=readout(d,tag)
            log.append([k,seed,name,tag,*[len(item[a])for a in ['asked','hit','miss','extra','hidden']],int(item['ok']),item['tx'],
                        *['|'.join(map(str,item[a]))for a in ['asked','hit','extra']],json.dumps(item['w'],separators=(',',':'))])
            z.write(d/(tag+'.csv'),f'events/{k}/{seed}/{name}/{tag}.csv')
    with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=4)as z:
        designs(z,result)
        for seed in SEEDS:
            s=str(seed)
            for nm in ['status.bin','points.bin','counts.json','rerouted.bin']:
                z.write(root/'tissue'/s/nm,f'tissue/{s}/{nm}')
            for k in ['twin','hybrid']:
                f=root/k/s
                for nm in ['fit.json','library.txt']:z.write(f/nm,f'calibration/{k}/{s}/{nm}')
                for j in range(8):
                    nm=f'shank-{j}/screen.csv'
                    z.write(f/nm,f'calibration/{k}/{s}/{nm}')
                for name in ['rows','other','coarse','group','grid8','wide']+(['reference']if seed==SEEDS[0]else[]):emit(z,k,s,f,name)
            for k in ['twin','hybrid','shank']:emit(z,'gain-'+k,s,root/'gain'/k/s,'group')
            for k in ['shank','plane']:
                folder=(base if k=='shank'else study/'plane')/s
                for name in ['fine','coarse']:emit(z,k,s,folder,name)
                emit(z,k,s,study/'menu'/k/s,'alternatives')
            emit(z,'shank',s,base/s,'grid8')
            emit(z,'shank',s,base/s,'pop',lambda k:k.startswith(('m','step'))or k=='packed256')
        for d in ['grid-5','grid-2.5']:
            for f in sorted((root/d).glob('*.json')):z.write(f,f'fields/{d}/{f.name}')
        options,folds=variants(result['cultures'])
        tab(z,'row-allocations.csv',[['rows_zero_based','double_sided_supports']+[k+'_'+s for k in ('fine','both','best')for s in 'ABC']]+
          [['|'.join(map(str,o['rows'])),o['dual'],*o['fine'],*o['both'],*o['best']]for o in options])
        tab(z,'held-out-choices.csv',[['rule','held_out','rows_zero_based','hits_on_both_grids']]+
          [[cap,'ABC'[i],'|'.join(map(str,o['rows'])),o['both'][i]]for cap,choices in [('any',folds),('all-used',result['engaged']),('32-leads',result['limited'])]for i,o in enumerate(choices)])
        tab(z,'commands.csv',log)
        z.write(public/'study.json','study.json')
        for f in ['PALACE_ARCHITECTURE','PALACE_REACH','PALACE_FIELDS']:
            z.write('docs/cortex/'+f+'.md','README.md'if f=='PALACE_ARCHITECTURE'else f+'.md')
        print('Archived',len(log)-1,'rows.')
