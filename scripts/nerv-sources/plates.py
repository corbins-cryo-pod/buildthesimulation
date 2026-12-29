"""Rebuild the hand-selected CC BY figure set from the PMC Open Access archive.

From repo root, run python3 scripts/nerv-sources/plates.py <cache-dir>.
Requires Python 3.11+, Pillow (read-only dimensions and verification) and lxml.
Files are never cropped, tinted, rescaled or re-encoded in this process.
"""
from pathlib import Path
from hashlib import sha256
import json, argparse, re, shutil
from urllib.request import urlretrieve
from lxml import etree
from PIL import Image

HOST = 'https://pmc-oa-opendata.s3.amazonaws.com'
# Panel-specific patient status is recorded below when supplied.
SAMPLES = {
8490666: '12 right upper limbs from donors without reported cervical or limb pathology. Samples from arm, elbow region and proximal flexor retinaculum.',
5250657: '100 wrists from 50 adult donors, bilateral dissections. No gross pathology reported. Individual panel side unspecified.',
10394765: '20 upper limbs from 10 formalin-fixed donors, both sides. Cadaveric nerve transfer study. Individual side unspecified.',
10253229: 'Human wrist and hand imaging review. Individual side and sample size unspecified. Normal and clinical examples as marked.',
4657002: 'Two frozen human median nerve segments, cubital fossa and hand–wrist, with serial sections. Side and health status unspecified.',
7224505: 'Five embalmed human forearm specimens. No visible deformity, prior operation or pathology. Side unspecified.',
4929846: 'Eight median nerves from five donors, three left and five right. No related neuromuscular cause of death reported. Panel side unspecified.',
8668909: '27 human organ donors in the study. Cervical and abdominal vagus are structural comparisons only. Site and side vary by specimen.',
11226549: '10 fresh adult cadavers and 20 control MRI subjects for anatomy, with additional patient imaging in the study. Panel side varies.',
6956430: 'Palmaris brevis muscle from 19 human donors. Both hands examined. Panel side unspecified. Includes focal atrophy.',
6861237: 'Eight healthy volunteers. Hairy skin from thigh and distal leg. Side unspecified. Structural comparison only.',
12025203: 'Human archive, eight cervical ganglia from three donors, 14 digital skin samples and three biceps specimens. Individual side and health status unspecified.',
7827880: 'Human cutaneous corpuscle review. Donor count, side and health status unspecified for individual figures.',
8169108: '16 healthy participants. Right median nerve recorded about 10 cm above the elbow. 22 afferents met analysis criteria.',
9642991: '13 participants. Right hand. 30 FA-I and 23 SA-I neurons recorded from the median nerve in the upper arm or at the wrist.',
6598622: 'Human thoracic ganglion. Sample size, side and health status unspecified for this figure. Structural comparison only.',
3269985: '25 embalmed adult forearms and wrists, 10 left and 15 right. Individual side and health status unspecified.',
8093923: 'Five male patients undergoing amputation for arterial disease. Preserved regions of lower-limb muscle. Panel side unspecified.',
5893835: 'One patient with severe complex regional pain syndrome after electrical injury. Left forearm amputation. Pathology comparator only.',
}
# Study material, with plate-level overrides where methods differ.
MATERIAL = {
8490666:('Median nerve of arm, forearm and wrist','Formalin fixation, paraffin, 5–7 µm sections.'),
5250657:('Ulnar nerve in the wrist and palm','Cadaveric dissection at Guyon’s canal.'),
10394765:('Wrist branches of superficial radial and ulnar nerves','Formalin-fixed cadaveric dissection.'),
10253229:('Wrist, hand or digit as labeled','Ultrasonography in vivo. Staining does not apply.'),
4657002:('Cubital fossa and hand–wrist median nerve','Frozen tissue with positioning lines.'),
7224505:('Forearm median nerve at branch levels','Embalmed specimen, formalin fixation and paraffin. Serial 5 µm sections at 250 µm intervals.'),
4929846:('Median nerve and muscular branches at elbow','Cadaveric exposure and isolated nerve.'),
8668909:('Vagus nerve at cervical or abdominal levels','Mixed aldehydes and plastic resin.'),
11226549:('C7 dorsal root ganglion','Fresh dissection or MRI as marked.'),
6956430:('Palmaris brevis in the human hand','Formalin and alcohol fixation, paraffin, 5 µm sections.'),
6861237:('Sweat gland of hairy leg skin','Zamboni fixation and immunofluorescence.'),
12025203:('Cervical ganglia or digital skin','Buffered formalin and paraffin.'),
7827880:('Digital cutaneous corpuscles','Published histological examples. Individual processing details vary.'),
8169108:('Median nerve above elbow, fingerpad stimulation','Single-unit microneurography with mechanical loading and video.'),
9642991:('Median nerve, glabrous fingerpad stimulation','Single-unit microneurography with a rotating embossed drum.'),
6598622:('Thoracic dorsal root ganglion','Published histology. Individual fixation details unspecified.'),
3269985:('Superficial radial branch at the wrist','Embalmed cadaveric dissection.'),
8093923:('Neuromuscular junction of peroneus brevis','Paraformaldehyde fixation and muscle microdissection.'),
5893835:('Ulnar and radial nerves in affected left forearm','Paraformaldehyde and glutaraldehyde fixation, osmium postfixation.'),
}
SPECIAL={
'median-myelin':'Paraformaldehyde, osmic acid, paraffin and 5–7 µm sections.',
'ulnar-section':'Formaldehyde fixation, paraffin and 4 µm sections.',
'radial-section':'Formalin fixation, paraffin and 0.5 µm sections as reported.',
}
SPECIMENS={
    'spindle':'A and C are from women aged 98 and 82. B shows a 77-year-old man with normal muscle. D shows partial atrophy in a 77-year-old man.',
    'endplate':'A–C are from a woman aged 90. D is from a man aged 78.',
    'myelin-tem':'A–G are from the cervical vagus of a woman aged 45. H and I are from a man aged 49.',
    'segmentation':'A–C show the left cervical vagus of a man aged 49. D–F show a posterior abdominal branch in a man aged 52.',
    'slip':'FA-I U115-04 and SA-I U110-06 were separate right middle-finger recordings. Their traces summarize five repeats per condition.',
    'crps-tem':'A is proximal ulnar. B is distal radial. C is proximal radial. All samples came from the affected left forearm.'
}
PLANES={
'median-silver':'Transverse above and longitudinal below',
'wrist-branches':'Several views of the distal arm and wrist',
'ulnar-fork':'Palmar view','ulnar-trifurcation':'Palmar view','communication':'Palmar view',
'palmaris-branch':'Palmar view','radial-course':'Lateral view','srn-scan':'Supinated, then pronated forearm',
'pcbm':'Serial ultrasound views','elbow':'Dissection and isolated nerve',
'c7-mri':'Multiple planes as marked in the figure','c7-dissection':'Serial dissection views',
'c5':'Section through ganglion. Individual plane unspecified.',
'satellites':'Cross-section and details','skin':'Sections across papillary dermis and epidermis',
'endplate':'Longitudinal nerve endings in muscle','terminal':'En face',
'myelin-tem':'Transverse overview and high-magnification details',
'segmentation':'Transverse profiles and distributions','crps-tem':'Transverse profiles',
'crps-histogram':'Graphs of transverse fiber measurements',
}

