import { CAMPAIGN_STAGES, ACT_TWO_STAGE, actOf, BULLET_CAP, ACT_TWO_BULLET_CAP } from './sim/constants.js';
import { core } from './sim/core.js';
import { tempo } from './sim/tempo.js';
import { reserves } from './sim/reserves.js';
import { patrols } from './sim/patrols.js';
import { waters } from './sim/waters.js';
import { medals } from './sim/medals.js';
import { player, SHIP_IDS, SHIP_DEFS } from './sim/player.js';
import { arsenal, overpowerGrowth } from './sim/arsenal.js';
import { pickups } from './sim/pickups.js';
import { projectiles } from './sim/projectiles.js';
import { hazards } from './sim/hazards.js';
import { collisions } from './sim/collisions.js';
import { kills } from './sim/kills.js';
import { enemies } from './sim/enemies.js';
import { threat } from './sim/threat.js';
import { stages, STAGE_BEATS } from './sim/stages.js';
import { actOne } from './sim/act-one.js';
import { sectorFour } from './sim/sector4.js';
import { sectorFive } from './sim/sector5.js';
import { sectorSix } from './sim/sector6.js';
import { bossFrame } from './sim/bosses/frame.js';
import { vesper } from './sim/bosses/vesper.js';
import { aurelia } from './sim/bosses/aurelia.js';
import { crown } from './sim/bosses/crown.js';
import { leviathan } from './sim/bosses/leviathan.js';
import { halcyon } from './sim/bosses/halcyon.js';
import { sovereign } from './sim/bosses/sovereign.js';

export { CAMPAIGN_STAGES, ACT_TWO_STAGE, ACT_TWO_BULLET_CAP, actOf, overpowerGrowth, SHIP_IDS, SHIP_DEFS, STAGE_BEATS };

export class Game {
  constructor() {
    this.width = 540;
    this.height = 900;
    this.best = 0;
    this.steady = false;
    this.shipId = 'kestrel';
    this.reset();
  }
  get highScore() {
    return this.best;
  }
  get act() {
    return actOf(this.stage);
  }
  get bestScore() {
    return this.best;
  }
  get progress() {
    return this.boss ? Math.max(0, 1 - this.boss.hp / this.boss.maxHp) : Math.min(1, this.stageTime / this.stageGoal[this.stage]);
  }
  get bulletCap() {
    return this.stage >= ACT_TWO_STAGE ? ACT_TWO_BULLET_CAP : BULLET_CAP;
  }
}
Object.assign(
  Game.prototype,
  core,
  tempo,
  reserves,
  patrols,
  waters,
  medals,
  player,
  arsenal,
  pickups,
  projectiles,
  hazards,
  collisions,
  kills,
  enemies,
  threat,
  stages,
  actOne,
  sectorFour,
  sectorFive,
  sectorSix,
  bossFrame,
  vesper,
  aurelia,
  crown,
  leviathan,
  halcyon,
  sovereign,
);
export default Game;
