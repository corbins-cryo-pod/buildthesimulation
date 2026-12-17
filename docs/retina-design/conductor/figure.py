"""Optional figure. Run after conductor.verify with Matplotlib installed."""
from pathlib import Path
import json
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap,AsinhNorm
from matplotlib.patches import Rectangle
from matplotlib.lines import Line2D
from . import Kernel

def run():
    folder=Path(__file__).resolve().parent
    report=json.loads((folder/'verification.json').read_text())
    order=['F100','F40','P40','S28']
    design={x['id']:x for x in report['spec']['designs']}
    paper='#f7f3e8'
    ink='#162728'
    muted='#4e605b'
    gold='#ebbc72'
    color=['#544f88','#457e8c','#ae6a19','#903d31']
    shape=['o','s','^','D']
    D=47
    plt.rcParams.update({'font.size':11,'font.family':'DejaVu Sans','text.color':ink,
                         'axes.labelcolor':muted,'axes.edgecolor':muted,'axes.facecolor':paper,
                         'xtick.color':muted,'ytick.color':muted,'xtick.labelsize':10,'ytick.labelsize':10})
    fig=plt.figure(figsize=(15.4,10),facecolor=paper)
    fig.text(.056,.947,'Electrical spread from one isolated pixel',fontsize=29,fontfamily='DejaVu Serif')
    fig.text(.056,.908,'All sections use a 47 µm gap from the chip to the inner nuclear layer. Every pixel carries the same unit current.',fontsize=13,color=muted)
    fig.add_artist(Line2D([.057,.972],[.882,.882],color=ink,lw=.85))
    cmap=LinearSegmentedColormap.from_list('electrical',['#1a859b','#59c6d1','#285875','#0a1c28','#804426','#f0a043','#fff6b2'],N=512)
    norm=AsinhNorm(linear_width=.65,vmin=-650,vmax=650)
    profile=fig.add_axes([.066,.12,.393,.222])
    depth=fig.add_axes([.566,.12,.395,.222])
    for j,key in enumerate(order):
        d=design[key]
        K=Kernel(d,D)
        x=np.arange(-106.,106.1,.5)
        z=np.arange(0.,212.1,.5)
        V,Er,Ez=K.grid(np.abs(x),z)
        ax=fig.add_axes([.065+j*.23,.495,.209,.322])
        im=ax.imshow(V,origin='lower',cmap=cmap,norm=norm,extent=[-106.25,106.25,-.25,212.25],interpolation='none')
        h,r=d['h'],d['r']
        # Equal-length arrows convey field direction. Keep the interior of
        # the excluded shaft blank and omit near-zero field directions.
        xx,zz=np.meshgrid(np.arange(-98,99,14),np.arange(7,205,16))
        er,ez=K.field(np.abs(xx),zz)
        ex=er*np.sign(xx)
        mag=np.hypot(ex,ez)
        mask=(mag>.6)&((np.abs(xx)>r+4)|(zz>h+4))&(abs(zz-47)>3)&(abs(zz-117)>3)
        ax.quiver(xx[mask],zz[mask],ex[mask]/mag[mask],ez[mask]/mag[mask],
                  color='#fff5d7',alpha=.72,angles='xy',scale_units='xy',scale=.135,
                  width=.0026,pivot='mid',headwidth=5.,headlength=6.)
        ax.axhline(47,color='#a2ebd9',lw=1.,ls='--')
        ax.axhline(117,color='#a2ebd9',lw=1.,ls='--')
        ax.axhline(203.5,color='white',lw=.8,alpha=.44)
        if h:
            ax.add_patch(Rectangle((-r,0),2*r,h,facecolor=ink,edgecolor=gold,lw=.8))
        ax.plot([-r,r],[h,h],color='#fffed4',lw=3,solid_capstyle='butt',clip_on=False)
        for side in (-1.,1.):
            ax.plot([side*d['inner'],side*d['outer']],[0.,0.],color='#45e2ff',lw=3.4,clip_on=False)
        ax.set_xlim(-106,106)
        ax.set_ylim(0,212)
        ax.set_xticks([-100,-50,0,50,100])
        ax.set_yticks([0,47,117,203.5])
        ax.set_yticklabels(['0','47','117','204'] if j==0 else [])
        ax.tick_params(length=2.4,pad=4)
        if j==0:
            ax.set_ylabel('Height above chip (µm)')
        dx=.065+j*.23
        fig.text(dx,.84,key,color=color[j],fontfamily='DejaVu Sans Mono',fontsize=16,weight='bold')
        fig.text(dx+.061,.84,f"{d['pitch']} µm pitch   /   "+('pillar' if h else 'flat'),fontsize=11.5)
        xp=np.linspace(0,100,501)
        profile.plot(xp,K.potential(xp,D)-K.potential(xp,D+70.),color=color[j],lw=2.2,
                     ls=['-.',':','--','-'][j],zorder=3)
        cases=[row for row in report['cases'] if row['id']==key]
        depth.plot([row['D'] for row in cases],[row['dV_mV_uA'] for row in cases],
                   color=color[j],marker=shape[j],ms=6,lw=2.2,ls=['-.',':','--','-'][j],label=key,zorder=3)
    cb=fig.colorbar(im,cax=fig.add_axes([.066,.418,.393,.015]),orientation='horizontal',ticks=[-500,-50,-5,0,5,50,500])
    cb.ax.set_xticklabels(['−500','−50','−5','0','5','50','500'])
    cb.ax.tick_params(length=2.,labelsize=9.)
    fig.text(.066,.444,'Potential (mV/µA)   ·   nonlinear scale',color=ink,fontsize=11)
    fig.text(.511,.444,'Dashed probes at 47 and 117 µm measure the vertical voltage drop.',color=ink,fontsize=11)
    fig.text(.511,.419,'Arrows give field direction. The solid line marks the nerve fiber probe.',color=muted,fontsize=11)
    for ax,title in ((profile,'Vertical drop at 47 µm gap'),(depth,'On-axis drop versus separation')):
        ax.set_title(title,loc='left',fontfamily='DejaVu Serif',fontsize=16,pad=12.)
        ax.spines[['right','top']].set_visible(False)
        ax.set_ylabel('Vertical drop (mV/µA)')
        ax.grid(axis='y',color=muted,alpha=.18,lw=.7)
    profile.axhline(0,color=muted,lw=.7,alpha=.45)
    profile.set_xlim(0,100)
    profile.set_xlabel('Radial offset (µm)')
    depth.set_yscale('log')
    depth.set_ylim(.7,1050)
    depth.set_xticks([37,47,57,70])
    depth.set_xlabel('Chip-to-retina gap (µm)')
    depth.set_yticks([1,10,100,1000],labels=['1','10','100','1,000'])
    depth.legend(ncol=2,frameon=False,fontsize=9.4,loc='upper right')
    fig.text(.066,.027,'The unit-current solution isolates electrode geometry. Actual current depends on the illuminated area and circuit. Voltage drop alone cannot predict neural activation.',color=muted,fontsize=10.6)
    fig.savefig(folder/'fields.png',dpi=130)

if __name__=='__main__':
    run()