# id, article, 1-based figure order in JATS, group, model focus, title, technique, source scale, inspection point
PICKS = [
('median-myelin',8490666,3,'Wrist','median','Myelin at the wrist','Osmium · transverse and longitudinal','20× in source','Read column C vertically. Dark rings in C5 become long, undulating sheaths in C6. The same nerve is sampled farther up the arm in A and B.'),
('median-sheaths',8490666,1,'Wrist','median','The median nerve envelope','H&E · transverse','4× and 10× in source','C1 and C2 show the wrist. Follow the outside epineurium and the thinner boundaries around each fascicle.'),
('median-axons',8490666,2,'Wrist','median','Inside a median fascicle','H&E · transverse','20× and 40× in source','Compare the endoneurial spaces in the wrist sections C3–C4 with those in the forearm. Pale spaces can reflect processing.'),
('median-silver',8490666,4,'Wrist','median','Profiles and long fibers','Silver impregnation · two planes','20× in source','The silver preparation shows transverse profiles above and longitudinal tracks below. C7 and C8 are the wrist.'),
('ulnar-section',5250657,8,'Wrist','ulnar','Ulnar nerve before division','H&E · transverse · 4 µm section','1 mm bar','This section was taken 5 mm proximal to the division. Look for the larger groups within the common outer sheath.'),
('radial-section',10394765,3,'Wrist','radial','Superficial radial branches','H&E · transverse','200 µm bars','A and B show anterior and posterior superficial radial branches. C is a separate motor branch of the ulnar nerve.'),
('radial-course',3269985,1,'Wrist','radial','At the radial styloid','Lateral cadaver dissection','Ruler in photograph','Trace the superficial branch marked SB beside the cephalic vein V. The styloid is marked O.'),
('ulnar-fork',5250657,1,'Wrist','ulnar','Two branches in Guyon’s canal','Palmar dissection','No scale bar','At the fork, follow the superficial route toward digital nerves and the deeper route into intrinsic muscle. The authors saw this pattern in 85% of hands.'),
('ulnar-trifurcation',5250657,2,'Wrist','ulnar','Three-way ulnar division','Palmar dissection','No scale bar','Two digital branches leave separately beside the deep branch. This variant occurred in 13% of the sampled hands.'),
('communication',5250657,6,'Wrist','ulnar','A median–ulnar communication','Palmar dissection','No scale bar','An oblique communicating branch crosses toward a digital nerve. A fiber traversing a communication retains its parent neuron.'),
('palmaris-branch',5250657,7,'Wrist','ulnar','A motor twig to palmaris brevis','Palmar dissection','No scale bar','The superficial ulnar division can carry a motor twig. Follow the small branch marked at the lower right.'),
('wrist-branches',10394765,2,'Wrist','radial','Radial and ulnar dissection','Cadaveric surgical study','Ruler in A','These isolated branches were studied for potential transfer. The tags in D identify dissected segments.'),
('inlet',10253229,2,'Sonography','median','Carpal inlet and outlet','Ultrasound · short axis','No physical scale shown','A and B show the inlet and outlet using the scaphoid, pisiform, trapezium and hamate. C and D show retinacular thickening.'),
('pcbm',10253229,7,'Sonography','median','Palmar cutaneous branch','Ultrasound · serial views','No physical scale shown','Follow this small branch toward the thenar surface as it passes through fascia outside the carpal tunnel.'),
('guyon',10253229,13,'Sonography','ulnar','Deep ulnar branch','Ultrasound · short and long axes','No physical scale shown','Compare A at Guyon’s canal with B near the pisohamate hiatus and C between hypothenar muscles.'),
('srn-scan',10253229,21,'Sonography','radial','Superficial radial course','Ultrasound · short axis','No physical scale shown','The first image uses a supinated forearm. The later images follow the nerve dorsally in pronation.'),
('digital',10253229,28,'Sonography','touch','Common and proper digital nerves','Ultrasound · short and long axes','No physical scale shown','Locate the common digital nerve beside the flexor tendons in A and B. Compare the proper digital branches at the proximal phalanx in C and D.'),
('elbow',4929846,1,'Arm','median','Median nerve at the elbow','Dissection and isolated nerve','Landmarks in photograph','Relate the muscle branches in the isolated specimen to the median nerve exposed beside the medial epicondyle.'),
('serial',4657002,1,'Arm','median','Two levels of the same pathway','Serial frozen sections · transverse','No physical scale shown','Compare the elbow in a with the hand–wrist in b. Blue alignment marks used in registration are outside the nerve.'),
('forearm',7224505,2,'Arm','median','Tracing fascicles through a branch','H&E and anti-neurofilament · transverse','Bars in each source panel','Different blocks flank a median nerve branch. Stain and section location both change. Compare fascicle contours before matching profiles.'),
('c7-dissection',11226549,1,'Spine','drg','Approach to the C7 ganglion','Fresh adult dissection','10 mm and 5 mm bars','Use the repeated views and the ruler to locate the ganglion along the root and identify the surrounding landmarks.'),
('c7-mri',11226549,4,'Spine','drg','C7 in section and in situ','MRI, dissection and drawing','Ruler in b','The dashed planes define the dimensions measured in the dissection and on MRI. The schematic and images have different scales.'),
('c5',12025203,1,'Spine','drg','Sensory somata in C5','TTN3 immunohistochemistry','250 µm in a, 50 µm in b–d','Observe the range of soma diameters. The accompanying table counts immunoreactive somata across the study. Staining does not establish the target digit.'),
('satellites',6598622,1,'Spine','drg','Satellite glia and macrophages','H&E and CD163 · cross-section','100 µm in A, 50 µm in B–C','This thoracic example shows peripheral soma clusters and a fibrous center. Tissue processing can create apparent gaps between somata and glia.'),
('skin',7827880,2,'Hand','touch','The epidermal boundary','NSE immunohistochemistry · digital skin','No physical scale shown','Compare the free nerve ending, the superficial Meissner corpuscles and the Merkel complexes against the basal epidermis.'),
('meissner',7827880,3,'Hand','touch','Meissner corpuscles','Immunohistochemistry and fluorescence','10–20 µm bars','Compare the axon, lamellar cells and capsule in the different stains. The panels are separate preparations.'),
('pacinian',7827880,7,'Hand','touch','Pacinian lamellae','Immunohistochemistry and fluorescence','10–20 µm bars','Find the central axon, inner core and outer concentric rings using neurofilament, S100, CD34 and vimentin.'),
('ruffini',7827880,5,'Hand','touch','Ruffini morphology','S100 and CD34 labeling','20 µm bars','The thickness of the outer capsule varies with section. A morphological identification alone cannot establish an SA-II response.'),
('merkel',12025203,3,'Hand','touch','Merkel cell–axon complexes','TTN3 immunohistochemistry','100 µm in a, 50 µm in b and d','Use d–f to separate the epidermal Merkel cells from the labeled afferent profiles. The upper row contains deeper corpuscles.'),
('spindle',6956430,2,'Hand','ulnar','Palmaris brevis muscle spindles','H&E · transverse','50 µm bars','A–C compare simple and compound arrangements of intrafusal fibers within a capsule. D shows an atrophic spindle.'),
('endplate',6956430,3,'Hand','ulnar','A hand muscle end plate','Neurofilament and Sirius red · longitudinal','Bars in source panels','The spindle ending in A and the extrafusal motor end plate in B belong to distinct pathways in an intrinsic hand muscle.'),
('terminal',8093923,6,'Ultrastructure','ulnar','A terminal Schwann cell','Confocal fluorescence · peroneus brevis','10 µm bar','In this lower-limb reference, presynaptic terminals appear green, terminal Schwann cells yellow and acetylcholine receptors magenta.'),
('sweat',6861237,3,'Ultrastructure','touch','Sympathetic sweat-gland endings','Confocal fluorescence · leg skin','600× in A and 400× in B','The red VAChT-positive fibers surround the gland tubules. This is a comparison from hairy leg skin, separate from the hand.'),
('myelin-tem',8668909,2,'Ultrastructure','median','A fascicle under the electron microscope','Brightfield and TEM · cervical vagus','50 µm to 0.2 µm bars','D–I resolve Schwann cells, myelinated and unmyelinated profiles, cytoskeleton and basal lamina. Use these structural details without transferring the vagal fiber proportions.'),
('segmentation',8668909,4,'Ultrastructure','median','Counting unmyelinated axons','TEM, segmentation and histograms','2 µm in A and D, axes in C and F','A–C show cervical vagus and D–F show abdominal vagus. Inspect the separate profiles identified within unmyelinated bundles and compare outer and inner diameters.'),
('crps-lm',5893835,2,'Pathology','ulnar','A distal ulnar fascicle','Toluidine blue · transverse','50 µm bar','A single affected forearm. The circled fibers appear preserved, while arrows mark degeneration. Do not use this case for normal density.'),
('crps-tem',5893835,3,'Pathology','ulnar','Remak bundles in the forearm','TEM · ulnar and radial nerves','5 µm bars','In A, the white circle highlights a preserved Remak bundle close to abnormal myelinated fibers. B and C are samples from the radial nerve.'),
('crps-histogram',5893835,5,'Pathology','ulnar','Diameter and degeneration','Fiber size distributions','Diameter in µm, vertical axis in fibers','The curves separate preserved and degenerating profiles among 796 fibers in a single affected limb. These counts do not describe an unaffected population.'),
('slip',8169108,2,'Signals','touch','Two tactile units under shear','Median nerve microneurography','1 s bar and labeled axes','U115-04 gives a brief response to changing shear. U110-06 sustains activity under load. The units were recorded separately. Open the recordings to inspect individual repeats.'),
('setup',8169108,1,'Signals','touch','How slip was measured','Apparatus and fingerpad imaging','4 N normal force','The transparent plate lets the camera follow local deformation during single-unit recordings. The hand was supported and the plate moved.'),
('fields',8169108,3,'Signals','touch','Contact area and receptive fields','Separate afferent recordings','Source axes and field maps','Each row is a different afferent. Compare directional responses on the two glass surfaces. These rows were acquired in separate trials.'),
('strain',8169108,8,'Signals','touch','A moving strain field','FA-I activity and skin deformation','200 ms bar','Unit U104-02 illustrates the effect of friction and travel direction. Its plots are independent of the two replay units.'),
('edges',9642991,1,'Signals','touch','Raised lines on a fingertip','Single-unit rasters and position','100 ms in C, spatial panels in mm','Time and travel distance organize the same example responses differently. Shorter sweeps change the apparent spacing of spikes.'),
('edge-speed',9642991,2,'Signals','touch','Firing rate and edge speed','Group means with standard error','15–180 mm/s and labeled axes','For both FA-I and SA-I populations, faster sweeps increase the mean and peak rate while reducing total spikes per pass.'),
]


