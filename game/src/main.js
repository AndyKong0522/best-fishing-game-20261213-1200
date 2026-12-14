import { DAY_LENGTH, clamp, lures, rods } from './config.js';
import { spots, daylight } from './lake.js';
import { chooseFish, species } from './fish.js';
import { castTarget, launchCast, updateCast } from './cast.js';
import { hookFish, fightFish } from './fight.js';
import { openLedger, keepCatch, haul, haulValue, showPanel, trade } from './shop.js';
import { bindInput } from './input.js';
import { lakeAudio } from './audio.js';
import { paintLake } from './render.js';

const element = id => document.getElementById(id);
const canvas = element('lake');
const ctx = canvas.getContext('2d', { alpha: false });
const audio = lakeAudio();
const school = [0,1,2,0,3,1,4].map(i => ({ kind: species[i] }));
const state = { mode: 'start', time: 0, elapsed: 0, spot: 0, school, notice: '', panel: '', ledger: openLedger() };
let latest, pendingDepth = 0, previous = performance.now(), soundAt = 0;

const startCopy = `<small>ONE DAY ON THE WATER</small><h1>Glasswater<br>Ledger</h1>
  <p>The keeper left you a cane rod and an empty ledger. Land the Old Lantern or bring in a 300-coin day before the lake goes dark.</p>
  <p><strong>Aim at the water.</strong> Hold and release Space or mouse to cast. Use W/S or the wheel for depth. Hook on <strong>!</strong> and reel in bursts to keep tension in the green.</p>
  <button data-action="enter" class="primary">Fish at dawn &nbsp; ↵</button>`;

function overlay(content) {
  element('overlay').hidden = !content;
  element('overlay').innerHTML = content ? `<div class="paper">${content}</div>` : '';
}

function resetLine() {
  state.cast = null;
  state.fight = null;
  state.charge = null;
  state.landing = null;
  pendingDepth = 0;
}

function startDay() {
  resetLine();
  Object.assign(state, { mode: 'play', panel: '', elapsed: 0, spot: 0,
    ledger: openLedger(), notice: 'Aim on the water · hold Space or mouse to cast' });
  latest = null;
  updatePanel('');
  overlay('');
  audio.play('birds');
}

function finishDay() {
  const ledger = state.ledger;
  state.mode = 'end';
  resetLine();
  updatePanel('');
  const best = [...ledger.record].sort((a,b) => b.value-a.value)[0];
  const total = ledger.earned + haulValue(ledger);
  overlay(`<small>DAY CLOSED · ${wonDay() ? 'GOAL MET' : 'GLASSWATER'}</small><h1>Last Light</h1>
    <p><strong>${ledger.record.length}</strong> catches · <strong>${total}</strong> coins in total ·
    <strong>${new Set(ledger.record.map(fish => fish.kind)).size} / 6</strong> species found</p>
    <p>${best ? `Best fish · <strong>${best.kind.name}</strong> · ${best.size.toFixed(2)} kg · ${best.value} coins` : 'The ledger is empty today.'}</p>
    <button data-action="enter" class="primary">Fish Another Day &nbsp; ↵</button>`);
}

function wonDay() {
  return state.ledger.earned + haulValue(state.ledger) >= 300 ||
    state.ledger.record.some(fish => fish.kind.name === 'Old Lantern');
}

function updatePanel(name) {
  state.panel = name;
  showPanel(element('panel'), name, state.ledger, latest);
}

