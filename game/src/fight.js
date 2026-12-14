import { clamp, mix } from './config.js';

export function hookFish(cast) {
  return { fish: cast.visitor, startX: cast.x, startY: cast.y, x: cast.x + 73, y: cast.y + 11,
    time: 0, tension: .43, stamina: 1, slack: 0, line: 1, surge: 0 };
}

export function fightFish(fight, dt, reel, rod) {
  fight.time += dt;
  const { time, fish } = fight;
  fight.surge = Math.pow(Math.max(0, Math.sin(time * 2.4 + .45)), 3);
  const drag = fish.kind.pull / rod.strength;
  fight.tension += dt * (reel ? .20 * drag + fight.surge * .30 * drag : -.35 + fight.surge * .17);
  fight.tension = clamp(fight.tension, 0, 1);
  fight.slack = fight.tension < .14 ? fight.slack + dt : 0;
  if (fight.slack > 1.25) return 'shook free';
  if (fight.tension >= 1) return 'snapped the line';
  if (fight.tension > .23 && fight.tension < .82) {
    fight.stamina = Math.max(0, fight.stamina - dt * (reel ? .26 : .10) / drag);
    if (reel) fight.line = Math.max(0, fight.line - dt * .24 / drag);
  }
  const run = (Math.sin(time * 3) * 30 + fight.surge * 56) * (.35 + .65 * fight.stamina);
  fight.x = clamp(mix(310, fight.startX + 66, fight.line) + run, 305, 910);
  const dive = Math.sin(time * 4) * (7 + fish.kind.pull * 4);
  fight.y = clamp(mix(329, fight.startY - 42, fight.line) + dive, 192, 344);
  if (fight.line === 0 && fight.stamina === 0) return 'landed';
  return '';
}
