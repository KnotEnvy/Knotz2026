export const UNITS = {
  base: 0,
  play: 1,
  sector1: 2,
  sector2: 3,
  sector3: 2,
  sector4: 3,
  sector5: 2,
  sector6: 3,
  title: 4,
  route: 5,
  act: 6,
  ending: 6,
};

const RULES = [
  [/^title\/ending/, 'ending'], [/^title\/interlude/, 'act'], [/^title\//, 'title'], [/^ui\/chart_route/, 'route'],
  [/^ui\/(?:chart|place)_sector(\d)/, 'sector$1'], [/^ui\//, 'base'], [/^fx\/bullet(\d)_\w+$/, 'sector$1'], [/^fx\/capsule$/, 'sector6'], [/^enemies\/(angler\w*|heron|giant\w*|postman\w*)$/, 'sector1'], [/^enemies\/interceptor_downed$/, 'sector4'], [/^enemies\/(\w+_downed_forge|sky_ace_downed|box_bomber_far)$/, 'sector5'], [/^enemies\/\w+_downed$/, 'sector1'], [/^enemies\/(\w+_harbour|crane_\w+)$/, 'sector2'], [/^enemies\/(\w+_crown|sleeper\w*)$/, 'sector3'],
  [/^enemies\/(cruiser|destroyer|periscope\w*|scavenger|heron_monsoon|tug\w*|duckling|line_monsoon)$/, 'sector4'], [/^enemies\/(foundry_\w+|box_bomber|puffer\w*|heron_forge|balloonist\w*)$/, 'sector5'],
  [/^enemies\/(station\w*|echo_\w+|mirror_\w+|satellite|tether|heron_mirror|copycat\w*)$/, 'sector6'], [/^aircraft\/shade_/, 'sector6'], [/^bosses\/vesper/, 'sector1'], [/^bosses\/aurelia/, 'sector2'],
  [/^bosses\/crown/, 'sector3'], [/^bosses\/leviathan/, 'sector4'], [/^bosses\/halcyon/, 'sector5'], [/^bosses\/sovereign/, 'sector6'],
];
const OWN = {
  sector1: ['sea_marks', 'sea_net', 'sea_lace', 'sea_leaf', 'sea_wash', 'homeship', 'homeship_crew', 'folk1'],
  sector2: ['trolley', 'harbour_marks', 'harbour_leaf', 'harbour_lace', 'folk2'],
  sector3: ['beacon_fire', 'crown_bridge', 'wreck_bow', 'wreck_stern', 'jelly_small', 'jelly', 'jelly_large', 'folk3'],
  sector4: ['sea_fire', 'sea_fire_small', 'pall', 'typhoon_leaf', 'typhoon_lace', 'typhoon_marks', 'folk4'],
  sector5: ['cloudscape', 'cloud_bank', 'far_sea', 'far_ship', 'wisp', 'steam', 'thunder', 'slag', 'gas_flare', 'folk5'],
  sector6: ['night_earth', 'orbit_weather', 'orbit_aurora', 'orbit_limb', 'debris_far', 'debris_mid', 'debris_near', 'folk6'],
};

export function grouping(layouts) {
  const homes = new Map(),
    at = (name, group) => {
      if (!homes.has(name)) homes.set(name, new Set());
      homes.get(name).add(group);
    };
  for (const { name, plan } of layouts)
    for (const s of [...plan.pieces.map(p => p.chunk), ...(plan.life || []).map(e => e.sprite)]) at('world/' + s, name.split('/')[1]);
  for (const [group, names] of Object.entries(OWN)) for (const name of names) at('world/' + name, group);
  return name => {
    const own = homes.get(name);
    if (own) return own.size === 1 ? [...own][0] : 'play';
    const rule = RULES.find(([test]) => test.test(name));
    return rule ? rule[0].exec(name)[0].replace(rule[0], rule[1]) : 'play';
  };
}
