// Short original cues synthesized on first interaction. No network or samples.
let context, nextBar;
let noteIndex = 0;
const volume = {music:0, effects:0.35};
try {
  for (const kind of Object.keys(volume)) {
    const saved = localStorage.getItem('dynasty-volume-'+kind);
    if (saved !== null && Number.isFinite(Number(saved))) volume[kind] = Math.min(1,Math.max(0,Number(saved)));
  }
} catch { /* Audio preferences are optional when storage is restricted. */ }

const cues = {
  coin:[[1100,.05],[1600,.09]], lever:[[160,.06],[95,.06]], capsule:[[310,.04],[200,.05],[130,.08]],
  reveal:[[330,.09],[415,.09],[494,.09],[660,.19]], dribble:[[73,.085]], whistle:[[1850,.11],[2050,.11]],
  score:[[520,.08],[780,.14]], buzzer:[[130,.32]], rim:[[310,.06],[290,.1]],
  sneaker:[[2100,.035]], crowd:[[160,.10],[220,.09],[255,.14]], net:[[790,.035],[530,.035]]
};
function tone(frequency,duration,time,level,type) {
  const oscillator=context.createOscillator(), gain=context.createGain();
  oscillator.type=type;
  oscillator.frequency.setValueAtTime(frequency,time);
  gain.gain.setValueAtTime(.0001,time);
  gain.gain.exponentialRampToValueAtTime(Math.max(.0002,level),time+.008);
  gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(time); oscillator.stop(time+duration+.005);
  oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
}
const melody=[196,0,247,294,220,0,262,330,175,220,262,0,185,0,247,294];
function musicTick() {
  if (!volume.music || document.hidden || context?.state !== 'running') return;
  const pitch=melody[noteIndex++ % melody.length];
  if (pitch) tone(pitch,.16,context.currentTime,volume.music*.06,'triangle');
}
function activate() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return false;
  context ??= new Audio();
  if (context.state === 'suspended') context.resume().catch(()=>{});
  if (volume.music && !nextBar) nextBar=setInterval(musicTick,290);
  return true;
}
export function playSound(name) {
  if ((!volume.effects && !volume.music) || !activate() || !cues[name]) return;
  let time=context.currentTime;
  for (const [frequency,duration] of cues[name]) {
    if (volume.effects) tone(frequency,duration,time,volume.effects*.12,name==='buzzer'?'sawtooth':'triangle');
    time+=duration*.88;
  }
}
export function getVolume(kind) { return volume[kind]; }
export function setVolume(kind,value) {
  if (!(kind in volume) || !Number.isFinite(Number(value))) return;
  volume[kind]=Math.max(0,Math.min(1,Number(value)));
  try {localStorage.setItem('dynasty-volume-'+kind,String(volume[kind]));} catch { /* Session preference remains active. */ }
  if (!volume.music && nextBar) {clearInterval(nextBar);nextBar=undefined;}
  activate();
}
