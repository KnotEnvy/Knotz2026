export const AIRCRAFT = { kestrel: 'title/hero_kestrel', manta: 'title/slot_manta', wraith: 'title/slot_wraith' };
export const FLAGSHIPS = ['vesper', 'aurelia', 'crown', 'leviathan', 'halcyon', 'sovereign'];
export const CARD_LAYERS = ['sky', 'storm', 'rain', 'fleet', 'sea', 'glow', 'scud'];

export const NINES = {
  key: ['ui/button', ['rest', 'focus', 'pressed']],
  paper: ['ui/panel_paper'],
  chart: ['ui/panel_chart'],
  tag: ['ui/panel_tag'],
  track: ['ui/slider_track'],
};
export const TILES = {
  rule: ['ui/divider', ['pencil', 'double', 'route']],
  fill: ['ui/slider_fill'],
};
export const SPRITES = {
  pip: ['ui/pip', ['full', 'empty']],
  ribbon: ['ui/ribbon', ['gold', 'teal', 'paper', 'hot']],
  knob: ['ui/slider_knob', ['rest', 'focus']],
  switch: ['ui/toggle', ['off', 'on', 'off_focus', 'on_focus']],
  stamp: ['ui/stamp', ['cleared', 'lost', 'new_record', 'paused']],
  grade: ['ui/stamp_grade', ['grade_s', 'grade_a', 'grade_b', 'grade_c', 'grade_d']],
  clip: ['ui/clip'],
  pad: ['ui/pad', ['a', 'b', 'x', 'stick', 'lb', 'menu']],
  logo: ['ui/logo_compact', ['dark']],
  'arms-kestrel': ['ui/arms_kestrel', ['guns', 'signature', 'special']],
  'arms-manta': ['ui/arms_manta', ['guns', 'signature', 'special']],
  'arms-wraith': ['ui/arms_wraith', ['guns', 'signature', 'special']],
  'figure-flying': ['ui/figure_flying'],
  'figure-wake': ['ui/figure_wake'],
  'pickup-power': ['fx/pickup_power#glow'],
  'pickup-escort': ['fx/pickup_escort#glow'],
  'pickup-sidewinder': ['fx/pickup_sidewinder#glow'],
  'pickup-signature': ['fx/pickup_signature#glow'],
  'pickup-shield': ['fx/pickup_shield#glow'],
  'pickup-reflector': ['fx/pickup_reflector#glow'],
};

const aircraft = Object.keys(AIRCRAFT);
export const INTERFACE_ART = [
  ...[NINES, TILES, SPRITES].flatMap(group => Object.values(group)).map(([name]) => name),
  ...[...aircraft, ...FLAGSHIPS].map(id => 'ui/badge_' + id),
  ...aircraft.map(id => 'title/plate_' + id),
  ...Object.values(AIRCRAFT).flatMap(name => [name + '#hull', name + '#glow']),
  ...CARD_LAYERS.map(layer => 'title/scene#' + layer),
  'ui/hud_touch',
  'ui/cursor',
  'ui/badge_focus',
  'ui/logo',
  'ui/icon',
  'ui/icon_small',
];
