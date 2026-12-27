const actors = new Map();
const effects = new Map();
const sectors = new Map();
const deaths = new Map();

export function actor(types, draw) {
  for (const type of [].concat(types)) actors.set(type, draw);
}
export function effect(types, play) {
  for (const type of [].concat(types)) {
    if (!effects.has(type)) effects.set(type, []);
    effects.get(type).push(play);
  }
}
export function death(types, play) {
  for (const type of [].concat(types)) deaths.set(type, play);
}
export function sector(stage, definition) {
  sectors.set(stage, definition);
}
export const actorFor = key => actors.get(key);
export const effectsFor = type => effects.get(type);
export const deathFor = type => deaths.get(type);
export const sectorFor = stage => sectors.get(stage) || sectors.get(1);
export const allSectors = () => [...sectors.values()];