function command(action) {
  if (action === 'enter' && (state.mode === 'start' || state.mode === 'end')) {
    audio.unlock();
    startDay();
  }
  if (action === 'mute') {
    const muted = audio.toggle();
    element('mute').classList.toggle('active', muted);
    element('mute').setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
  }
  if (action === 'pause') {
    if (state.mode === 'play') {
      state.mode = 'pause';
      state.charge = null;
      overlay('<small>GLASSWATER LEDGER</small><h1>Paused</h1><p>The lake will be here when you return.</p><button data-action="pause" class="primary">Resume · P</button> <button data-action="restart">Restart day · R</button>');
    } else if (state.mode === 'pause') {
      state.mode = 'play';
      overlay('');
    }
  }
  if (action === 'restart' && state.mode === 'pause') startDay();
  if (state.mode !== 'play') return;
  if (action === 'log' || action === 'shop') {
    state.charge = null;
    updatePanel(state.panel === action ? '' : action);
  } else if (action === 'close') updatePanel('');
  else if (action.startsWith('spot-')) {
    const index = Number(action.at(-1));
    if (state.spot !== index && !state.fight && !state.landing) {
      state.spot = index;
      resetLine();
      updatePanel('');
      state.notice = 'Aim on the water · hold Space or mouse to cast';
    }
  }
}

function press(mouse) {
  audio.unlock();
  if (state.mode !== 'play' || state.fight || state.landing) return;
  if (state.panel) {
    updatePanel('');
    return;
  }
  if (state.cast?.bite > 0) {
    state.fight = hookFish(state.cast);
    state.cast = null;
    state.notice = 'Fish on! Hold to reel · release to give line';
    audio.play('splash');
  } else if (state.cast) {
    if (!mouse) liftEarly();
    else state.cast.mouseStart = state.cast.x;
  } else if (haul(state.ledger).length < state.ledger.capacity) {
    state.charge = .07;
  } else {
    state.notice = 'Creel full · sell your haul at the boathouse';
  }
}

function liftEarly() {
  state.notice = state.cast.visitor ? 'Too early · the fish scattered' : 'Lure lifted · cast again';
  state.cast = null;
}

function release(mouse) {
  if (state.mode !== 'play') return;
  if (state.charge) {
    state.cast = launchCast(input.pointer, state.charge, rods[state.ledger.rod], lures[state.ledger.lure]);
    state.charge = null;
    state.notice = 'Lure out · W/S or wheel for depth · R or drag to retrieve';
    audio.play('cast');
  } else if (mouse && state.cast && state.cast.mouseStart !== undefined) {
    if (state.cast.x === state.cast.mouseStart) liftEarly();
    else delete state.cast.mouseStart;
  }
}

const input = bindInput(canvas, {
  press, release, command,
  cancel() { state.charge = null; },
  restart() { if (state.mode === 'pause' || state.mode === 'end') startDay(); },
  depth(delta) { if (state.cast) pendingDepth += delta; },
});

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.action) command(button.dataset.action);
  const tradeNotice = button.dataset.trade && state.panel === 'shop' && trade(state.ledger, button.dataset.trade);
  if (tradeNotice) {
    state.notice = tradeNotice;
    audio.play('coin');
    updatePanel('shop');
  }
  button.blur();
});
element('spots').innerHTML = spots.map((spot, index) =>
  `<button data-action="spot-${index}"><kbd>${index+1}</kbd> ${spot.name}</button>`).join('');
overlay(startCopy);

function step(dt, light) {
  if (state.mode !== 'play') return;
  state.elapsed += dt;
  if (state.elapsed >= DAY_LENGTH && !state.fight && !state.landing) {
    finishDay();
    return;
  }
  if (state.charge) state.charge = Math.min(1, state.charge + dt * .88);
  if (state.cast) {
    const cast = state.cast;
    const signal = updateCast(cast, dt, pendingDepth + input.depth() * dt * 1.9, input.retrieving(),
      spots[state.spot], () => chooseFish(state.spot, light.index, cast, lures[state.ledger.lure]));
    pendingDepth = 0;
    if (signal === 'splash') audio.play('splash');
    if (signal === 'bite') {
      state.notice = 'BITE! Press Space or click to set the hook';
      audio.play('bite');
    }
    if (signal === 'missed' || signal === 'retrieved') {
      state.cast = null;
      state.notice = signal === 'missed' ? 'Missed the bite · cast again' : 'Lure retrieved · cast again';
    }
  }
  if (state.fight) {
    const pulling = input.reeling();
    const result = fightFish(state.fight, dt, pulling, rods[state.ledger.rod]);
    if (pulling && state.time > soundAt) {
      audio.play(state.fight.tension > .78 ? 'creak' : 'reel');
      soundAt = state.time + .16;
    }
    if (result === 'landed') {
      state.landing = { fish: state.fight.fish, left: 1.08 };
      state.notice = 'Into the net!';
      state.fight = null;
    } else if (result) {
      state.notice = state.fight.fish.kind.name + ' ' + result + ' · cast again';
      state.fight = null;
    }
  }
  if (state.landing) {
    state.landing.left -= dt;
    if (state.landing.left <= 0) {
      latest = keepCatch(state.ledger, state.landing.fish, spots[state.spot].name, light.name);
      state.landing = null;
      state.notice = latest.kind.name + ' landed · +' + latest.value + ' coins in the creel';
      audio.play('catch');
      updatePanel('log');
    }
  }
  if (light.index < 2 && Math.floor(state.time / 9) !== Math.floor((state.time-dt) / 9)) audio.play('birds');
}

