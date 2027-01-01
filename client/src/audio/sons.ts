// Base do áudio gerado por código (de som.js). Tiros e acertos entram com o combate.
let ctx: AudioContext | undefined;

export function ligarAudio() {
  ctx ??= new AudioContext();
  if (ctx.state !== 'running') void ctx.resume();
}
function tom(de: number, ate: number, vol: number, dur: number) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur);
}
export const somPulo = () => tom(220, 330, .2, .08);
export const somPouso = () => tom(180, 70, .4, .1);