def get(path,url):
    if not path.exists():
        path.parent.mkdir(exist_ok=True,parents=True)
        urlretrieve(url,path)
    return path


def build(cache,out):
    out.mkdir(exist_ok=True,parents=True)
    papers,figures={},[]
    pins=json.loads(Path(__file__).with_name("plate-lock.json").read_text())
    for pid,num,order,group,focus,title,method,scale,note in PICKS:
        stem=f'PMC{num}.1'
        base=f'{HOST}/{stem}/'
        xml=get(cache / f'{num}.xml',base+stem+'.xml')
        doc=etree.parse(str(xml),etree.XMLParser(no_network=True,resolve_entities=False,recover=True))
        article=doc.find('./front/article-meta')
        doi=article.findtext('./article-id[@pub-id-type="doi"]')
        authors=article.xpath('./contrib-group/contrib[@contrib-type="author"]//surname/text()')
        if not authors: authors=article.xpath('./contrib-group[@content-type="author"]/contrib//surname/text()')
        assert authors,(num,authors)
        license='https://creativecommons.org/licenses/by/'+('2.0' if num==3269985 else '4.0')+'/'
        assert license.split('://')[1] in etree.tostring(article.find('permissions'),encoding='unicode'),num
        entry=dict(authors=', '.join(authors),year=article.findtext('./pub-date/year'),
                   title=' '.join(''.join(article.find('.//article-title').itertext()).split()),
                   journal=doc.findtext('.//journal-title'),license=license,doi=doi,
                   sample=SAMPLES[num],copyright=article.findtext('permissions/copyright-statement','').strip(),url='https://doi.org/'+doi)
        papers[num]=entry
        # Some JATS versions insert a graphical abstract before Figure 1.
        # Match the reviewed file by name, then verify the unmodified bytes.
        filename,expected=pins[pid]
        hits=[f for f in doc.findall('.//fig')
              if f.find('.//graphic') is not None and
              f.find('.//graphic').get('{http://www.w3.org/1999/xlink}href')==filename]
        assert hits,(num,filename)
        fig=hits[0]
        caption=''.join(fig.find('caption').itertext())
        assert not re.search('reproduced with permission|adapted from|copyright ©',caption,re.I)
        source=fig.find('.//graphic').attrib['{http://www.w3.org/1999/xlink}href']
        dst=out/(pid+'.jpg')
        old=cache / f'{num}-{order}.jpg'
        src=(old if old.is_file() and sha256(old.read_bytes()).hexdigest()==expected
             else get(cache / stem / filename, base+source))
        with Image.open(src) as im:
            assert im.format=='JPEG'
            w,h=im.size
            im.verify()
        digest=sha256(src.read_bytes()).hexdigest()
        assert digest==expected,(num,pid,digest)
        shutil.copyfile(src,dst)
        site,preparation=MATERIAL[num]
        orientation=PLANES.get(pid)
        if not orientation:
            if group=='Signals':orientation='Physiology or experimental apparatus. No section plane.'
            elif 'transverse' in method.lower() or 'axis' in method.lower() or 'axes' in method.lower():
                orientation=method.split('·')[-1].strip() if 'axis' in method or 'axes' in method else 'Transverse'
            else:orientation='Individual section plane unspecified.'
        if pid=='median-myelin':orientation=PLANES['median-silver']
        figures.append(dict(id=pid,pmc=num,group=group,focus=focus,title=title,method=method,scale=scale,
                        species='Homo sapiens',site=site,orientation=orientation,specimen=SPECIMENS.get(pid),
                        preparation=SPECIAL.get(pid,preparation),
                        note=note,panel=' '.join(fig.findtext('label').strip('.').split()),
                        file=dst.name,original=base+source,sha256=digest,width=w,height=h))
    assert len({f['sha256'] for f in figures})==len(PICKS)
    assert len(papers)>=12 and len(figures)>=24
    encode=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
    (out/'index.mjs').write_text('// Original PMC figures. Rebuild with scripts/nerv-sources/plates.py\n'
        + 'export const papers = '+encode(papers)+';\nexport const figures = '+encode(figures)+';\n')
    print(len(papers),'papers',len(figures),'figures',sum(p.stat().st_size for p in out.glob('*.jpg')),'JPEG bytes')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('cache',type=Path)
    p.add_argument('--out',type=Path,default=Path('public/nerv/plates'))
    args=p.parse_args()
    build(args.cache,args.out)
