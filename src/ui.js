const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export class HUD {
  constructor() {
    this.time = 0;
    this.banner = "";
    this.bannerTime = 0;
    this.bannerSequenced = false;
    this.deferSequencedBanners = true;
    this.encounterName = "";
    this.encounterTime = 0;
    this.lastMode = "";
    this.hi = 0;
    this.saveClock = 0;
    this.wakePulse = 0;
    this.wakeConverted = 0;
    this.wakeConvertTime = 0;
    this.scatterTime=0;this.recoverTime=0;this.recovered=0;this.recoveredType=null;
    try { this.hi = Number(localStorage.getItem("2026-high-score")) || 0; } catch (_) {}
  }

  saveHighScore(score = this.hi) {
    this.hi = Math.max(this.hi, Number(score) || 0);
    try {
      this.hi = Math.max(this.hi, Number(localStorage.getItem("2026-high-score")) || 0);
      localStorage.setItem("2026-high-score", String(this.hi));
    } catch (_) {}
    this.saveClock = 0;
  }

  update(game, dt = 1 / 60) {
    if (!game) return;
    this.time += clamp(Number(dt) || 1 / 60, 0, 0.1);
    this.saveClock += clamp(Number(dt) || 1 / 60, 0, 0.1);
    const score = Math.max(0, Math.floor(Number(game.score) || 0));
    if (!game.practiceStage && score > this.hi) this.hi = score;
    if (!game.practiceStage && this.saveClock > 2.5 && this.hi > 0) {
      this.saveHighScore();
    }
    if (game.mode !== this.lastMode) {
      this.lastMode = game.mode;
      if (game.mode === "playing" && game.stage && Number(game.stageTime || 0) < 3) {
        this.banner = "SECTOR " + String(game.stage).padStart(2, "0");
        this.bannerTime = 2.3; this.bannerSequenced = true;
      }
    }
    this.scatterTime=Math.max(0,this.scatterTime-dt);this.recoverTime=Math.max(0,this.recoverTime-dt);
    this.seenArsenalEvents ||= new WeakSet();
    for (const event of game.events || []) {
      if(!event)continue;
      const freshBatch=!this.seenArsenalEvents.has(event);
      this.seenArsenalEvents.add(event);
      if(freshBatch&&event.type==='arsenalScatter'){this.scatterTime=2;this.recovered=0;this.recoveredType=null;}
      if(freshBatch&&event.type==='salvageRecover'){this.scatterTime=0;this.recoverTime=.7;this.recovered+=Math.max(1,Number(event.amount)||1);this.recoveredType=event.value;}

      if (["stage", "bossEnter", "bossPhase", "extend", "reactorOpen", "reactorBreak", "lanceLock", "lanceCancel", "bossGuard", "bossGuardEnd"].includes(event.type)) {
        this.bannerSequenced = event.type === "stage" || event.type === "bossEnter" || event.type === "bossPhase" || event.type === "extend";
      }
      if(freshBatch&&event.type==='squadronBonus'){this.banner='SQUADRON BONUS!';this.bannerTime=1.5;this.bannerSequenced=false;}
      if (event.type === "stage" && Number(game.stageTime || 0) < 3) {
        this.banner = "SECTOR " + String(game.stage || 1).padStart(2, "0");
        this.bannerTime = 2.6;
      } else if (event.type === "bossEnter" && Number(game.boss?.age || 0) < 3) {
        this.banner = "HOSTILE FLAGSHIP";
        this.bannerTime = 2.3;
      } else if (event.type === "bossDown") {
        if (!this.bannerSequenced) this.bannerTime = 0;
      } else if (event.type === "bossPhase") {
        this.banner = "PATTERN SHIFT";
        this.bannerTime = 1.2;
      } else if(event.type==='reactorOpen'){
        this.banner=event.value<0?'LEFT REACTOR / BREAK FOR COVER':'RIGHT REACTOR / CUT SPIRAL';this.bannerTime=2.3;
      } else if(event.type==='reactorBreak'){
        this.banner=event.value<0?'LEFT COVER / 3.2s':'RIGHT SPIRAL OFFLINE';this.bannerTime=2;
      } else if(event.type==='lanceLock'){
        this.banner='LANCE LOCKED / LEAVE THE LANE';this.bannerTime=.85;
      } else if(event.type==='lanceCancel'){
        this.banner='LANCE VENTED';this.bannerTime=1;
      } else if (event.type === "bossGuard") {
        this.banner = "ARMOR CYCLING";
        this.bannerTime = 1.1;
      } else if (event.type === "bossGuardEnd") {
        this.banner = "ARMOR EXPOSED";
        this.bannerTime = 1.0;
      } else if (event.type === "lane") {
        const from = Number(event.x) || 270, to = Number(event.value) || 270;
        this.encounterName = to < from ? "CORRIDOR LEFT" : "CORRIDOR RIGHT";
        this.encounterTime = 1.9;
      } else if (event.type === "wave") {
        const names = { cross: "CROSSCURRENT", pincer: "PINCER", relay: "RELAY STRIKE", curtain: "STORM CURTAIN" };
        if (names[event.value]) { this.encounterName = names[event.value]; this.encounterTime = 1.65; }
      } else if (event.type === "extend") {
        this.banner = "SCORE EXTEND";
        this.bannerTime = 2.2;
      } else if (event.type === "wakeRoll") {
        this.wakePulse = 1;
        this.wakeConverted = 0;
      } else if (event.type === "wakeConvert") {
        this.wakePulse = Math.max(this.wakePulse, 0.55);
        this.wakeConvertTime = 1.1;
        this.wakeConverted += Math.max(1, Number(event.value) || 1);
      }
    }
    this.bannerTime = Math.max(0, this.bannerTime - (Number(dt) || 1 / 60));
    this.encounterTime = Math.max(0, this.encounterTime - (Number(dt) || 1 / 60));
    this.wakePulse = Math.max(0, this.wakePulse - (Number(dt) || 1 / 60) * 1.3);
    this.wakeConvertTime = Math.max(0, this.wakeConvertTime - (Number(dt) || 1 / 60));

    if (this.compact && typeof document !== 'undefined') {
      const host = document.getElementById('mobileBossRow');
      if (host && !this.mobileTurrets) {
        this.mobileTurrets = document.createElement('span');
        this.mobileTurrets.style.cssText = 'float:right;letter-spacing:3px;font-size:10px;line-height:inherit';
        this.mobileTurrets.setAttribute('role','img');
        host.insertBefore(this.mobileTurrets, document.getElementById('mobileBoss'));
      }
      if (this.mobileTurrets) {
        const b = game.boss, show = (b?.name === 'LEVIATHAN'||b?.name==='HALCYON') && b.phase === 1;
        this.mobileTurrets.hidden = !show;
        if (show) {
          const states = (b.name==='HALCYON'?b.bays||[]:b.turrets||[]).map(id => (game.enemies || []).some(e => e.id === id && !e.dead && e.hp > 0));
          const key = states.join('/');
          if (this.mobileTurrets.dataset.key !== key) {
            this.mobileTurrets.dataset.key = key;
            this.mobileTurrets.innerHTML = states.map(live => '<i style="font-style:normal;color:' + (live ? '#ffd98b' : '#526468') + '">▰</i>').join('');
            this.mobileTurrets.setAttribute('aria-label', states.filter(Boolean).length + (b.name==='HALCYON'?' launch bays remaining':' deck turrets remaining'));
          }
        }
      }
    }
    this.salvageCount=0;
    for(const item of game.pickups||[])if(item.salvage&&!item.dead)this.salvageCount++;
  }
}
