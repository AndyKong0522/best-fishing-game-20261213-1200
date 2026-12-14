import { DAY_LENGTH, clamp, mix } from './config.js';

export const spots = [
  { name: 'Dock Shallows', depth: 3, note: 'Pebble shelf', tint: '#3b8480', wind: 0.22 },
  { name: 'Reed Beds', depth: 5, note: 'Stillwater inlet', tint: '#65815d', wind: 0.12 },
  { name: 'Deep Drop', depth: 9, note: 'Wind off the ridge', tint: '#346e8c', wind: 0.56 },
];
const light = [
  ['Dawn', '#545979', '#ffc995', '#ffe3a6'],
  ['Noon', '#358eaa', '#d4eee0', '#fff6bc'],
  ['Dusk', '#3b375f', '#f59375', '#ffc38a'],
  ['Night', '#101b38', '#4b6b82', '#e1edeb'],
];

export function blendColor(a, b, amount) {
  const channel = (hex, index) => parseInt(hex.slice(index, index + 2), 16);
  return 'rgb(' + [1, 3, 5].map(i => Math.round(mix(channel(a, i), channel(b, i), amount))).join(',') + ')';
}

export function daylight(elapsed) {
  const phase = clamp(elapsed / DAY_LENGTH * 4, 0, 3.999);
  const index = Math.floor(phase);
  const next = light[Math.min(3, index + 1)];
  const [name, zenith, horizon, sun] = light[index];
  const turn = Math.max(0, (phase % 1 - 0.56) / 0.44);
  return {
    index, name, phase,
    zenith: blendColor(zenith, next[1], turn),
    horizon: blendColor(horizon, next[2], turn),
    sun: blendColor(sun, next[3], turn),
    remaining: Math.ceil(Math.max(0, DAY_LENGTH - elapsed)),
  };
}

export function seededRandom(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
