// The hair-like silicone tips separate in many fine threads. Putty releases
// in fewer, longer strands, with a darker, wet surface resonance.
const SURFACES = {
  urchin: {bodyHz:560, surfaceHz:1280, roughness:.28, grainTime:.062, strandTime:.021, attack:.046},
  galaxy: {bodyHz:375, surfaceHz:815, roughness:.18, grainTime:.11, strandTime:.045, attack:.065},
};

const PEELS = {
  'urchin-release': {hz:1020, strandTime:.023, duration:.165, count:8, gain:.34},
  'galaxy-release': {hz:620, strandTime:.039, duration:.225, count:6, gain:.42},
};
const RATE = 22050;
const TAU = Math.PI * 2;
const clampUnit = n => Math.max(0, Math.min(1, Number(n) || 0));

function makeWoodTapBuffer(context) {
  const buffer = context.createBuffer(1, Math.round(.1 * RATE), RATE);
  const samples = buffer.getChannelData(0);
  let previousNoise = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / RATE;
    const attack = 1 - Math.exp(-t / .00045);
    // A single contact excites the block. The higher modes die away first.
    const body = .54 * Math.sin(TAU * 690 * t) * Math.exp(-t / .014);
    const edge = .29 * Math.sin(TAU * 1540 * t) * Math.exp(-t / .007);
    const tip = .12 * Math.sin(TAU * 2890 * t) * Math.exp(-t / .0034);
    const noise = Math.random() * 2 - 1;
    const contact = .17 * (noise - previousNoise) * Math.exp(-t / .0016);
    previousNoise = noise;
    samples[i] = attack * (body + edge + tip + contact);
  }
  return buffer;
}

// A narrow, slipping contact briefly lowers its resonant pitch as it lets go.
// Several overlapping, unequal contacts give a tacky peel its fine zipper-like
// detail. A rounded attack and predominantly midrange spectrum keep it soft.
function addStrand(samples, start, seconds, hz, amplitude) {
  const count = Math.max(2, Math.round(seconds * RATE));
  const formant = hz * (.83 + Math.random()*.35);
  const pinching = .27 + Math.random()*.33;
  const phaseOffset = Math.random()*TAU;
  let phase = 0, air = 0;
  for (let i=0; i<count; i++) {
    const u = i/(count-1);
    const envelope = Math.sin(Math.PI*u)**2 * Math.exp(-2.4*u) * 2.9;
    phase += TAU*formant*(.75 + pinching*(1-u)**2)/RATE;
    air += .28*((Math.random()*2-1)-air);
    const slip = .58*Math.sin(phase + .85*Math.sin(phase*1.87 + phaseOffset)) +
      .22*Math.sin(phase*2.53 + phaseOffset) + .34*air;
    samples[(start+i)%samples.length] += amplitude*envelope*slip;
  }
}

function makePeelBuffer(context, recipe) {
  const buffer = context.createBuffer(1, Math.round(recipe.duration * RATE), RATE);
  const samples = buffer.getChannelData(0);
  const span = samples.length * .70;
  for (let i=0; i<recipe.count; i++) {
    const t = i/(recipe.count-1);
    const offset = Math.round((t**.74*.94 + Math.random()*.04) * span);
    const strength = (.65+.35*Math.sin(t*Math.PI))*(.76+.24*Math.random());
    addStrand(samples, offset, recipe.strandTime*(.78+Math.random()*.40), recipe.hz*(.86+t*.27), strength);
  }
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  for (let i=0; i<samples.length; i++) samples[i] *= .66 / Math.max(.01,peak);
  return buffer;
}

