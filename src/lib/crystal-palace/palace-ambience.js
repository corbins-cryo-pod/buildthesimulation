// Quiet room tone is generated locally, including on an offline audio device.
// One noise buffer feeds ventilation and wind through separate filters.
const levels = {off:0, quiet:.32, normal:.62, full:1};
const key = 'crystal-palace.ambience.v1';
export function createPalaceAmbience() {
  let level='quiet', active=true, ctx, master, breeze, insects, birds, chirpAt=0;
  try {const saved=localStorage.getItem(key);if(Object.hasOwn(levels,saved))level=saved;}catch{}
  function gain(value,destination){
    const node=ctx.createGain();node.gain.value=value;node.connect(destination);return node;
  }
  function tone(frequency,type,destination){
    const node=ctx.createOscillator();node.type=type;node.frequency.value=frequency;
    node.connect(destination);node.start();return node;
  }
  function init(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    ctx=new Audio();
    master=gain(0,ctx.destination);
    const buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const noise=ctx.createBufferSource();noise.buffer=buffer;noise.loop=true;
    function filtered(type,hz,amount){
      const filter=ctx.createBiquadFilter();filter.type=type;filter.frequency.value=hz;
      const g=gain(amount,master);noise.connect(filter).connect(g);return g;
    }
    filtered('lowpass',480,.12); // supply air
    breeze=filtered('bandpass',1050,.02);
    insects=filtered('bandpass',4700,.001);
    tone(.21,'sine',gain(.006,breeze.gain));
    tone(19,'sine',gain(.007,insects.gain));
    tone(60,'sine',gain(.014,master));
    tone(121.4,'sine',gain(.006,master));
    birds=gain(.045,master);noise.start();
  }
  function unlock(){
    if(!active||!levels[level])return;
    try {if(!ctx)init();if(ctx?.state==='suspended')ctx.resume().catch(()=>{});}catch{}
  }
  function apply(){
    if(ctx)master.gain.setTargetAtTime(active?levels[level]:0,ctx.currentTime,.08);
  }
  return {
    get level(){return level;},
    // Contact transients share the same spatial mix, mute and audio lifecycle
    // as the laboratory. Avoid a second context when entering a workbench.
    mechanism(kind,pan=0,attenuation=1){
      if(!active||!levels[level]||ctx?.state!=='running'||!ctx.createStereoPanner)return;
      const voice=ctx.createStereoPanner();
      voice.pan.value=Math.max(-1,Math.min(1,pan));voice.connect(master);
      const profiles={
        detent:[[1700,.015,.040,0],[730,.022,.033,.003]],
        release:[[820,.04,.035,0],[1480,.018,.03,.011]],
        seat:[[340,.053,.052,0],[1400,.022,.048,.009],[580,.043,.031,.023]],
        latch:[[225,.068,.078,0],[980,.026,.048,.014],[350,.053,.04,.086]],
        complete:[[850,.15,.031,0],[1275,.125,.026,.12]],
        key:[[510,.024,.06,0],[1540,.014,.031,.004]]
      };
      const tones=profiles[kind]||profiles.key;
      let playing=tones.length;
      for(const [hz,decay,volume,delay] of tones){
        const t=ctx.currentTime+delay,g=gain(0,voice);
        const src=ctx.createOscillator();
        src.type='triangle';src.connect(g);
        src.frequency.setValueAtTime(hz,t);
        if(kind!=='complete')src.frequency.exponentialRampToValueAtTime(hz*.61,t+decay);
        g.gain.setValueAtTime(0,t);
        g.gain.linearRampToValueAtTime(volume*attenuation,t+.001);
        g.gain.exponentialRampToValueAtTime(.00001,t+decay);
        src.onended=()=>{src.disconnect();g.disconnect();if(--playing===0)voice.disconnect();};
        src.start(t);src.stop(t+decay+.002);
      }
    },
    setLevel(value){
      if(!Object.hasOwn(levels,value))return;
      level=value;try{localStorage.setItem(key,value);}catch{}
      unlock();apply();
    },
    unlock(){unlock();apply();},
    setActive(value){active=value;apply();},
    update(eye,light,cloud){
      if(!active||!ctx||ctx.state!=='running'||!levels[level])return;
      const t=ctx.currentTime,edge=Math.min(1,Math.hypot(eye.x,eye.z)/15);
      breeze.gain.setTargetAtTime(.017+.041*edge+.016*cloud,t,.8);
      insects.gain.setTargetAtTime(.003+.032*(1-light)*edge,t,.8);
      if(t<chirpAt)return;
      chirpAt=t+5+Math.random()*12;
      if(light<.25||cloud>.85)return;
      const peak=.16+.50*edge,env=gain(.0001,birds),bird=tone(1900+650*Math.random(),'sine',env);
      for(const delay of [0,.18]){
        bird.frequency.setValueAtTime(1700+900*Math.random(),t+delay);
        bird.frequency.exponentialRampToValueAtTime(3100,t+delay+.055);
        bird.frequency.exponentialRampToValueAtTime(2200,t+delay+.12);
        env.gain.setValueAtTime(.0001,t+delay);env.gain.exponentialRampToValueAtTime(peak,t+delay+.034);
        env.gain.exponentialRampToValueAtTime(.0001,t+delay+.13);
      }
      bird.onended=()=>{bird.disconnect();env.disconnect();};bird.stop(t+.34);
    },
    dispose(){active=false;ctx?.close().catch(()=>{});ctx=null;}
  };
}
