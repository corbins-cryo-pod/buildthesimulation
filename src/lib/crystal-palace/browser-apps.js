export const browserApps = Object.freeze({
  youtube:{label:'YouTube',url:'https://www.youtube.com/'},
  spotify:{label:'Spotify',url:'https://open.spotify.com/'},
  chatgpt:{label:'ChatGPT',url:'https://chatgpt.com/'}
});

export function createAppLauncher(host, getSession) {
  const dialog=document.createElement('dialog');
  const link=document.createElement('a'), back=document.createElement('button');
  link.target='_blank';link.rel='noopener noreferrer';
  back.type='button';back.textContent='Back to laboratory';back.onclick=()=>dialog.close();
  link.onclick=()=>dialog.close();
  dialog.setAttribute('aria-label','Open in browser');
  dialog.append(link,document.createTextNode('　'),back);host.append(dialog);
  let disposed=false;
  return {
    async open(id){
      if (!Object.hasOwn(browserApps,id))return;
      const {label,url}=browserApps[id];
      // Request a tab during the actual controller/click event. Some headsets
      // only allow it from a 2D user gesture after immersive mode has ended.
      const session=getSession();
      let opened=false;
      try{
        const tab=window.open('about:blank','_blank');
        if(tab){tab.opener=null;tab.location.replace(url);opened=true;}
      }catch{}
      if(session)await session.end();
      if(!opened&&!disposed){
        link.href=url;link.textContent='Open '+label;
        if(!dialog.open)dialog.showModal();
        link.focus();
      }
    },
    dispose(){disposed=true;dialog.remove();}
  };
}