// Make a seamless loop of band-limited, irregular rubs. The noise excites
// short damped resonances; the gain envelope of the hand gesture is separate.
function makeFrictionBuffer(context, surface) {
  const rate = RATE;
  const buffer = context.createBuffer(1, Math.round(1.9 * rate), rate);
  const samples = buffer.getChannelData(0);
  let offset = 0;
  while (offset < samples.length) {
    const duration = Math.round(surface.grainTime * rate * (.7 + Math.random() * .65));
    const body = surface.bodyHz * (.78 + Math.random() * .45);
    const edge = surface.surfaceHz * (.78 + Math.random() * .45);
    const decay = Math.exp(-2 * Math.PI * body * .24 / rate);
    const edgeDecay = Math.exp(-2 * Math.PI * edge * .31 / rate);
    const coeff = 2 * decay * Math.cos(2 * Math.PI * body / rate);
    const edgeCoeff = 2 * edgeDecay * Math.cos(2 * Math.PI * edge / rate);
    let a = 0, b = 0, c = 0, d = 0;
    const strength = .44 + Math.random() * .56;
    for (let j = 0; j < duration; j++) {
      const noise = Math.random() * 2 - 1;
      const bodySample = coeff*a - decay*decay*b + (1-decay)*noise;
      const edgeSample = edgeCoeff*c - edgeDecay*edgeDecay*d + (1-edgeDecay)*noise;
      b=a; a=bodySample; d=c; c=edgeSample;
      const envelope = Math.sin(Math.PI*j/duration) ** 2;
      samples[(offset+j) % samples.length] += strength*envelope*(bodySample + surface.roughness*edgeSample);
    }
    offset += Math.max(1, Math.round(duration * (.19 + Math.random() * .22)));
  }
  // Small groups adhere, tension, and then slide one after another. The
  // stochastic rubbing underneath connects the groups into one pull.
  for (let i=0; i<samples.length; i++) samples[i] *= .31;
  let groupStart = 0;
  while (groupStart < samples.length) {
    let at = groupStart;
    const strands = 3 + Math.floor(Math.random()*4);
    for (let j=0; j<strands; j++) {
      const tension = j/(strands-1);
      addStrand(samples, at, surface.strandTime*(.7+Math.random()*.55),
        surface.surfaceHz*(.59 + .35*tension), .19+.16*Math.random());
      at += Math.round(rate * (.008+.011*Math.random()+.011*tension));
    }
    groupStart = at + Math.round(rate * (.032 + Math.random()*.067));
  }
  let energy = 0;
  for (const sample of samples) energy += sample*sample;
  const gain = .23 / Math.sqrt(energy/samples.length || 1);
  for (let i=0; i<samples.length; i++) samples[i] = .76 * Math.tanh(samples[i]*gain/.76);
  return buffer;
}

function holdParameter(parameter, time) {
  if (typeof parameter.cancelAndHoldAtTime === 'function') {
    parameter.cancelAndHoldAtTime(time);
  } else {
    const current = parameter.value;
    parameter.cancelScheduledValues(time);
    parameter.setValueAtTime(current, time);
  }
}

