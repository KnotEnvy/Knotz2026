export const MANIFEST = {
 "sync": {
  "at": 0.06,
  "length": 0.012,
  "start": 0.12
 },
 "files": {
  "music-title-air": {
   "channels": 2,
   "seconds": 65.75,
   "bytes": 925248
  },
  "music-title-pulse": {
   "channels": 2,
   "seconds": 65.75,
   "bytes": 927912
  },
  "music-sector1-base": {
   "channels": 2,
   "seconds": 79.85,
   "bytes": 1259496
  },
  "music-sector1-drive": {
   "channels": 2,
   "seconds": 79.85,
   "bytes": 1282824
  },
  "music-sector1-lead": {
   "channels": 2,
   "seconds": 79.85,
   "bytes": 1174296
  },
  "music-vesper": {
   "channels": 2,
   "seconds": 81.4,
   "bytes": 1567392
  },
  "music-warning": {
   "channels": 2,
   "seconds": 4.05,
   "bytes": 82152
  },
  "music-clear": {
   "channels": 2,
   "seconds": 6.05,
   "bytes": 98880
  },
  "music-victory": {
   "channels": 2,
   "seconds": 11.25,
   "bytes": 196512
  },
  "music-gameover": {
   "channels": 2,
   "seconds": 14.85,
   "bytes": 235080
  },
  "music-phase": {
   "channels": 2,
   "seconds": 2.95,
   "bytes": 50688
  },
  "sfx-ui": {
   "channels": 1,
   "seconds": 4.4,
   "bytes": 46512
  },
  "sfx-ui-wide": {
   "channels": 2,
   "seconds": 2.53,
   "bytes": 44736
  },
  "sfx-wide": {
   "channels": 2,
   "seconds": 55.0167,
   "bytes": 1062600
  },
  "sfx-combat": {
   "channels": 1,
   "seconds": 88.4033,
   "bytes": 954672
  },
  "amb-reef": {
   "channels": 2,
   "seconds": 24.72,
   "bytes": 370800
  },
  "amb-engine": {
   "channels": 2,
   "seconds": 6.72,
   "bytes": 94176
  }
 },
 "music": {
  "title": {
   "bpm": 100,
   "beatsPerBar": 4,
   "files": {
    "air": "music-title-air",
    "pulse": "music-title-pulse"
   },
   "sections": {
    "dawn": {
     "at": 0.12,
     "bars": 8,
     "seconds": 19.2,
     "full": 21.8
    },
    "voyage": {
     "at": 21.97,
     "bars": 8,
     "seconds": 19.2,
     "full": 21.8
    },
    "horizon": {
     "at": 43.82,
     "bars": 8,
     "seconds": 19.2,
     "full": 21.8
    }
   },
   "order": [
    "dawn",
    "voyage",
    "horizon" ],
   "loop": "dawn"
  },
  "sector1": {
   "bpm": 150,
   "beatsPerBar": 4,
   "files": {
    "base": "music-sector1-base",
    "drive": "music-sector1-drive",
    "lead": "music-sector1-lead"
   },
   "sections": {
    "intro": {
     "at": 0.12,
     "bars": 4,
     "seconds": 6.4,
     "full": 8.2
    },
    "verse": {
     "at": 8.37,
     "bars": 8,
     "seconds": 12.8,
     "full": 14.6
    },
    "verse2": {
     "at": 23.02,
     "bars": 8,
     "seconds": 12.8,
     "full": 14.6
    },
    "chorus": {
     "at": 37.67,
     "bars": 16,
     "seconds": 25.6,
     "full": 27.4
    },
    "reef": {
     "at": 65.12,
     "bars": 8,
     "seconds": 12.8,
     "full": 14.6
    }
   },
   "order": [
    "intro",
    "verse",
    "verse2",
    "chorus",
    "reef" ],
   "loop": "verse"
  },
  "vesper": {
   "bpm": 160,
   "beatsPerBar": 4,
   "files": {
    "full": "music-vesper"
   },
   "sections": {
    "enter": {
     "at": 0.12,
     "bars": 2,
     "seconds": 3,
     "full": 4.5
    },
    "hunt": {
     "at": 4.67,
     "bars": 16,
     "seconds": 24,
     "full": 25.5
    },
    "siege": {
     "at": 30.22,
     "bars": 16,
     "seconds": 24,
     "full": 25.5
    },
    "fury": {
     "at": 55.77,
     "bars": 16,
     "seconds": 24,
     "full": 25.5
    }
   },
   "order": [
    "enter",
    "hunt" ],
   "loop": "hunt",
   "phases": {
    "1": "hunt",
    "2": "siege",
    "3": "fury"
   }
  },
  "warning": {
   "bpm": 150,
   "beatsPerBar": 4,
   "files": {
    "full": "music-warning"
   },
   "sections": {
    "all": {
     "at": 0.12,
     "bars": 2,
     "seconds": 3.2,
     "full": 3.8
    }
   },
   "order": [
    "all" ],
   "loop": null
  },
  "clear": {
   "bpm": 150,
   "beatsPerBar": 4,
   "files": {
    "full": "music-clear"
   },
   "sections": {
    "all": {
     "at": 0.12,
     "bars": 2,
     "seconds": 3.2,
     "full": 5.8
    }
   },
   "order": [
    "all" ],
   "loop": null
  },
  "victory": {
   "bpm": 150,
   "beatsPerBar": 4,
   "files": {
    "full": "music-victory"
   },
   "sections": {
    "all": {
     "at": 0.12,
     "bars": 5,
     "seconds": 8,
     "full": 11
    }
   },
   "order": [
    "all" ],
   "loop": null
  },
  "gameover": {
   "bpm": 80,
   "beatsPerBar": 4,
   "files": {
    "full": "music-gameover"
   },
   "sections": {
    "all": {
     "at": 0.12,
     "bars": 4,
     "seconds": 12,
     "full": 14.6
    }
   },
   "order": [
    "all" ],
   "loop": null
  },
  "phase": {
   "bpm": 160,
   "beatsPerBar": 4,
   "files": {
    "full": "music-phase"
   },
   "sections": {
    "all": {
     "at": 0.12,
     "bars": 1,
     "seconds": 1.5,
     "full": 2.7
    }
   },
   "order": [
    "all" ],
   "loop": null
  }
 },
 "cues": {
  "ui.focus": {
   "file": "sfx-ui",
   "takes": [
    [ 0.12, 0.12, 18.16 ] ]
  },
  "ui.tick": {
   "file": "sfx-ui",
   "takes": [
    [ 0.27, 0.1, 20.63 ] ]
  },
  "ui.select": {
   "file": "sfx-ui",
   "takes": [
    [ 0.4, 0.32, 11.15 ] ]
  },
  "ui.confirm": {
   "file": "sfx-ui",
   "takes": [
    [ 0.75, 0.7, 11.08 ] ]
  },
  "ui.back": {
   "file": "sfx-ui",
   "takes": [
    [ 1.48, 0.4, 11.8 ] ]
  },
  "ui.pause": {
   "file": "sfx-ui",
   "takes": [
    [ 1.913333, 0.6, 9.41 ] ]
  },
  "ui.resume": {
   "file": "sfx-ui",
   "takes": [
    [ 2.543333, 0.55, 12.85 ] ]
  },
  "ui.open": {
   "file": "sfx-ui",
   "takes": [
    [ 3.126667, 0.4, 13.67 ] ]
  },
  "ui.close": {
   "file": "sfx-ui",
   "takes": [
    [ 3.56, 0.35, 15.16 ] ]
  },
  "ui.skip": {
   "file": "sfx-ui",
   "takes": [
    [ 3.94, 0.35, 10.37 ] ]
  },
  "ui.launch": {
   "file": "sfx-ui-wide",
   "takes": [
    [ 0.12, 2.3, 7.58 ] ]
  },
  "alert.boss": {
   "file": "sfx-wide",
   "takes": [
    [ 0.12, 3.15, 6.94 ] ]
  },
  "beam.fire": {
   "file": "sfx-wide",
   "takes": [
    [ 3.3, 1.1, 6.72 ],
    [ 4.433333, 1.1, 7.45 ] ]
  },
  "boss.enter": {
   "file": "sfx-wide",
   "takes": [
    [ 5.566667, 3.4, 8.03 ] ]
  },
  "boss.phase": {
   "file": "sfx-wide",
   "takes": [
    [ 8.996667, 2, 6.38 ] ]
  },
  "boom.large": {
   "file": "sfx-wide",
   "takes": [
    [ 11.026667, 1.8, 10.64 ],
    [ 12.856667, 1.8, 8.25 ],
    [ 14.686667, 1.8, 9.24 ],
    [ 16.516667, 1.8, 8.8 ] ]
  },
  "boom.huge": {
   "file": "sfx-wide",
   "takes": [
    [ 18.346667, 2.8, 8.13 ],
    [ 21.176667, 2.8, 10.23 ] ]
  },
  "boom.boss": {
   "file": "sfx-wide",
   "takes": [
    [ 24.006667, 5.2, 8.63 ] ]
  },
  "water.large": {
   "file": "sfx-wide",
   "takes": [
    [ 29.24, 1.555, 8.81 ],
    [ 30.826667, 1.555, 8.13 ],
    [ 32.413333, 1.555, 9.16 ] ]
  },
  "squadron": {
   "file": "sfx-wide",
   "takes": [
    [ 34, 1.1, 11.24 ] ]
  },
  "extend": {
   "file": "sfx-wide",
   "takes": [
    [ 35.133333, 1.9, 10.35 ] ]
  },
  "scatter": {
   "file": "sfx-wide",
   "takes": [
    [ 37.063333, 1.1, 10.15 ] ]
  },
  "roll.wake": {
   "file": "sfx-wide",
   "takes": [
    [ 38.196667, 0.95, 7.41 ],
    [ 39.176667, 0.95, 6.45 ] ]
  },
  "bomb.nova": {
   "file": "sfx-wide",
   "takes": [
    [ 40.156667, 3, 8.33 ] ]
  },
  "bomb.barrier": {
   "file": "sfx-wide",
   "takes": [
    [ 43.186667, 2.6, 7.25 ] ]
  },
  "bomb.storm": {
   "file": "sfx-wide",
   "takes": [
    [ 45.816667, 3, 7.55 ] ]
  },
  "player.hit": {
   "file": "sfx-wide",
   "takes": [
    [ 48.846667, 1.5, 8.78 ],
    [ 50.376667, 1.5, 7.66 ] ]
  },
  "player.lost": {
   "file": "sfx-wide",
   "takes": [
    [ 51.906667, 3, 7.57 ] ]
  },
  "alert.lane": {
   "file": "sfx-combat",
   "takes": [
    [ 0.12, 0.62, 10.76 ] ]
  },
  "alert.flank": {
   "file": "sfx-combat",
   "takes": [
    [ 0.77, 0.38, 10.7 ] ]
  },
  "alert.lock": {
   "file": "sfx-combat",
   "takes": [
    [ 1.183333, 0.86, 6.47 ] ]
  },
  "alert.charge": {
   "file": "sfx-combat",
   "takes": [
    [ 2.073333, 1, 7.22 ] ]
  },
  "flyby.light": {
   "file": "sfx-combat",
   "takes": [
    [ 3.103333, 1.05, 9.87 ],
    [ 4.183333, 1.05, 10.13 ],
    [ 5.263333, 1.05, 10 ],
    [ 6.343333, 1.05, 10.2 ] ]
  },
  "flyby.heavy": {
   "file": "sfx-combat",
   "takes": [
    [ 7.423333, 1.7, 10.95 ],
    [ 9.153333, 1.7, 12.22 ],
    [ 10.883333, 1.7, 10.93 ] ]
  },
  "boss.guard": {
   "file": "sfx-combat",
   "takes": [
    [ 12.613333, 0.8, 10.8 ] ]
  },
  "boss.open": {
   "file": "sfx-combat",
   "takes": [
    [ 13.446667, 0.8, 12.01 ] ]
  },
  "gun.kestrel": {
   "file": "sfx-combat",
   "takes": [
    [ 14.28, 0.14, 16.09 ],
    [ 14.453333, 0.14, 14.95 ],
    [ 14.626667, 0.14, 14.02 ],
    [ 14.8, 0.14, 15.95 ],
    [ 14.973333, 0.14, 14.37 ],
    [ 15.146667, 0.14, 15.95 ],
    [ 15.32, 0.14, 16.65 ],
    [ 15.493333, 0.14, 14.97 ] ]
  },
  "gun.kestrel.hi": {
   "file": "sfx-combat",
   "takes": [
    [ 15.666667, 0.17, 14.8 ],
    [ 15.866667, 0.17, 14.1 ],
    [ 16.066667, 0.17, 14.28 ],
    [ 16.266667, 0.17, 14.86 ],
    [ 16.466667, 0.17, 15.09 ],
    [ 16.666667, 0.17, 16.04 ],
    [ 16.866667, 0.17, 14.84 ],
    [ 17.066667, 0.17, 14.62 ] ]
  },
  "gun.manta": {
   "file": "sfx-combat",
   "takes": [
    [ 17.266667, 0.16, 15.39 ],
    [ 17.456667, 0.16, 13.25 ],
    [ 17.646667, 0.16, 15.18 ],
    [ 17.836667, 0.16, 15.35 ],
    [ 18.026667, 0.16, 15.52 ],
    [ 18.216667, 0.16, 15.21 ],
    [ 18.406667, 0.16, 14.28 ],
    [ 18.596667, 0.16, 16.98 ] ]
  },
  "gun.manta.hi": {
   "file": "sfx-combat",
   "takes": [
    [ 18.786667, 0.19, 16.17 ],
    [ 19.006667, 0.19, 13.76 ],
    [ 19.226667, 0.19, 14.36 ],
    [ 19.446667, 0.19, 15.24 ],
    [ 19.666667, 0.19, 14.12 ],
    [ 19.886667, 0.19, 15.43 ],
    [ 20.106667, 0.19, 14.06 ],
    [ 20.326667, 0.19, 13.7 ] ]
  },
  "gun.wraith": {
   "file": "sfx-combat",
   "takes": [
    [ 20.546667, 0.15, 15.52 ],
    [ 20.726667, 0.15, 15.14 ],
    [ 20.906667, 0.15, 15.9 ],
    [ 21.086667, 0.15, 16.29 ],
    [ 21.266667, 0.15, 14.21 ],
    [ 21.446667, 0.15, 14.24 ],
    [ 21.626667, 0.15, 14.59 ],
    [ 21.806667, 0.15, 15.04 ] ]
  },
  "gun.wraith.hi": {
   "file": "sfx-combat",
   "takes": [
    [ 21.986667, 0.18, 15.96 ],
    [ 22.196667, 0.18, 15.03 ],
    [ 22.406667, 0.18, 15.36 ],
    [ 22.616667, 0.18, 14.86 ],
    [ 22.826667, 0.18, 14.4 ],
    [ 23.036667, 0.18, 15.97 ],
    [ 23.246667, 0.18, 15.23 ],
    [ 23.456667, 0.18, 18.59 ] ]
  },
  "missile": {
   "file": "sfx-combat",
   "takes": [
    [ 23.666667, 0.62, 10.3 ],
    [ 24.316667, 0.62, 10.18 ],
    [ 24.966667, 0.62, 9.02 ],
    [ 25.616667, 0.62, 10.27 ] ]
  },
  "sidewinder": {
   "file": "sfx-combat",
   "takes": [
    [ 26.266667, 0.446396, 11.08 ],
    [ 26.743333, 0.446396, 10.27 ],
    [ 27.22, 0.446396, 10.21 ],
    [ 27.696667, 0.446396, 9.37 ] ]
  },
  "torpedo": {
   "file": "sfx-combat",
   "takes": [
    [ 28.173333, 0.85, 9.45 ],
    [ 29.053333, 0.85, 9.79 ],
    [ 29.933333, 0.85, 9.41 ] ]
  },
  "reflect": {
   "file": "sfx-combat",
   "takes": [
    [ 30.813333, 0.24, 13.51 ],
    [ 31.083333, 0.24, 14.87 ],
    [ 31.353333, 0.24, 11.9 ],
    [ 31.623333, 0.24, 14.42 ] ]
  },
  "intercept": {
   "file": "sfx-combat",
   "takes": [
    [ 31.893333, 0.24, 14.05 ],
    [ 32.163333, 0.24, 13.7 ],
    [ 32.433333, 0.24, 14.47 ],
    [ 32.703333, 0.24, 13.9 ],
    [ 32.973333, 0.24, 13.92 ] ]
  },
  "shot.small": {
   "file": "sfx-combat",
   "takes": [
    [ 33.243333, 0.24, 14.9 ],
    [ 33.513333, 0.24, 14.49 ],
    [ 33.783333, 0.24, 14.26 ],
    [ 34.053333, 0.24, 14.31 ],
    [ 34.323333, 0.24, 13.46 ] ]
  },
  "shot.fan": {
   "file": "sfx-combat",
   "takes": [
    [ 34.593333, 0.325, 13.61 ],
    [ 34.95, 0.325, 13.92 ],
    [ 35.306667, 0.325, 12.88 ],
    [ 35.663333, 0.325, 13.54 ] ]
  },
  "shot.fast": {
   "file": "sfx-combat",
   "takes": [
    [ 36.02, 0.23, 13.55 ],
    [ 36.28, 0.23, 13.61 ],
    [ 36.54, 0.23, 14.31 ],
    [ 36.8, 0.23, 12.34 ] ]
  },
  "shot.heavy": {
   "file": "sfx-combat",
   "takes": [
    [ 37.06, 0.475, 12.66 ],
    [ 37.566667, 0.475, 12.79 ],
    [ 38.073333, 0.475, 13.12 ],
    [ 38.58, 0.475, 13.5 ] ]
  },
  "boss.shot": {
   "file": "sfx-combat",
   "takes": [
    [ 39.086667, 0.5, 13.04 ],
    [ 39.616667, 0.5, 13.87 ],
    [ 40.146667, 0.5, 14.23 ],
    [ 40.676667, 0.5, 15.62 ],
    [ 41.206667, 0.5, 13.73 ],
    [ 41.736667, 0.5, 15.63 ] ]
  },
  "hit.chip": {
   "file": "sfx-combat",
   "takes": [
    [ 42.266667, 0.11, 18.83 ],
    [ 42.41, 0.11, 17.2 ],
    [ 42.553333, 0.11, 17.9 ],
    [ 42.696667, 0.11, 17.66 ],
    [ 42.84, 0.11, 18.8 ],
    [ 42.983333, 0.11, 17.6 ],
    [ 43.126667, 0.11, 18.93 ],
    [ 43.27, 0.11, 18.28 ] ]
  },
  "hit.rail": {
   "file": "sfx-combat",
   "takes": [
    [ 43.413333, 0.2, 15.4 ],
    [ 43.643333, 0.2, 15.28 ],
    [ 43.873333, 0.2, 15.5 ],
    [ 44.103333, 0.2, 15.12 ],
    [ 44.333333, 0.2, 15.03 ],
    [ 44.563333, 0.2, 14.97 ] ]
  },
  "hit.armour": {
   "file": "sfx-combat",
   "takes": [
    [ 44.793333, 0.34, 13.17 ],
    [ 45.163333, 0.34, 13.01 ],
    [ 45.533333, 0.34, 13.26 ],
    [ 45.903333, 0.34, 13.03 ],
    [ 46.273333, 0.34, 13.15 ],
    [ 46.643333, 0.34, 12.98 ] ]
  },
  "hit.core": {
   "file": "sfx-combat",
   "takes": [
    [ 47.013333, 0.26, 13.68 ],
    [ 47.306667, 0.26, 12.85 ],
    [ 47.6, 0.26, 14.16 ],
    [ 47.893333, 0.26, 12.72 ],
    [ 48.186667, 0.26, 13.86 ],
    [ 48.48, 0.26, 12.98 ] ]
  },
  "hit.missile": {
   "file": "sfx-combat",
   "takes": [
    [ 48.773333, 0.45, 13.65 ],
    [ 49.253333, 0.45, 13.36 ],
    [ 49.733333, 0.45, 13.89 ],
    [ 50.213333, 0.45, 12.99 ] ]
  },
  "boom.small": {
   "file": "sfx-combat",
   "takes": [
    [ 50.693333, 0.6, 10.82 ],
    [ 51.323333, 0.6, 12.45 ],
    [ 51.953333, 0.6, 11.6 ],
    [ 52.583333, 0.6, 12.69 ],
    [ 53.213333, 0.6, 13.39 ],
    [ 53.843333, 0.6, 12.75 ],
    [ 54.473333, 0.6, 11.9 ] ]
  },
  "boom.medium": {
   "file": "sfx-combat",
   "takes": [
    [ 55.103333, 0.95, 11.9 ],
    [ 56.083333, 0.95, 11.48 ],
    [ 57.063333, 0.95, 12.52 ],
    [ 58.043333, 0.95, 10.43 ],
    [ 59.023333, 0.95, 11.33 ] ]
  },
  "water.small": {
   "file": "sfx-combat",
   "takes": [
    [ 60.003333, 0.905, 11.46 ],
    [ 60.94, 0.905, 10.08 ],
    [ 61.876667, 0.905, 13.11 ],
    [ 62.813333, 0.905, 12.69 ],
    [ 63.75, 0.905, 10.22 ] ]
  },
  "pick.power": {
   "file": "sfx-combat",
   "takes": [
    [ 64.686667, 0.6, 12.92 ] ]
  },
  "pick.shield": {
   "file": "sfx-combat",
   "takes": [
    [ 65.316667, 0.8, 12.08 ] ]
  },
  "pick.weapon": {
   "file": "sfx-combat",
   "takes": [
    [ 66.15, 0.8, 13.05 ] ]
  },
  "pick.bomb": {
   "file": "sfx-combat",
   "takes": [
    [ 66.983333, 0.9, 12.3 ] ]
  },
  "pick.life": {
   "file": "sfx-combat",
   "takes": [
    [ 67.913333, 1.2, 11.81 ] ]
  },
  "pick.score": {
   "file": "sfx-combat",
   "takes": [
    [ 69.143333, 0.5, 11.44 ] ]
  },
  "drop": {
   "file": "sfx-combat",
   "takes": [
    [ 69.673333, 0.35, 10.85 ],
    [ 70.053333, 0.35, 10.85 ] ]
  },
  "power.up": {
   "file": "sfx-combat",
   "takes": [
    [ 70.433333, 0.8, 12.68 ] ]
  },
  "salvage.get": {
   "file": "sfx-combat",
   "takes": [
    [ 71.266667, 0.45, 13.04 ],
    [ 71.746667, 0.45, 12.64 ] ]
  },
  "salvage.lost": {
   "file": "sfx-combat",
   "takes": [
    [ 72.226667, 0.6, 12.68 ] ]
  },
  "shield.up": {
   "file": "sfx-combat",
   "takes": [
    [ 72.856667, 0.9, 12.47 ] ]
  },
  "shield.hit": {
   "file": "sfx-combat",
   "takes": [
    [ 73.786667, 0.55, 12.95 ],
    [ 74.37, 0.55, 12.28 ],
    [ 74.953333, 0.55, 11.84 ],
    [ 75.536667, 0.55, 12.17 ] ]
  },
  "shield.break": {
   "file": "sfx-combat",
   "takes": [
    [ 76.12, 1.1, 10.85 ],
    [ 77.253333, 1.1, 11.03 ] ]
  },
  "shield.restore": {
   "file": "sfx-combat",
   "takes": [
    [ 78.386667, 1, 13.54 ] ]
  },
  "reflector.up": {
   "file": "sfx-combat",
   "takes": [
    [ 79.416667, 0.8, 12.27 ] ]
  },
  "reflector.down": {
   "file": "sfx-combat",
   "takes": [
    [ 80.25, 0.6, 12.27 ] ]
  },
  "wake.ready": {
   "file": "sfx-combat",
   "takes": [
    [ 80.88, 0.7, 11.91 ] ]
  },
  "convert": {
   "file": "sfx-combat",
   "takes": [
    [ 81.61, 0.4, 10.33 ],
    [ 82.043333, 0.4, 11.01 ],
    [ 82.476667, 0.4, 10.92 ],
    [ 82.91, 0.4, 9.39 ] ]
  },
  "graze": {
   "file": "sfx-combat",
   "takes": [
    [ 83.343333, 0.2, 12.84 ],
    [ 83.573333, 0.2, 13.74 ],
    [ 83.803333, 0.2, 13.93 ],
    [ 84.033333, 0.2, 12.59 ],
    [ 84.263333, 0.2, 14.3 ] ]
  },
  "roll": {
   "file": "sfx-combat",
   "takes": [
    [ 84.493333, 0.5, 9.95 ],
    [ 85.023333, 0.5, 9.96 ],
    [ 85.553333, 0.5, 10.7 ] ]
  },
  "roll.strike": {
   "file": "sfx-combat",
   "takes": [
    [ 86.083333, 0.5, 12.27 ],
    [ 86.613333, 0.5, 12.77 ],
    [ 87.143333, 0.5, 13.11 ] ]
  },
  "critical": {
   "file": "sfx-combat",
   "takes": [
    [ 87.673333, 0.62, 11.55 ] ]
  }
 },
 "ambience": {
  "reef": {
   "file": "amb-reef",
   "at": 0.42,
   "seconds": 24,
   "level": 18.57
  },
  "engine": {
   "file": "amb-engine",
   "at": 0.42,
   "seconds": 6,
   "level": 11.67
  }
 }
};
