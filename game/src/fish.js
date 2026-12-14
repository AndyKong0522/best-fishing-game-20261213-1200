import { clamp, mix } from './config.js';

export const species = [
  { name: 'Giltfin Darter', spots: [1, .3, .05], hours: [1, .8, .55, .15], depth: 1.1, wary: .19, pull: .82, size: .74, price: 35, stars: 1, color: '#f1ae54', fin: '#b95e42', form: 18, pattern: 'bars' },
  { name: 'Sedge Veil', spots: [.5, 1, .08], hours: [.7, .6, 1, .5], depth: 2.1, wary: .35, pull: .92, size: 1.15, price: 44, stars: 2, color: '#96bb73', fin: '#426b59', form: 27, pattern: 'bars' },
  { name: 'Mirror Bream', spots: [.37, .75, .6], hours: [.4, 1, .5, .22], depth: 2.8, wary: .43, pull: 1.02, size: 1.8, price: 55, stars: 2, color: '#b4e1d8', fin: '#4a98a0', form: 32, pattern: 'dots' },
  { name: 'Rimeback Char', spots: [.22, .39, 1], hours: [.8, .5, 1, .5], depth: 4.3, wary: .51, pull: 1.15, size: 2.65, price: 72, stars: 3, color: '#f29073', fin: '#963c48', form: 21, pattern: 'dots' },
  { name: 'Inkwhisker', spots: [.03, .5, 1], hours: [.16, .17, .7, 1], depth: 6.5, wary: .58, pull: 1.24, size: 4.2, price: 93, stars: 3, color: '#9d9fcc', fin: '#514b78', form: 17, pattern: 'whisker' },
  { name: 'Old Lantern', spots: [.09, .65, .78], hours: [.25, .13, .66, 1], depth: 4.8, wary: .8, pull: 1.36, size: 5.2, price: 165, stars: 4, color: '#ffe092', fin: '#e57842', form: 29, pattern: 'lantern' },
];

export function chooseFish(spot, hour, cast, lure) {
  const weights = species.map((fish, index) => {
    const depth = Math.abs(fish.depth - cast.depth);
    const match = lure.kind === ['flash', 'spin', 'flash', 'spin', 'glow', 'glow'][index];
    const sound = cast.power * fish.wary * .45;
    return fish.spots[spot] * fish.hours[hour] * Math.exp(-depth * .88) *
      (match ? 1.65 : .82) * (1 - sound) * (index === 5 ? .24 : 1);
  });
  let pick = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
  const kind = species[weights.findIndex(weight => (pick -= weight) <= 0)] ?? species[0];
  const size = kind.size * mix(.85, 1.25, Math.random());
  return { kind, size, length: Math.round(21 + Math.sqrt(size) * 22), value: Math.round(kind.price * size / kind.size) };
}

export function advanceFish(cast, dt, pickFish) {
  if (!cast.visitor && cast.age > 1.25) {
    cast.visitor = pickFish();
    cast.inspect = 0;
  }
  if (!cast.visitor) return;
  const distance = Math.abs(cast.visitor.kind.depth - cast.sink);
  if (distance > 2.1 + cast.visitor.kind.wary && cast.inspect < 1.6) {
    cast.inspect = Math.max(0, cast.inspect - dt * .55);
    if (cast.inspect === 0 && (cast.age - cast.lastSearch > 1.5)) {
      cast.lastSearch = cast.age;
      cast.visitor = pickFish();
    }
    return;
  }
  const curiosity = clamp(1.25 - distance * .18, .22, 1.25);
  cast.inspect += dt * curiosity * (cast.retrieving ? 1.37 : 1);
  if (cast.inspect >= 2.4 + cast.visitor.kind.wary * 2.1) return cast.visitor;
}
