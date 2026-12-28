import { CAMPAIGN_STAGES, ACT_TWO_STAGE, actOf, BULLET_CAP, ACT_TWO_BULLET_CAP } from './sim/constants.js';
import { core } from './sim/core.js';
import { tempo } from './sim/tempo.js';
import { dread } from './sim/dread.js';
import { reserves } from './sim/reserves.js';
import { rings } from './sim/rings.js';
import { waters } from './sim/waters.js';
import { medals } from './sim/medals.js';
import { player, SHIP_IDS } from './sim/player.js';
import { arsenal, overpowerGrowth } from './sim/arsenal.js';
import { escorts } from './sim/escorts.js';
import { pickups } from './sim/pickups.js';
import { projectiles } from './sim/projectiles.js';
import { hazards } from './sim/hazards.js';
import { collisions } from './sim/collisions.js';
import { hits } from './sim/hits.js';
import { defence } from './sim/defence.js';
import { kills } from './sim/kills.js';
import { fates } from './sim/fates.js';
import { enemies } from './sim/enemies.js';
import { threat } from './sim/threat.js';
import { stages, STAGE_BEATS } from './sim/stages.js';
import { actOne } from './sim/act-one.js';
import { waves } from './sim/waves.js';
import { lanes } from './sim/lanes.js';
import { midBoss } from './sim/mid-boss.js';
import { mercy } from './sim/mercy.js';
import { squadrons } from './sim/squadrons.js';
import { scavengers } from './sim/scavengers.js';
import { sectorFour } from './sim/sector4.js';
import { sectorFive } from './sim/sector5.js';
import { echoes } from './sim/echoes.js';
import { shades } from './sim/shades.js';
import { satellites } from './sim/satellites.js';
import { sectorSix } from './sim/sector6.js';
import { bossFrame } from './sim/bosses/frame.js';
import { vesper } from './sim/bosses/vesper.js';
import { aurelia } from './sim/bosses/aurelia.js';
import { crown } from './sim/bosses/crown.js';
import { leviathan } from './sim/bosses/leviathan.js';
import { halcyon } from './sim/bosses/halcyon.js';
import { sovereign } from './sim/bosses/sovereign.js';
import { boats } from './sim/boats.js';
import { strays } from './sim/strays.js';
import { herons } from './sim/herons.js';
import { giants } from './sim/giant.js';
import { hunters } from './sim/hunters.js';
import { castOne } from './sim/cast-one.js';
import { castTwo } from './sim/cast-two.js';
import { tally } from './sim/tally.js';
import { takeoff } from './sim/takeoff.js';

export { CAMPAIGN_STAGES, ACT_TWO_STAGE, ACT_TWO_BULLET_CAP, actOf, overpowerGrowth, SHIP_IDS, STAGE_BEATS };

export class Game {
  constructor() {
    this.width = 540;
    this.height = 900;
    this.best = 0;
    this.steady = false;
    this.shipId = 'kestrel';
    this.reset();
  }
  get progress() {
    return this.boss ? Math.max(0, 1 - this.boss.hp / this.boss.maxHp) : Math.max(0, Math.min(1, this.stageTime / this.stageGoal[this.stage]));
  }
  get bulletCap() {
    return this.stage >= ACT_TWO_STAGE ? ACT_TWO_BULLET_CAP : BULLET_CAP;
  }
}
Object.assign(
  Game.prototype,
  core,
  tempo,
  dread,
  reserves,
  rings,
  waters,
  medals,
  player,
  arsenal,
  escorts,
  pickups,
  projectiles,
  hazards,
  collisions,
  hits,
  defence,
  kills,
  fates,
  enemies,
  threat,
  stages,
  actOne,
  waves,
  lanes,
  midBoss,
  mercy,
  squadrons,
  scavengers,
  sectorFour,
  sectorFive,
  echoes,
  shades,
  satellites,
  sectorSix,
  bossFrame,
  vesper,
  aurelia,
  crown,
  leviathan,
  halcyon,
  sovereign,
  boats,
  strays,
  herons,
  giants,
  hunters,
  castOne,
  castTwo,
  tally,
  takeoff,
);