function put(id, html) {
  const node = element(id);
  if (node.innerHTML !== html) node.innerHTML = html;
}

function hud(light) {
  const spot = spots[state.spot], ledger = state.ledger;
  const fight = state.fight, cast = state.cast;
  const minutes = Math.floor(light.remaining / 60), seconds = String(light.remaining % 60).padStart(2,'0');
  put('clock', `<small>DAYLIGHT</small><strong>${light.name} · ${minutes}:${seconds}</strong>`);
  put('catch-count', `<small>CATCHES · ${haul(ledger).length}/${ledger.capacity} CREEL</small><strong>${ledger.record.length} landed</strong>`);
  put('wallet', `<small>PURSE</small><strong>${ledger.coins} coins</strong>`);
  put('gear', `<small>${rods[ledger.rod].name.toUpperCase()}</small><strong>${lures[ledger.lure].name}</strong>`);
  put('goal', `<small>DAY GOAL${wonDay() ? ' · MET' : ''}</small><strong>${ledger.earned+haulValue(ledger)} / 300 or Old Lantern</strong>`);
  put('location', `<small>${spot.note.toUpperCase()} · ${spot.depth} M MAX</small><strong>${spot.name}</strong>`);
  put('notice', cast?.inspect > 1 && !cast.bite ? 'Fish inspecting · wait for the bobber to dip' : state.notice);
  element('notice').hidden = !state.notice;
  let meter = '';
  if (fight) {
    const hint = fight.tension > .73 ? 'GIVE LINE' : fight.tension < .28 ? 'REEL IN' : 'PLAY THE FISH';
    meter = `<small>FISH ON THE LINE · ${fight.fish.kind.name.toUpperCase()}</small>
      <div class="receipt"><strong>Line tension</strong><strong>${hint}</strong></div>
      <span class="track tension"><b></b><i style="left:${fight.tension*100}%"></i></span>
      <small>FISH STAMINA</small><span class="track"><i style="width:${fight.stamina*100}%"></i></span>`;
  } else if (cast) {
    meter = `<small>LURE DEPTH</small><strong>${cast.sink.toFixed(1)} m / ${spot.depth} m</strong>
      <span class="track"><i style="width:${cast.sink/spot.depth*100}%"></i></span>`;
  } else if (state.charge) {
    meter = `<small>CAST POWER</small><span class="track"><i style="width:${state.charge*100}%"></i></span>`;
  }
  element('meter').hidden = !meter || !!state.panel;
  put('meter', meter);
  [...element('spots').children].forEach((button,i) => button.classList.toggle('active',i === state.spot));
}

function frame(now) {
  const dt = clamp((now-previous)/1000,0,.06);
  previous = now;
  if (state.mode !== 'pause') state.time += dt;
  const light = daylight(state.elapsed);
  step(dt,light);
  paintLake(ctx,state,castTarget(input.pointer,state.charge ?? 1,rods[state.ledger.rod]),light);
  hud(light);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
