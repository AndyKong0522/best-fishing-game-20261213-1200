export const WIDTH = 960;
export const HEIGHT = 410;
export const WATER = 154;
export const DAY_LENGTH = 360;
export const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
export const mix = (a, b, amount) => a + (b - a) * amount;

export const rods = [
  { name: 'Alder Cane', cost: 0, reach: 530, strength: 1 },
  { name: 'Braided Ash', cost: 65, reach: 660, strength: 1.24 },
  { name: 'Copper Spine', cost: 145, reach: 755, strength: 1.48 },
];
export const lures = [
  { name: 'Foil Moth', cost: 0, depth: 1.1, kind: 'flash' },
  { name: 'Sedge Spinner', cost: 27, depth: 2.2, kind: 'spin' },
  { name: 'Cinder Jig', cost: 70, depth: 4.8, kind: 'glow' },
];
