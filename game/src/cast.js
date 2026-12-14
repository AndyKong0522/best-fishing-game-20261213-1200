import { WATER, clamp, mix } from './config.js';
import { advanceFish } from './fish.js';

export function castTarget(pointer, power, rod) {
  const maxX = 245 + rod.reach * mix(.45, 1, power);
  return { x: clamp(pointer.x, 360, Math.min(905, maxX)), y: clamp(pointer.y, WATER + 40, 353) };
}

export function launchCast(pointer, power, rod, lure) {
  const target = castTarget(pointer, power, rod);
  return { ...target, power, depth: lure.depth, sink: .12, air: .46, age: 0, bite: 0,
    lastSearch: 1.25, visitor: null, retrieving: false };
}

export function updateCast(cast, dt, depthDelta, retrieve, spot, pickFish) {
  if (cast.air > 0) {
    cast.air -= dt;
    return cast.air <= 0 ? 'splash' : '';
  }
  cast.age += dt;
  cast.depth = clamp(cast.depth + depthDelta, .3, spot.depth);
  cast.sink = mix(cast.sink, cast.depth, 1 - Math.exp(-dt * 2.2));
  if (cast.bite > 0) {
    cast.bite -= dt;
    return cast.bite <= 0 ? 'missed' : '';
  }
  cast.retrieving = retrieve;
  if (retrieve) {
    cast.x -= dt * (cast.inspect > 1 ? 20 : 28);
    cast.y = Math.min(365, cast.y + dt * 8);
    if (cast.x <= 335) return 'retrieved';
  }
  if (advanceFish(cast, dt, pickFish)) {
    cast.bite = 1.49 - cast.visitor.kind.wary * .45;
    return 'bite';
  }
  return '';
}