// Local Web Audio feedback; no audio downloads or permissions beyond a touch gesture.
export function createAudioFeedback() {
  let context, master, enabled=true, volume=.55;
  let knead = null, lastAdhesion = null;
  const tails = new Set();
  const textures = new Map();
  function ensure() {
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio) return false;
    if(!context) {
      try { context=new Audio();master=context.createGain();master.gain.value=enabled?volume:0;master.connect(context.destination); }
      catch { context=null;master=null;return false; }
    }
    if(context.state==='suspended') context.resume().catch(()=>{});
    return true;
  }
  function startTail(source, gain, filter) {
    const tail = {source, gain};
    tails.add(tail);
    source.onended = () => {
      tails.delete(tail);
      source.disconnect(); filter?.disconnect(); gain.disconnect();
    };
    source.start();
  }
  function playWoodTap(turning, energy) {
    if (!textures.has('wood')) textures.set('wood', makeWoodTapBuffer(context));
    const source = context.createBufferSource();
    source.buffer = textures.get('wood');
    source.playbackRate.value = (turning ? 1.09 : .97) * (.97 + .06 * Math.random());
    const gain = context.createGain();
    gain.gain.value = (turning ? .48 : .61) * (.55 + .45 * clampUnit(energy));
    source.connect(gain).connect(master);
    startTail(source, gain);
  }
  function playPeel(kind, energy, extension = 0) {
    if (!enabled || volume<=0 || !ensure()) return;
    const recipe = PEELS[kind];
    const variant = Math.floor(Math.random()*3);
    const key = kind + variant;
    if (!textures.has(key)) textures.set(key, makePeelBuffer(context, recipe));
    const source = context.createBufferSource();
    source.buffer = textures.get(key);
    source.playbackRate.value = (.96+.08*Math.random())/(1+.25*extension);
    const highpass = context.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 230;
    highpass.Q.value = .58;
    const gain = context.createGain();
    const now = context.currentTime;
    const duration = source.buffer.duration / source.playbackRate.value;
    const level = recipe.gain * (.45 + .55*clampUnit(energy));
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level, now+.013);
    gain.gain.setTargetAtTime(0, now+duration*.8, duration*.10);
    source.connect(highpass).connect(gain).connect(master);
    startTail(source, gain, highpass);
    lastAdhesion = kind;
  }

  function endKnead(immediate = false) {
    const now = context?.currentTime ?? 0;
    if (immediate) {
      // On switching materials or leaving the screen, fade any previous tail.
      for (const tail of tails) {
        holdParameter(tail.gain.gain, now);
        tail.gain.gain.linearRampToValueAtTime(0, now + .012);
        tail.source.stop(now + .014);
      }
    }
    if (!knead) return;
    const voice = knead;
    knead = null;
    const level = voice.gain.gain;
    holdParameter(level, now);
    if (immediate) {
      level.linearRampToValueAtTime(0, now + .012);
      voice.source.stop(now + .014);
    } else {
      // Let the continuous drag die away underneath a few separating strands.
      // A longer stretch leaves more audible adhesive recoil on release.
      level.setTargetAtTime(0, now, .021);
      voice.source.stop(now+.12);
      playPeel(voice.material+'-release', .48+.52*voice.extension, voice.extension);
    }
    tails.add(voice);
  }

  function beginKnead(material, pressure = 1) {
    const surface = SURFACES[material];
    if (!surface || !enabled || volume<=0 || !ensure()) return;
    if (knead?.material === material) return;
    endKnead(true);
    if (!textures.has(material)) textures.set(material, makeFrictionBuffer(context, surface));
    const source = context.createBufferSource();
    source.buffer = textures.get(material);
    source.loop = true;
    const highpass = context.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 185;
    highpass.Q.value = .64;
    const tone = context.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = surface.surfaceHz * 1.4;
    tone.Q.value = .65;
    const gain = context.createGain();
    const now = context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(.37 + .16 * Math.min(1,Math.max(0,pressure)), now+surface.attack);
    gain.gain.setTargetAtTime(.003, now+surface.attack+.024, .14);
    source.connect(highpass).connect(tone).connect(gain).connect(master);
    const voice = {material,surface,source,tone,gain,extension:0};
    source.onended = () => {
      tails.delete(voice);
      source.disconnect(); highpass.disconnect(); tone.disconnect(); gain.disconnect();
    };
    source.start(now, Math.random()*source.buffer.duration);
    knead = voice;
  }

  function moveKnead(intensity = 0, pressure = 1, extension = 0) {
    if (!knead || !enabled || volume<=0) return;
    const speed = clampUnit(intensity);
    knead.extension = clampUnit(extension);
    if (speed < .012) return;
    const now = context.currentTime;
    const {source,tone,gain,surface} = knead;
    holdParameter(gain.gain, now);
    const level = (.17 + .47*Math.sqrt(speed)) * (.66+.34*Math.max(0,Math.min(1,pressure)));
    gain.gain.setTargetAtTime(level, now, .039);
    gain.gain.setTargetAtTime(.003, now+.06, .135);
    const stretch = knead.extension;
    tone.frequency.setTargetAtTime(surface.surfaceHz*(.92+.34*speed+.85*stretch), now, .050);
    source.playbackRate.setTargetAtTime(.78+.16*speed+.47*stretch, now, .060);
  }

  function play(kind='squish',energy=1) {
    if(kind==='knead'||!enabled||volume<=0||!ensure()) return;
    if (kind==='block-peel' || kind==='block-turn') { playWoodTap(kind==='block-turn', energy); return; }
    const now=context.currentTime,crisp=kind==='crack',pop=kind==='pop';
    const duration=crisp?.18:pop?.22:.26;
    const buffer=context.createBuffer(1,Math.round(context.sampleRate*duration),context.sampleRate),data=buffer.getChannelData(0);
    let smooth=0;
    for(let i=0;i<data.length;i++) {
      const n=Math.random()*2-1;smooth=(smooth+n*.18)/1.18;
      const t=i/data.length,click=crisp?(.15+.85*Math.pow(Math.max(0,Math.sin(t*71)),16)):1;
      data[i]=(crisp?n*click:smooth*2.6)*Math.exp(-t*(crisp?5:3));
    }
    const source=context.createBufferSource();source.buffer=buffer;
    const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=crisp?3300:pop?900:520;
    const gain=context.createGain();gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(Math.max(.002,(crisp?.28:.23)*Math.min(1,energy)),now+.008);gain.gain.exponentialRampToValueAtTime(.001,now+duration);
    source.connect(filter).connect(gain).connect(master);source.start(now);source.stop(now+duration);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
    if(!crisp) {
      const osc=context.createOscillator(),g=context.createGain();osc.frequency.setValueAtTime(pop?260:125,now);osc.frequency.exponentialRampToValueAtTime(pop?60:42,now+.18);
      g.gain.setValueAtTime(.11*Math.min(1,energy),now);g.gain.exponentialRampToValueAtTime(.001,now+.23);osc.connect(g).connect(master);osc.start(now);osc.stop(now+.24);osc.onended=()=>{osc.disconnect();g.disconnect();};
    }
  }
  function update() {if(master)master.gain.setTargetAtTime(enabled?volume:0,context.currentTime,.015);}
  return {play,beginKnead,moveKnead,endKnead,setSound(v){enabled=!!v;update();},setVolume(v){volume=Math.max(0,Math.min(1,Number(v)||0));update();},getState(){
    return {enabled,volume,masterGain:enabled?volume:0,kneading:Boolean(knead),kneadMaterial:knead?.material ?? null,kneadExtension:knead?.extension ?? 0,lastAdhesion};
  },destroy(){endKnead(true);textures.clear();context?.close().catch(()=>{});}};
}
