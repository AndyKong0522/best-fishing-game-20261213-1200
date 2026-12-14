const phrases = {
  cast: [[240, .24, 108, .09, 'triangle']],
  splash: [[405, .23, 62, .12, 'triangle'], [580, .13, 77, .08, 'sine', .06]],
  bite: [[1060, .16, 350, .16, 'sine'], [740, .13, 300, .11, 'sine', .12]],
  reel: [[210, .05, 120, .045, 'triangle']],
  creak: [[80, .14, 70, .026, 'sawtooth']],
  catch: [[392,.21,392,.11,'sine'],[523,.24,523,.10,'sine',.11],[659,.32,659,.10,'sine',.23]],
  coin: [[1400,.16,620,.09,'sine'],[1700,.18,690,.07,'triangle',.08]],
  birds: [[940,.16,1530,.026,'sine'],[1480,.13,1040,.024,'sine',.21],[900,.11,1760,.017,'sine',.37]],
};

export function lakeAudio() {
  let context, muted = false, pad, master;
  function unlock() {
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : .65;
      master.connect(context.destination);
      const low = context.createOscillator();
      low.frequency.value = 97.99;
      pad = context.createGain();
      pad.gain.value = .019;
      low.connect(pad).connect(master);
      low.start();
    }
    if (context.state === 'suspended') void context.resume();
  }
  function play(name) {
    if (!context || muted || context.state !== 'running') return;
    for (const [from, duration, to, level, wave, delay = 0] of phrases[name]) {
      const start = context.currentTime + delay;
      const osc = context.createOscillator();
      const env = context.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(to, start + duration);
      env.gain.setValueAtTime(.0001, start);
      env.gain.exponentialRampToValueAtTime(level, start + .014);
      env.gain.exponentialRampToValueAtTime(.0001, start + duration);
      osc.connect(env).connect(master);
      osc.start(start);
      osc.stop(start + duration);
    }
  }
  return { unlock, play, toggle() {
    muted = !muted;
    if (master) master.gain.setTargetAtTime(muted ? 0 : .65, context.currentTime, .035);
    return muted;
  } };
}
