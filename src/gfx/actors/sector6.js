import { art } from '../core/atlas.js';
import { LIT, WHITE, color } from '../core/batch.js';
import { actor } from '../registry.js';
import { fly, heading, hot, mounted } from './common.js';

const ECHO = Object.fromEntries(['kestrel', 'manta', 'wraith'].map(ship => [ship, art('enemies/echo-' + ship, 40, 44)]));
const ESCORT = Object.fromEntries(['kestrel', 'manta', 'wraith'].map(ship => [ship, art('enemies/mirror-' + ship, 40, 36)]));
const SATELLITE = art('enemies/satellite', 48, 30);
const STATION = art('enemies/station', 176, 74);
const TURRETS = Object.fromEntries(['mix', 'shard', 'void'].map(gun => [gun, art('enemies/station-turret-' + gun, 'dev/turret')]));
const TETHER = art('enemies/tether', 14, 14);
const LINE = color('#8ce8ff');

actor('echo', (e, view) => { const s = ECHO[e.ship] || ECHO.kestrel; fly(s, s.length >= 16 ? s.dir(heading(e, view.game)) : 0, e, view, { flags: LIT }); });
actor('mirrorEscort', (e, view) => fly(ESCORT[e.style] || ESCORT.kestrel, 0, e, view));
actor('satellite', (e, view) => fly(SATELLITE, 0, e, view));
actor('station', (e, view) => fly(STATION, 0, e, view));
actor('stationTurret', (e, view) => { const at = mounted(e, view), gun = TURRETS[e.gun] || TURRETS.mix; view.air.sprite(gun, gun.dir(e.aim + Math.PI / 2), at.x, at.y, LIT, WHITE, hot(e)); });
actor('tether', (e, view) => { view.shots.line(e.x / 2, e.y / 2, (e.tx ?? e.x) / 2, (e.ty ?? e.y) / 2, LINE, 1); fly(TETHER, 0, e, view); });
