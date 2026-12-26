export const MANIFEST = {
 "sync": {
  "at": 0.06,
  "length": 0.012,
  "start": 0.2
 },
 "files": {
  "music-title": {
   "channels": 2,
   "seconds": 130.8,
   "bytes": 1515432
  },
  "music-sector1": {
   "channels": 2,
   "seconds": 213.6,
   "bytes": 2957976
  },
  "music-vesper": {
   "channels": 2,
   "seconds": 108,
   "bytes": 1799112
  },
  "music-interlude": {
   "channels": 2,
   "seconds": 31.4,
   "bytes": 405360
  },
  "music-warning": {
   "channels": 2,
   "seconds": 3.8,
   "bytes": 69888
  },
  "music-clear": {
   "channels": 2,
   "seconds": 5.8,
   "bytes": 80592
  },
  "music-victory": {
   "channels": 2,
   "seconds": 11,
   "bytes": 167760
  },
  "music-gameover": {
   "channels": 2,
   "seconds": 14.6,
   "bytes": 197784
  },
  "music-phase": {
   "channels": 2,
   "seconds": 2.7,
   "bytes": 42000
  },
  "sfx-ui": {
   "channels": 1,
   "seconds": 4.48,
   "bytes": 47208
  },
  "sfx-ui-wide": {
   "channels": 2,
   "seconds": 2.61,
   "bytes": 44376
  },
  "sfx-wide": {
   "channels": 2,
   "seconds": 57.96,
   "bytes": 988632
  },
  "sfx-combat": {
   "channels": 1,
   "seconds": 93.8467,
   "bytes": 991920
  },
  "amb-reef": {
   "channels": 2,
   "seconds": 30.8,
   "bytes": 250824,
   "rate": 24000
  },
  "amb-engine": {
   "channels": 2,
   "seconds": 6.8,
   "bytes": 74424,
   "rate": 24000
  }
 },
 "music": {
  "title": {
   "file": "music-title",
   "bpm": 100,
   "beatsPerBar": 4,
   "stems": [
    "air",
    "pulse" ],
   "sections": {
    "dawn": {
     "bars": 8,
     "seconds": 19.2,
     "chunks": [
      {
       "at": 0,
       "seconds": 19.2,
       "full": 21.8,
       "bytes": {
        "air": [ 0, 245256 ],
        "pulse": [ 245256, 241464 ]
       }
      } ]
    },
    "voyage": {
     "bars": 8,
     "seconds": 19.2,
     "chunks": [
      {
       "at": 0,
       "seconds": 19.2,
       "full": 21.8,
       "bytes": {
        "air": [ 486720, 259920 ],
        "pulse": [ 746640, 243936 ]
       }
      } ]
    },
    "horizon": {
     "bars": 8,
     "seconds": 19.2,
     "chunks": [
      {
       "at": 0,
       "seconds": 19.2,
       "full": 21.8,
       "bytes": {
        "air": [ 990576, 280752 ],
        "pulse": [ 1271328, 244104 ]
       }
      } ]
    }
   },
   "order": [
    "dawn",
    "voyage",
    "horizon" ],
   "loop": 0
  },
  "sector1": {
   "file": "music-sector1",
   "bpm": 150,
   "beatsPerBar": 4,
   "stems": [
    "core",
    "fire" ],
   "sections": {
    "intro": {
     "bars": 4,
     "seconds": 6.4,
     "chunks": [
      {
       "at": 0,
       "seconds": 6.4,
       "full": 8.2,
       "bytes": {
        "core": [ 0, 99696 ],
        "fire": [ 99696, 114840 ]
       }
      } ]
    },
    "verse": {
     "bars": 8,
     "seconds": 12.8,
     "chunks": [
      {
       "at": 0,
       "seconds": 12.8,
       "full": 14.6,
       "bytes": {
        "core": [ 214536, 191520 ],
        "fire": [ 406056, 216384 ]
       }
      } ]
    },
    "verse2": {
     "bars": 8,
     "seconds": 12.8,
     "chunks": [
      {
       "at": 0,
       "seconds": 12.8,
       "full": 14.6,
       "bytes": {
        "core": [ 622440, 188664 ],
        "fire": [ 811104, 218784 ]
       }
      } ]
    },
    "chorus": {
     "bars": 16,
     "seconds": 25.6,
     "chunks": [
      {
       "at": 0,
       "seconds": 12.8,
       "full": 12.82,
       "bytes": {
        "core": [ 1029888, 176616 ],
        "fire": [ 1206504, 200352 ]
       }
      },
      {
       "at": 12.8,
       "seconds": 12.8,
       "full": 14.6,
       "bytes": {
        "core": [ 1406856, 192792 ],
        "fire": [ 1599648, 213792 ]
       }
      } ]
    },
    "reef": {
     "bars": 8,
     "seconds": 12.8,
     "chunks": [
      {
       "at": 0,
       "seconds": 12.8,
       "full": 14.6,
       "bytes": {
        "core": [ 1813440, 185112 ],
        "fire": [ 1998552, 198264 ]
       }
      } ]
    },
    "soar": {
     "bars": 16,
     "seconds": 25.6,
     "chunks": [
      {
       "at": 0,
       "seconds": 12.8,
       "full": 12.82,
       "bytes": {
        "core": [ 2196816, 160128 ],
        "fire": [ 2356944, 194208 ]
       }
      },
      {
       "at": 12.8,
       "seconds": 12.8,
       "full": 14.6,
       "bytes": {
        "core": [ 2551152, 182736 ],
        "fire": [ 2733888, 224088 ]
       }
      } ]
    }
   },
   "order": [
    "intro",
    "verse",
    "verse2",
    "chorus",
    "reef",
    "verse2",
    "soar",
    "chorus" ],
   "loop": 1
  },
  "vesper": {
   "file": "music-vesper",
   "bpm": 160,
   "beatsPerBar": 4,
   "stems": [
    "full" ],
   "sections": {
    "enter": {
     "bars": 2,
     "seconds": 3,
     "chunks": [
      {
       "at": 0,
       "seconds": 3,
       "full": 4.5,
       "bytes": {
        "full": [ 0, 73104 ]
       }
      } ]
    },
    "hunt": {
     "bars": 16,
     "seconds": 24,
     "chunks": [
      {
       "at": 0,
       "seconds": 12,
       "full": 12.02,
       "bytes": {
        "full": [ 73104, 207216 ]
       }
      },
      {
       "at": 12,
       "seconds": 12,
       "full": 13.5,
       "bytes": {
        "full": [ 280320, 227808 ]
       }
      } ]
    },
    "stalk": {
     "bars": 8,
     "seconds": 12,
     "chunks": [
      {
       "at": 0,
       "seconds": 12,
       "full": 13.5,
       "bytes": {
        "full": [ 508128, 203856 ]
       }
      } ]
    },
    "siege": {
     "bars": 16,
     "seconds": 24,
     "chunks": [
      {
       "at": 0,
       "seconds": 12,
       "full": 12.02,
       "bytes": {
        "full": [ 711984, 193872 ]
       }
      },
      {
       "at": 12,
       "seconds": 12,
       "full": 13.5,
       "bytes": {
        "full": [ 905856, 229896 ]
       }
      } ]
    },
    "fury": {
     "bars": 16,
     "seconds": 24,
     "chunks": [
      {
       "at": 0,
       "seconds": 12,
       "full": 12.02,
       "bytes": {
        "full": [ 1135752, 206064 ]
       }
      },
      {
       "at": 12,
       "seconds": 12,
       "full": 13.5,
       "bytes": {
        "full": [ 1341816, 227568 ]
       }
      } ]
    },
    "last": {
     "bars": 8,
     "seconds": 12,
     "chunks": [
      {
       "at": 0,
       "seconds": 12,
       "full": 13.5,
       "bytes": {
        "full": [ 1569384, 229728 ]
       }
      } ]
    }
   },
   "order": [
    "enter",
    "hunt",
    "stalk" ],
   "loop": 1,
   "phases": {
    "1": [
     "hunt",
     "stalk" ],
    "2": [
     "siege" ],
    "3": [
     "fury",
     "last" ]
   }
  },
  "interlude": {
   "file": "music-interlude",
   "bpm": 100,
   "beatsPerBar": 4,
   "stems": [
    "full" ],
   "sections": {
    "drift": {
     "bars": 12,
     "seconds": 28.8,
     "chunks": [
      {
       "at": 0,
       "seconds": 19.2,
       "full": 19.22,
       "bytes": {
        "full": [ 0, 244416 ]
       }
      },
      {
       "at": 19.2,
       "seconds": 9.6,
       "full": 12.2,
       "bytes": {
        "full": [ 244416, 160944 ]
       }
      } ]
    }
   },
   "order": [
    "drift" ],
   "loop": 0
  },
  "warning": {
   "file": "music-warning",
   "bpm": 150,
   "beatsPerBar": 4,
   "stems": [
    "full" ],
   "sections": {
    "all": {
     "bars": 2,
     "seconds": 3.2,
     "chunks": [
      {
       "at": 0,
       "seconds": 3.2,
       "full": 3.8,
       "bytes": {
        "full": [ 0, 69888 ]
       }
      } ]
    }
   },
   "order": [
    "all" ],
   "loop": null
  },
  "clear": {
   "file": "music-clear",
   "bpm": 150,
   "beatsPerBar": 4,
   "stems": [
    "full" ],
   "sections": {
    "all": {
     "bars": 2,
     "seconds": 3.2,
     "chunks": [
      {
       "at": 0,
       "seconds": 3.2,
       "full": 5.8,
       "bytes": {
        "full": [ 0, 80592 ]
       }
      } ]
    }
   },
   "order": [
    "all" ],
   "loop": null
  },
  "victory": {
   "file": "music-victory",
   "bpm": 150,
   "beatsPerBar": 4,
   "stems": [
    "full" ],
   "sections": {
    "all": {
     "bars": 5,
     "seconds": 8,
     "chunks": [
      {
       "at": 0,
       "seconds": 8,
       "full": 11,
       "bytes": {
        "full": [ 0, 167760 ]
       }
      } ]
    }
   },
   "order": [
    "all" ],
   "loop": null
  },
  "gameover": {
   "file": "music-gameover",
   "bpm": 80,
   "beatsPerBar": 4,
   "stems": [
    "full" ],
   "sections": {
    "all": {
     "bars": 4,
     "seconds": 12,
     "chunks": [
      {
       "at": 0,
       "seconds": 12,
       "full": 14.6,
       "bytes": {
        "full": [ 0, 197784 ]
       }
      } ]
    }
   },
   "order": [
    "all" ],
   "loop": null
  },
  "phase": {
   "file": "music-phase",
   "bpm": 160,
   "beatsPerBar": 4,
   "stems": [
    "full" ],
   "sections": {
    "all": {
     "bars": 1,
     "seconds": 1.5,
     "chunks": [
      {
       "at": 0,
       "seconds": 1.5,
       "full": 2.7,
       "bytes": {
        "full": [ 0, 42000 ]
       }
      } ]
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
    [ 0.2, 0.12, 18.16 ] ]
  },
  "ui.tick": {
   "file": "sfx-ui",
   "takes": [
    [ 0.35, 0.1, 20.63 ] ]
  },
  "ui.select": {
   "file": "sfx-ui",
   "takes": [
    [ 0.48, 0.32, 11.15 ] ]
  },
  "ui.confirm": {
   "file": "sfx-ui",
   "takes": [
    [ 0.83, 0.7, 11.08 ] ]
  },
  "ui.back": {
   "file": "sfx-ui",
   "takes": [
    [ 1.56, 0.4, 11.8 ] ]
  },
  "ui.pause": {
   "file": "sfx-ui",
   "takes": [
    [ 1.993333, 0.6, 9.41 ] ]
  },
  "ui.resume": {
   "file": "sfx-ui",
   "takes": [
    [ 2.623333, 0.55, 12.85 ] ]
  },
  "ui.open": {
   "file": "sfx-ui",
   "takes": [
    [ 3.206667, 0.4, 13.67 ] ]
  },
  "ui.close": {
   "file": "sfx-ui",
   "takes": [
    [ 3.64, 0.35, 15.16 ] ]
  },
  "ui.skip": {
   "file": "sfx-ui",
   "takes": [
    [ 4.02, 0.35, 10.37 ] ]
  },
  "ui.launch": {
   "file": "sfx-ui-wide",
   "takes": [
    [ 0.2, 2.3, 7.58 ] ]
  },
  "alert.boss": {
   "file": "sfx-wide",
   "takes": [
    [ 0.2, 3.15, 6.94 ] ]
  },
  "alert.lane": {
   "file": "sfx-wide",
   "takes": [
    [ 3.38, 1.35, 10.2 ] ]
  },
  "alert.flank": {
   "file": "sfx-wide",
   "takes": [
    [ 4.763333, 1.05, 8.54 ] ]
  },
  "beam.fire": {
   "file": "sfx-wide",
   "takes": [
    [ 5.843333, 1.1, 6.72 ],
    [ 6.976667, 1.1, 7.45 ] ]
  },
  "boss.enter": {
   "file": "sfx-wide",
   "takes": [
    [ 8.11, 3.4, 8.03 ] ]
  },
  "boss.phase": {
   "file": "sfx-wide",
   "takes": [
    [ 11.54, 2, 6.38 ] ]
  },
  "boom.large": {
   "file": "sfx-wide",
   "takes": [
    [ 13.57, 1.8, 10.67 ],
    [ 15.4, 1.8, 8.86 ],
    [ 17.23, 1.8, 8.78 ],
    [ 19.06, 1.8, 8.34 ] ]
  },
  "boom.huge": {
   "file": "sfx-wide",
   "takes": [
    [ 20.89, 2.8, 7.89 ],
    [ 23.72, 2.8, 9.01 ] ]
  },
  "boom.boss": {
   "file": "sfx-wide",
   "takes": [
    [ 26.55, 5.2, 8.63 ] ]
  },
  "water.large": {
   "file": "sfx-wide",
   "takes": [
    [ 31.783333, 1.555, 9.52 ],
    [ 33.37, 1.555, 8.08 ],
    [ 34.956667, 1.555, 9.3 ] ]
  },
  "squadron": {
   "file": "sfx-wide",
   "takes": [
    [ 36.543333, 1.1, 11.24 ] ]
  },
  "extend": {
   "file": "sfx-wide",
   "takes": [
    [ 37.676667, 1.9, 10.35 ] ]
  },
  "scatter": {
   "file": "sfx-wide",
   "takes": [
    [ 39.606667, 1.1, 10.15 ] ]
  },
  "roll.wake": {
   "file": "sfx-wide",
   "takes": [
    [ 40.74, 0.95, 7.41 ],
    [ 41.72, 0.95, 6.45 ] ]
  },
  "bomb.nova": {
   "file": "sfx-wide",
   "takes": [
    [ 42.7, 3, 8.33 ] ]
  },
  "bomb.barrier": {
   "file": "sfx-wide",
   "takes": [
    [ 45.73, 2.6, 7.25 ] ]
  },
  "bomb.storm": {
   "file": "sfx-wide",
   "takes": [
    [ 48.36, 3, 7.55 ] ]
  },
  "player.hit": {
   "file": "sfx-wide",
   "takes": [
    [ 51.39, 1.5, 8.78 ],
    [ 52.92, 1.5, 7.66 ] ]
  },
  "player.lost": {
   "file": "sfx-wide",
   "takes": [
    [ 54.45, 3.4, 8.21 ] ]
  },
  "alert.lock": {
   "file": "sfx-combat",
   "takes": [
    [ 0.2, 0.86, 6.47 ] ]
  },
  "alert.charge": {
   "file": "sfx-combat",
   "takes": [
    [ 1.09, 1, 7.22 ] ]
  },
  "flyby.light": {
   "file": "sfx-combat",
   "takes": [
    [ 2.12, 1.05, 9.87 ],
    [ 3.2, 1.05, 10.13 ],
    [ 4.28, 1.05, 10 ],
    [ 5.36, 1.05, 10.2 ] ]
  },
  "flyby.heavy": {
   "file": "sfx-combat",
   "takes": [
    [ 6.44, 1.7, 10.95 ],
    [ 8.17, 1.7, 12.22 ],
    [ 9.9, 1.7, 10.93 ] ]
  },
  "boss.guard": {
   "file": "sfx-combat",
   "takes": [
    [ 11.63, 0.8, 10.8 ] ]
  },
  "boss.open": {
   "file": "sfx-combat",
   "takes": [
    [ 12.463333, 0.8, 12.01 ] ]
  },
  "gun.kestrel": {
   "file": "sfx-combat",
   "takes": [
    [ 13.296667, 0.21, 16.06 ],
    [ 13.536667, 0.21, 15.92 ],
    [ 13.776667, 0.21, 18.63 ],
    [ 14.016667, 0.21, 17.08 ],
    [ 14.256667, 0.21, 17.55 ],
    [ 14.496667, 0.21, 18.53 ],
    [ 14.736667, 0.21, 16.28 ],
    [ 14.976667, 0.21, 16.73 ],
    [ 15.216667, 0.21, 16.28 ],
    [ 15.456667, 0.21, 15.57 ] ]
  },
  "gun.kestrel.hi": {
   "file": "sfx-combat",
   "takes": [
    [ 15.696667, 0.21, 16.43 ],
    [ 15.936667, 0.21, 15.36 ],
    [ 16.176667, 0.21, 16.6 ],
    [ 16.416667, 0.21, 16.37 ],
    [ 16.656667, 0.21, 16.15 ],
    [ 16.896667, 0.21, 15.99 ],
    [ 17.136667, 0.21, 15.1 ],
    [ 17.376667, 0.21, 15.24 ],
    [ 17.616667, 0.21, 17.08 ],
    [ 17.856667, 0.21, 14.23 ] ]
  },
  "gun.manta": {
   "file": "sfx-combat",
   "takes": [
    [ 18.096667, 0.24, 14.7 ],
    [ 18.366667, 0.24, 12.66 ],
    [ 18.636667, 0.24, 14.49 ],
    [ 18.906667, 0.24, 13.95 ],
    [ 19.176667, 0.24, 15.31 ],
    [ 19.446667, 0.24, 14.31 ],
    [ 19.716667, 0.24, 14.79 ],
    [ 19.986667, 0.24, 16.44 ],
    [ 20.256667, 0.24, 15.42 ],
    [ 20.526667, 0.24, 15.09 ] ]
  },
  "gun.manta.hi": {
   "file": "sfx-combat",
   "takes": [
    [ 20.796667, 0.24, 13.27 ],
    [ 21.066667, 0.24, 15.54 ],
    [ 21.336667, 0.24, 15.22 ],
    [ 21.606667, 0.24, 15.28 ],
    [ 21.876667, 0.24, 14.28 ],
    [ 22.146667, 0.24, 15.08 ],
    [ 22.416667, 0.24, 12.86 ],
    [ 22.686667, 0.24, 13.08 ],
    [ 22.956667, 0.24, 14.83 ],
    [ 23.226667, 0.24, 15.04 ] ]
  },
  "gun.wraith": {
   "file": "sfx-combat",
   "takes": [
    [ 23.496667, 0.22, 15.86 ],
    [ 23.746667, 0.22, 16.58 ],
    [ 23.996667, 0.22, 17.06 ],
    [ 24.246667, 0.22, 16.79 ],
    [ 24.496667, 0.22, 17.74 ],
    [ 24.746667, 0.22, 15.78 ],
    [ 24.996667, 0.22, 17.39 ],
    [ 25.246667, 0.22, 17.45 ],
    [ 25.496667, 0.22, 15.21 ],
    [ 25.746667, 0.22, 15.9 ] ]
  },
  "gun.wraith.hi": {
   "file": "sfx-combat",
   "takes": [
    [ 25.996667, 0.22, 15.38 ],
    [ 26.246667, 0.22, 16.83 ],
    [ 26.496667, 0.22, 17.62 ],
    [ 26.746667, 0.22, 15.08 ],
    [ 26.996667, 0.22, 15.83 ],
    [ 27.246667, 0.22, 17.39 ],
    [ 27.496667, 0.22, 16.28 ],
    [ 27.746667, 0.22, 16.54 ],
    [ 27.996667, 0.22, 14.66 ],
    [ 28.246667, 0.22, 17.15 ] ]
  },
  "missile": {
   "file": "sfx-combat",
   "takes": [
    [ 28.496667, 0.62, 10.3 ],
    [ 29.146667, 0.62, 10.18 ],
    [ 29.796667, 0.62, 9.02 ],
    [ 30.446667, 0.62, 10.27 ] ]
  },
  "sidewinder": {
   "file": "sfx-combat",
   "takes": [
    [ 31.096667, 0.446396, 11.08 ],
    [ 31.573333, 0.446396, 10.27 ],
    [ 32.05, 0.446396, 10.21 ],
    [ 32.526667, 0.446396, 9.37 ] ]
  },
  "torpedo": {
   "file": "sfx-combat",
   "takes": [
    [ 33.003333, 0.85, 9.45 ],
    [ 33.883333, 0.85, 9.79 ],
    [ 34.763333, 0.85, 9.41 ] ]
  },
  "reflect": {
   "file": "sfx-combat",
   "takes": [
    [ 35.643333, 0.24, 13.51 ],
    [ 35.913333, 0.24, 14.87 ],
    [ 36.183333, 0.24, 11.9 ],
    [ 36.453333, 0.24, 14.42 ] ]
  },
  "intercept": {
   "file": "sfx-combat",
   "takes": [
    [ 36.723333, 0.2, 16.72 ],
    [ 36.953333, 0.2, 17.19 ],
    [ 37.183333, 0.2, 17.01 ],
    [ 37.413333, 0.2, 17.67 ],
    [ 37.643333, 0.2, 17.85 ],
    [ 37.873333, 0.2, 15.16 ] ]
  },
  "shot.small": {
   "file": "sfx-combat",
   "takes": [
    [ 38.103333, 0.24, 14.9 ],
    [ 38.373333, 0.24, 14.49 ],
    [ 38.643333, 0.24, 14.26 ],
    [ 38.913333, 0.24, 14.31 ],
    [ 39.183333, 0.24, 13.46 ] ]
  },
  "shot.fan": {
   "file": "sfx-combat",
   "takes": [
    [ 39.453333, 0.325, 13.61 ],
    [ 39.81, 0.325, 13.92 ],
    [ 40.166667, 0.325, 12.88 ],
    [ 40.523333, 0.325, 13.54 ] ]
  },
  "shot.fast": {
   "file": "sfx-combat",
   "takes": [
    [ 40.88, 0.23, 13.55 ],
    [ 41.14, 0.23, 13.61 ],
    [ 41.4, 0.23, 14.31 ],
    [ 41.66, 0.23, 12.34 ] ]
  },
  "shot.heavy": {
   "file": "sfx-combat",
   "takes": [
    [ 41.92, 0.475, 12.66 ],
    [ 42.426667, 0.475, 12.79 ],
    [ 42.933333, 0.475, 13.12 ],
    [ 43.44, 0.475, 13.5 ] ]
  },
  "boss.shot": {
   "file": "sfx-combat",
   "takes": [
    [ 43.946667, 0.5, 13.04 ],
    [ 44.476667, 0.5, 13.87 ],
    [ 45.006667, 0.5, 14.23 ],
    [ 45.536667, 0.5, 15.62 ],
    [ 46.066667, 0.5, 13.73 ],
    [ 46.596667, 0.5, 15.63 ] ]
  },
  "hit.chip": {
   "file": "sfx-combat",
   "takes": [
    [ 47.126667, 0.11, 18.14 ],
    [ 47.27, 0.11, 16.2 ],
    [ 47.413333, 0.11, 17.05 ],
    [ 47.556667, 0.11, 17.24 ],
    [ 47.7, 0.11, 17.68 ],
    [ 47.843333, 0.11, 16.73 ],
    [ 47.986667, 0.11, 17.91 ],
    [ 48.13, 0.11, 17.39 ] ]
  },
  "hit.rail": {
   "file": "sfx-combat",
   "takes": [
    [ 48.273333, 0.2, 14.68 ],
    [ 48.503333, 0.2, 14.27 ],
    [ 48.733333, 0.2, 14.87 ],
    [ 48.963333, 0.2, 14.27 ],
    [ 49.193333, 0.2, 14.38 ],
    [ 49.423333, 0.2, 14.16 ] ]
  },
  "hit.armour": {
   "file": "sfx-combat",
   "takes": [
    [ 49.653333, 0.42, 16.06 ],
    [ 50.103333, 0.42, 14.66 ],
    [ 50.553333, 0.42, 15.65 ],
    [ 51.003333, 0.42, 15.5 ],
    [ 51.453333, 0.42, 16.2 ],
    [ 51.903333, 0.42, 17.08 ] ]
  },
  "hit.core": {
   "file": "sfx-combat",
   "takes": [
    [ 52.353333, 0.26, 13.43 ],
    [ 52.646667, 0.26, 12.62 ],
    [ 52.94, 0.26, 13.72 ],
    [ 53.233333, 0.26, 12.78 ],
    [ 53.526667, 0.26, 13.79 ],
    [ 53.82, 0.26, 12.71 ] ]
  },
  "hit.missile": {
   "file": "sfx-combat",
   "takes": [
    [ 54.113333, 0.45, 12.9 ],
    [ 54.593333, 0.45, 12.82 ],
    [ 55.073333, 0.45, 13.23 ],
    [ 55.553333, 0.45, 12.35 ] ]
  },
  "boom.small": {
   "file": "sfx-combat",
   "takes": [
    [ 56.033333, 0.55, 12.2 ],
    [ 56.616667, 0.55, 12.6 ],
    [ 57.2, 0.55, 13.41 ],
    [ 57.783333, 0.55, 13.08 ],
    [ 58.366667, 0.55, 14.35 ],
    [ 58.95, 0.55, 14.66 ],
    [ 59.533333, 0.55, 12.27 ] ]
  },
  "boom.medium": {
   "file": "sfx-combat",
   "takes": [
    [ 60.116667, 0.95, 10.85 ],
    [ 61.096667, 0.95, 11.45 ],
    [ 62.076667, 0.95, 10.94 ],
    [ 63.056667, 0.95, 11.94 ],
    [ 64.036667, 0.95, 12.46 ] ]
  },
  "water.small": {
   "file": "sfx-combat",
   "takes": [
    [ 65.016667, 0.905, 10.33 ],
    [ 65.953333, 0.905, 10.73 ],
    [ 66.89, 0.905, 12.67 ],
    [ 67.826667, 0.905, 12.46 ],
    [ 68.763333, 0.905, 9.73 ] ]
  },
  "pick.power": {
   "file": "sfx-combat",
   "takes": [
    [ 69.7, 0.6, 12.92 ] ]
  },
  "pick.shield": {
   "file": "sfx-combat",
   "takes": [
    [ 70.33, 0.8, 12.08 ] ]
  },
  "pick.weapon": {
   "file": "sfx-combat",
   "takes": [
    [ 71.163333, 0.8, 13.05 ] ]
  },
  "pick.bomb": {
   "file": "sfx-combat",
   "takes": [
    [ 71.996667, 0.9, 12.3 ] ]
  },
  "pick.life": {
   "file": "sfx-combat",
   "takes": [
    [ 72.926667, 1.2, 11.81 ] ]
  },
  "pick.score": {
   "file": "sfx-combat",
   "takes": [
    [ 74.156667, 0.5, 11.44 ] ]
  },
  "drop": {
   "file": "sfx-combat",
   "takes": [
    [ 74.686667, 0.35, 10.85 ],
    [ 75.066667, 0.35, 10.85 ] ]
  },
  "power.up": {
   "file": "sfx-combat",
   "takes": [
    [ 75.446667, 0.8, 12.68 ] ]
  },
  "salvage.get": {
   "file": "sfx-combat",
   "takes": [
    [ 76.28, 0.45, 13.04 ],
    [ 76.76, 0.45, 12.64 ] ]
  },
  "salvage.lost": {
   "file": "sfx-combat",
   "takes": [
    [ 77.24, 0.6, 12.68 ] ]
  },
  "shield.up": {
   "file": "sfx-combat",
   "takes": [
    [ 77.87, 0.9, 12.47 ] ]
  },
  "shield.hit": {
   "file": "sfx-combat",
   "takes": [
    [ 78.8, 0.55, 12.95 ],
    [ 79.383333, 0.55, 12.28 ],
    [ 79.966667, 0.55, 11.84 ],
    [ 80.55, 0.55, 12.17 ] ]
  },
  "shield.break": {
   "file": "sfx-combat",
   "takes": [
    [ 81.133333, 1.1, 10.85 ],
    [ 82.266667, 1.1, 11.03 ] ]
  },
  "shield.restore": {
   "file": "sfx-combat",
   "takes": [
    [ 83.4, 1, 13.54 ] ]
  },
  "reflector.up": {
   "file": "sfx-combat",
   "takes": [
    [ 84.43, 0.8, 12.27 ] ]
  },
  "reflector.down": {
   "file": "sfx-combat",
   "takes": [
    [ 85.263333, 0.6, 12.27 ] ]
  },
  "wake.ready": {
   "file": "sfx-combat",
   "takes": [
    [ 85.893333, 0.7, 11.91 ] ]
  },
  "convert": {
   "file": "sfx-combat",
   "takes": [
    [ 86.623333, 0.4, 10.33 ],
    [ 87.056667, 0.4, 11.01 ],
    [ 87.49, 0.4, 10.92 ],
    [ 87.923333, 0.4, 9.39 ] ]
  },
  "graze": {
   "file": "sfx-combat",
   "takes": [
    [ 88.356667, 0.2, 12.84 ],
    [ 88.586667, 0.2, 13.74 ],
    [ 88.816667, 0.2, 13.93 ],
    [ 89.046667, 0.2, 12.59 ],
    [ 89.276667, 0.2, 14.3 ] ]
  },
  "roll": {
   "file": "sfx-combat",
   "takes": [
    [ 89.506667, 0.5, 9.95 ],
    [ 90.036667, 0.5, 9.96 ],
    [ 90.566667, 0.5, 10.7 ] ]
  },
  "roll.strike": {
   "file": "sfx-combat",
   "takes": [
    [ 91.096667, 0.5, 12.27 ],
    [ 91.626667, 0.5, 12.77 ],
    [ 92.156667, 0.5, 13.11 ] ]
  },
  "critical": {
   "file": "sfx-combat",
   "takes": [
    [ 92.686667, 1.05, 10.9 ] ]
  }
 },
 "ambience": {
  "reef": {
   "file": "amb-reef",
   "at": 0.5,
   "seconds": 30,
   "level": 16.85
  },
  "engine": {
   "file": "amb-engine",
   "at": 0.5,
   "seconds": 6,
   "level": 11.5
  }
 }
};
