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
   "bytes": 1543584
  },
  "music-sector1": {
   "channels": 2,
   "seconds": 213.6,
   "bytes": 2909400
  },
  "music-vesper": {
   "channels": 2,
   "seconds": 108,
   "bytes": 1821552
  },
  "music-interlude": {
   "channels": 2,
   "seconds": 31.4,
   "bytes": 406800
  },
  "music-sector2": {
   "channels": 2,
   "seconds": 221.6,
   "bytes": 2883144
  },
  "music-aurelia": {
   "channels": 2,
   "seconds": 74.7,
   "bytes": 1257720
  },
  "music-warning": {
   "channels": 2,
   "seconds": 3.8,
   "bytes": 71136
  },
  "music-clear": {
   "channels": 2,
   "seconds": 5.8,
   "bytes": 79872
  },
  "music-victory": {
   "channels": 2,
   "seconds": 11,
   "bytes": 168600
  },
  "music-gameover": {
   "channels": 2,
   "seconds": 14.6,
   "bytes": 197472
  },
  "music-phase": {
   "channels": 2,
   "seconds": 2.7,
   "bytes": 42288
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
  "sfx-boss": {
   "channels": 2,
   "seconds": 12.1233,
   "bytes": 219336
  },
  "sfx-wide": {
   "channels": 2,
   "seconds": 45.6133,
   "bytes": 759120
  },
  "sfx-combat": {
   "channels": 1,
   "seconds": 94.3833,
   "bytes": 1018896
  },
  "sfx-gun-kestrel": {
   "channels": 2,
   "seconds": 14.77,
   "bytes": 299688
  },
  "sfx-gun-manta": {
   "channels": 2,
   "seconds": 14.77,
   "bytes": 271416
  },
  "sfx-gun-wraith": {
   "channels": 2,
   "seconds": 14.77,
   "bytes": 311568
  },
  "sfx-aurelia": {
   "channels": 2,
   "seconds": 8.14,
   "bytes": 121248
  },
  "sfx-weather": {
   "channels": 1,
   "seconds": 12.37,
   "rate": 24000,
   "bytes": 76704
  },
  "amb-reef": {
   "channels": 2,
   "seconds": 30.8,
   "rate": 24000,
   "bytes": 250824
  },
  "amb-harbour": {
   "channels": 2,
   "seconds": 24.8,
   "rate": 24000,
   "bytes": 235368
  },
  "amb-furnace": {
   "channels": 2,
   "seconds": 11.8,
   "rate": 24000,
   "bytes": 104448
  },
  "amb-engine": {
   "channels": 2,
   "seconds": 6.8,
   "rate": 24000,
   "bytes": 74424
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
        "air": [ 0, 241752 ],
        "pulse": [ 241752, 247584 ]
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
        "air": [ 489336, 260376 ],
        "pulse": [ 749712, 259248 ]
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
        "air": [ 1008960, 274872 ],
        "pulse": [ 1283832, 259752 ]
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
        "core": [ 0, 99744 ],
        "fire": [ 99744, 115128 ]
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
        "core": [ 214872, 188712 ],
        "fire": [ 403584, 216312 ]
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
        "core": [ 619896, 185976 ],
        "fire": [ 805872, 219336 ]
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
        "core": [ 1025208, 151968 ],
        "fire": [ 1177176, 200736 ]
       }
      },
      {
       "at": 12.8,
       "seconds": 12.8,
       "full": 14.6,
       "bytes": {
        "core": [ 1377912, 184992 ],
        "fire": [ 1562904, 213648 ]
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
        "core": [ 1776552, 183000 ],
        "fire": [ 1959552, 202920 ]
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
        "core": [ 2162472, 152616 ],
        "fire": [ 2315088, 196152 ]
       }
      },
      {
       "at": 12.8,
       "seconds": 12.8,
       "full": 14.6,
       "bytes": {
        "core": [ 2511240, 177744 ],
        "fire": [ 2688984, 220416 ]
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
        "full": [ 0, 73968 ]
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
        "full": [ 73968, 210720 ]
       }
      },
      {
       "at": 12,
       "seconds": 12,
       "full": 13.5,
       "bytes": {
        "full": [ 284688, 231696 ]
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
        "full": [ 516384, 208800 ]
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
        "full": [ 725184, 197088 ]
       }
      },
      {
       "at": 12,
       "seconds": 12,
       "full": 13.5,
       "bytes": {
        "full": [ 922272, 231840 ]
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
        "full": [ 1154112, 209328 ]
       }
      },
      {
       "at": 12,
       "seconds": 12,
       "full": 13.5,
       "bytes": {
        "full": [ 1363440, 230784 ]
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
        "full": [ 1594224, 227328 ]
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
        "full": [ 0, 248112 ]
       }
      },
      {
       "at": 19.2,
       "seconds": 9.6,
       "full": 12.2,
       "bytes": {
        "full": [ 248112, 158688 ]
       }
      } ]
    }
   },
   "order": [
    "drift" ],
   "loop": 0
  },
  "sector2": {
   "file": "music-sector2",
   "bpm": 144,
   "beatsPerBar": 4,
   "stems": [
    "core",
    "fire" ],
   "sections": {
    "intro": {
     "bars": 4,
     "seconds": 6.666666667,
     "chunks": [
      {
       "at": 0,
       "seconds": 6.666666667,
       "full": 8.466667,
       "bytes": {
        "core": [ 0, 102288 ],
        "fire": [ 102288, 78456 ]
       }
      } ]
    },
    "hammer": {
     "bars": 8,
     "seconds": 13.333333333,
     "chunks": [
      {
       "at": 0,
       "seconds": 13.333333333,
       "full": 15.133333,
       "bytes": {
        "core": [ 180744, 184560 ],
        "fire": [ 365304, 216768 ]
       }
      } ]
    },
    "lamps": {
     "bars": 16,
     "seconds": 26.666666667,
     "chunks": [
      {
       "at": 0,
       "seconds": 13.333333333,
       "full": 13.353333,
       "bytes": {
        "core": [ 582072, 160512 ],
        "fire": [ 742584, 207792 ]
       }
      },
      {
       "at": 13.333333,
       "seconds": 13.333333333,
       "full": 15.133333,
       "bytes": {
        "core": [ 950376, 196344 ],
        "fire": [ 1146720, 218616 ]
       }
      } ]
    },
    "lighthouse": {
     "bars": 8,
     "seconds": 13.333333333,
     "chunks": [
      {
       "at": 0,
       "seconds": 13.333333333,
       "full": 15.133333,
       "bytes": {
        "core": [ 1365336, 196800 ],
        "fire": [ 1562136, 126648 ]
       }
      } ]
    },
    "breaker": {
     "bars": 16,
     "seconds": 26.666666667,
     "chunks": [
      {
       "at": 0,
       "seconds": 13.333333333,
       "full": 13.353333,
       "bytes": {
        "core": [ 1688784, 162192 ],
        "fire": [ 1850976, 202752 ]
       }
      },
      {
       "at": 13.333333,
       "seconds": 13.333333333,
       "full": 15.133333,
       "bytes": {
        "core": [ 2053728, 183648 ],
        "fire": [ 2237376, 225672 ]
       }
      } ]
    },
    "hammer2": {
     "bars": 8,
     "seconds": 13.333333333,
     "chunks": [
      {
       "at": 0,
       "seconds": 13.333333333,
       "full": 15.133333,
       "bytes": {
        "core": [ 2463048, 194880 ],
        "fire": [ 2657928, 225216 ]
       }
      } ]
    }
   },
   "order": [
    "intro",
    "hammer",
    "lamps",
    "lighthouse",
    "breaker",
    "hammer2",
    "lamps" ],
   "loop": 1
  },
  "aurelia": {
   "file": "music-aurelia",
   "bpm": 150,
   "beatsPerBar": 4,
   "stems": [
    "full" ],
   "sections": {
    "enter": {
     "bars": 2,
     "seconds": 3.2,
     "chunks": [
      {
       "at": 0,
       "seconds": 3.2,
       "full": 4.7,
       "bytes": {
        "full": [ 0, 76512 ]
       }
      } ]
    },
    "canon": {
     "bars": 8,
     "seconds": 12.8,
     "chunks": [
      {
       "at": 0,
       "seconds": 12.8,
       "full": 14.3,
       "bytes": {
        "full": [ 76512, 236568 ]
       }
      } ]
    },
    "anvils": {
     "bars": 8,
     "seconds": 12.8,
     "chunks": [
      {
       "at": 0,
       "seconds": 12.8,
       "full": 14.3,
       "bytes": {
        "full": [ 313080, 238728 ]
       }
      } ]
    },
    "pressure": {
     "bars": 12,
     "seconds": 19.2,
     "chunks": [
      {
       "at": 0,
       "seconds": 12.8,
       "full": 12.82,
       "bytes": {
        "full": [ 551808, 214896 ]
       }
      },
      {
       "at": 12.8,
       "seconds": 6.4,
       "full": 7.9,
       "bytes": {
        "full": [ 766704, 135840 ]
       }
      } ]
    },
    "rupture": {
     "bars": 12,
     "seconds": 19.2,
     "chunks": [
      {
       "at": 0,
       "seconds": 12.8,
       "full": 12.82,
       "bytes": {
        "full": [ 902544, 223872 ]
       }
      },
      {
       "at": 12.8,
       "seconds": 6.4,
       "full": 7.9,
       "bytes": {
        "full": [ 1126416, 131304 ]
       }
      } ]
    }
   },
   "order": [
    "enter",
    "canon",
    "anvils" ],
   "loop": 1,
   "phases": {
    "1": [
     "canon",
     "anvils" ],
    "2": [
     "pressure",
     "canon" ],
    "3": [
     "rupture",
     "pressure" ]
   }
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
        "full": [ 0, 71136 ]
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
        "full": [ 0, 79872 ]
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
        "full": [ 0, 168600 ]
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
        "full": [ 0, 197472 ]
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
        "full": [ 0, 42288 ]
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
   "file": "sfx-boss",
   "takes": [
    [ 0.2, 3.15, 8.7 ] ]
  },
  "boss.enter": {
   "file": "sfx-boss",
   "takes": [
    [ 3.38, 3.4, 8.03 ] ]
  },
  "boom.boss": {
   "file": "sfx-boss",
   "takes": [
    [ 6.81, 5.2, 8.63 ] ]
  },
  "alert.lane": {
   "file": "sfx-wide",
   "takes": [
    [ 0.2, 0.95, 7.11 ] ]
  },
  "alert.flank": {
   "file": "sfx-wide",
   "takes": [
    [ 1.18, 0.95, 8.1 ] ]
  },
  "beam.fire": {
   "file": "sfx-wide",
   "takes": [
    [ 2.16, 1.1, 6.72 ],
    [ 3.293333, 1.1, 7.45 ] ]
  },
  "boss.phase": {
   "file": "sfx-wide",
   "takes": [
    [ 4.426667, 2, 6.38 ] ]
  },
  "boom.large": {
   "file": "sfx-wide",
   "takes": [
    [ 6.456667, 1.8, 10.67 ],
    [ 8.286667, 1.8, 8.86 ],
    [ 10.116667, 1.8, 8.78 ],
    [ 11.946667, 1.8, 8.34 ] ]
  },
  "boom.huge": {
   "file": "sfx-wide",
   "takes": [
    [ 13.776667, 2.8, 7.89 ],
    [ 16.606667, 2.8, 9.01 ] ]
  },
  "water.large": {
   "file": "sfx-wide",
   "takes": [
    [ 19.436667, 1.555, 9.52 ],
    [ 21.023333, 1.555, 8.08 ],
    [ 22.61, 1.555, 9.3 ] ]
  },
  "squadron": {
   "file": "sfx-wide",
   "takes": [
    [ 24.196667, 1.1, 11.24 ] ]
  },
  "extend": {
   "file": "sfx-wide",
   "takes": [
    [ 25.33, 1.9, 10.35 ] ]
  },
  "scatter": {
   "file": "sfx-wide",
   "takes": [
    [ 27.26, 1.1, 10.15 ] ]
  },
  "roll.wake": {
   "file": "sfx-wide",
   "takes": [
    [ 28.393333, 0.95, 7.41 ],
    [ 29.373333, 0.95, 6.45 ] ]
  },
  "bomb.nova": {
   "file": "sfx-wide",
   "takes": [
    [ 30.353333, 3, 8.33 ] ]
  },
  "bomb.barrier": {
   "file": "sfx-wide",
   "takes": [
    [ 33.383333, 2.6, 7.25 ] ]
  },
  "bomb.storm": {
   "file": "sfx-wide",
   "takes": [
    [ 36.013333, 3, 7.55 ] ]
  },
  "player.hit": {
   "file": "sfx-wide",
   "takes": [
    [ 39.043333, 1.5, 8.78 ],
    [ 40.573333, 1.5, 7.66 ] ]
  },
  "player.lost": {
   "file": "sfx-wide",
   "takes": [
    [ 42.103333, 3.4, 8.21 ] ]
  },
  "alert.lock": {
   "file": "sfx-combat",
   "takes": [
    [ 0.2, 0.86, 9.36 ] ]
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
  "missile": {
   "file": "sfx-combat",
   "takes": [
    [ 13.296667, 0.95, 9.38 ],
    [ 14.276667, 0.95, 9.41 ],
    [ 15.256667, 0.95, 10.33 ],
    [ 16.236667, 0.95, 10.03 ] ]
  },
  "sidewinder": {
   "file": "sfx-combat",
   "takes": [
    [ 17.216667, 0.684, 10.83 ],
    [ 17.933333, 0.684, 10 ],
    [ 18.65, 0.684, 9.26 ],
    [ 19.366667, 0.684, 9.02 ] ]
  },
  "torpedo": {
   "file": "sfx-combat",
   "takes": [
    [ 20.083333, 0.85, 9.45 ],
    [ 20.963333, 0.85, 9.79 ],
    [ 21.843333, 0.85, 9.41 ] ]
  },
  "shot.small": {
   "file": "sfx-combat",
   "takes": [
    [ 22.723333, 0.24, 14.9 ],
    [ 22.993333, 0.24, 14.49 ],
    [ 23.263333, 0.24, 14.26 ],
    [ 23.533333, 0.24, 14.31 ],
    [ 23.803333, 0.24, 13.46 ] ]
  },
  "shot.fan": {
   "file": "sfx-combat",
   "takes": [
    [ 24.073333, 0.325, 13.61 ],
    [ 24.43, 0.325, 13.92 ],
    [ 24.786667, 0.325, 12.88 ],
    [ 25.143333, 0.325, 13.54 ] ]
  },
  "shot.fast": {
   "file": "sfx-combat",
   "takes": [
    [ 25.5, 0.23, 13.55 ],
    [ 25.76, 0.23, 13.61 ],
    [ 26.02, 0.23, 14.31 ],
    [ 26.28, 0.23, 12.34 ] ]
  },
  "shot.heavy": {
   "file": "sfx-combat",
   "takes": [
    [ 26.54, 0.475, 12.66 ],
    [ 27.046667, 0.475, 12.79 ],
    [ 27.553333, 0.475, 13.12 ],
    [ 28.06, 0.475, 13.5 ] ]
  },
  "boss.shot": {
   "file": "sfx-combat",
   "takes": [
    [ 28.566667, 0.5, 13.04 ],
    [ 29.096667, 0.5, 13.87 ],
    [ 29.626667, 0.5, 14.23 ],
    [ 30.156667, 0.5, 15.62 ],
    [ 30.686667, 0.5, 13.73 ],
    [ 31.216667, 0.5, 15.63 ] ]
  },
  "hit.chip": {
   "file": "sfx-combat",
   "takes": [
    [ 31.746667, 0.24, 16.24 ],
    [ 32.016667, 0.24, 19.05 ],
    [ 32.286667, 0.24, 16.49 ],
    [ 32.556667, 0.24, 17.02 ],
    [ 32.826667, 0.24, 16.5 ],
    [ 33.096667, 0.24, 16.15 ],
    [ 33.366667, 0.24, 16.28 ],
    [ 33.636667, 0.24, 17.1 ],
    [ 33.906667, 0.24, 17.27 ],
    [ 34.176667, 0.24, 16.46 ] ]
  },
  "hit.rail": {
   "file": "sfx-combat",
   "takes": [
    [ 34.446667, 0.36, 14.35 ],
    [ 34.836667, 0.36, 13.02 ],
    [ 35.226667, 0.36, 13.21 ],
    [ 35.616667, 0.36, 14.97 ],
    [ 36.006667, 0.36, 14.24 ],
    [ 36.396667, 0.36, 13.94 ],
    [ 36.786667, 0.36, 13.98 ],
    [ 37.176667, 0.36, 14.21 ] ]
  },
  "reflect": {
   "file": "sfx-combat",
   "takes": [
    [ 37.566667, 0.5, 12.99 ],
    [ 38.096667, 0.5, 12.13 ],
    [ 38.626667, 0.5, 15.13 ],
    [ 39.156667, 0.5, 13.08 ],
    [ 39.686667, 0.5, 13.97 ] ]
  },
  "intercept": {
   "file": "sfx-combat",
   "takes": [
    [ 40.216667, 0.42, 16.41 ],
    [ 40.666667, 0.42, 15.59 ],
    [ 41.116667, 0.42, 17.13 ],
    [ 41.566667, 0.42, 16.09 ],
    [ 42.016667, 0.42, 14.54 ],
    [ 42.466667, 0.42, 15.29 ],
    [ 42.916667, 0.42, 16.5 ] ]
  },
  "hit.armour": {
   "file": "sfx-combat",
   "takes": [
    [ 43.366667, 0.42, 16.06 ],
    [ 43.816667, 0.42, 14.66 ],
    [ 44.266667, 0.42, 15.65 ],
    [ 44.716667, 0.42, 15.5 ],
    [ 45.166667, 0.42, 16.2 ],
    [ 45.616667, 0.42, 17.08 ],
    [ 46.066667, 0.42, 14.88 ],
    [ 46.516667, 0.42, 17 ],
    [ 46.966667, 0.42, 15.63 ] ]
  },
  "hit.core": {
   "file": "sfx-combat",
   "takes": [
    [ 47.416667, 0.26, 13.43 ],
    [ 47.71, 0.26, 12.62 ],
    [ 48.003333, 0.26, 13.72 ],
    [ 48.296667, 0.26, 12.78 ],
    [ 48.59, 0.26, 13.79 ],
    [ 48.883333, 0.26, 12.71 ],
    [ 49.176667, 0.26, 13.9 ],
    [ 49.47, 0.26, 12.97 ],
    [ 49.763333, 0.26, 13.64 ] ]
  },
  "hit.missile": {
   "file": "sfx-combat",
   "takes": [
    [ 50.056667, 0.45, 12.9 ],
    [ 50.536667, 0.45, 12.82 ],
    [ 51.016667, 0.45, 13.23 ],
    [ 51.496667, 0.45, 12.35 ] ]
  },
  "boom.small": {
   "file": "sfx-combat",
   "takes": [
    [ 51.976667, 0.95, 11.29 ],
    [ 52.956667, 0.95, 11.14 ],
    [ 53.936667, 0.95, 11.08 ],
    [ 54.916667, 0.95, 11.43 ],
    [ 55.896667, 0.95, 11.24 ],
    [ 56.876667, 0.95, 11.56 ],
    [ 57.856667, 0.95, 10.94 ] ]
  },
  "boom.medium": {
   "file": "sfx-combat",
   "takes": [
    [ 58.836667, 1.35, 10.94 ],
    [ 60.22, 1.35, 11.18 ],
    [ 61.603333, 1.35, 11.72 ],
    [ 62.986667, 1.35, 10.57 ],
    [ 64.37, 1.35, 9.71 ] ]
  },
  "water.small": {
   "file": "sfx-combat",
   "takes": [
    [ 65.753333, 0.905, 10.33 ],
    [ 66.69, 0.905, 10.73 ],
    [ 67.626667, 0.905, 12.67 ],
    [ 68.563333, 0.905, 12.46 ],
    [ 69.5, 0.905, 9.73 ] ]
  },
  "pick.power": {
   "file": "sfx-combat",
   "takes": [
    [ 70.436667, 0.6, 12.92 ] ]
  },
  "pick.shield": {
   "file": "sfx-combat",
   "takes": [
    [ 71.066667, 0.8, 12.08 ] ]
  },
  "pick.weapon": {
   "file": "sfx-combat",
   "takes": [
    [ 71.9, 0.8, 13.05 ] ]
  },
  "pick.bomb": {
   "file": "sfx-combat",
   "takes": [
    [ 72.733333, 0.9, 12.3 ] ]
  },
  "pick.life": {
   "file": "sfx-combat",
   "takes": [
    [ 73.663333, 1.2, 11.81 ] ]
  },
  "pick.score": {
   "file": "sfx-combat",
   "takes": [
    [ 74.893333, 0.5, 11.44 ] ]
  },
  "drop": {
   "file": "sfx-combat",
   "takes": [
    [ 75.423333, 0.35, 10.85 ],
    [ 75.803333, 0.35, 10.85 ] ]
  },
  "power.up": {
   "file": "sfx-combat",
   "takes": [
    [ 76.183333, 0.8, 12.68 ] ]
  },
  "salvage.get": {
   "file": "sfx-combat",
   "takes": [
    [ 77.016667, 0.45, 13.04 ],
    [ 77.496667, 0.45, 12.64 ] ]
  },
  "salvage.lost": {
   "file": "sfx-combat",
   "takes": [
    [ 77.976667, 0.6, 12.68 ] ]
  },
  "shield.up": {
   "file": "sfx-combat",
   "takes": [
    [ 78.606667, 0.9, 12.47 ] ]
  },
  "shield.hit": {
   "file": "sfx-combat",
   "takes": [
    [ 79.536667, 0.55, 12.95 ],
    [ 80.12, 0.55, 12.28 ],
    [ 80.703333, 0.55, 11.84 ],
    [ 81.286667, 0.55, 12.17 ] ]
  },
  "shield.break": {
   "file": "sfx-combat",
   "takes": [
    [ 81.87, 1.1, 10.85 ],
    [ 83.003333, 1.1, 11.03 ] ]
  },
  "shield.restore": {
   "file": "sfx-combat",
   "takes": [
    [ 84.136667, 1, 13.54 ] ]
  },
  "reflector.up": {
   "file": "sfx-combat",
   "takes": [
    [ 85.166667, 0.8, 12.27 ] ]
  },
  "reflector.down": {
   "file": "sfx-combat",
   "takes": [
    [ 86, 0.6, 12.27 ] ]
  },
  "wake.ready": {
   "file": "sfx-combat",
   "takes": [
    [ 86.63, 0.7, 11.91 ] ]
  },
  "convert": {
   "file": "sfx-combat",
   "takes": [
    [ 87.36, 0.4, 10.33 ],
    [ 87.793333, 0.4, 11.01 ],
    [ 88.226667, 0.4, 10.92 ],
    [ 88.66, 0.4, 9.39 ] ]
  },
  "graze": {
   "file": "sfx-combat",
   "takes": [
    [ 89.093333, 0.2, 12.84 ],
    [ 89.323333, 0.2, 13.74 ],
    [ 89.553333, 0.2, 13.93 ],
    [ 89.783333, 0.2, 12.59 ],
    [ 90.013333, 0.2, 14.3 ] ]
  },
  "roll": {
   "file": "sfx-combat",
   "takes": [
    [ 90.243333, 0.5, 9.95 ],
    [ 90.773333, 0.5, 9.96 ],
    [ 91.303333, 0.5, 10.7 ] ]
  },
  "roll.strike": {
   "file": "sfx-combat",
   "takes": [
    [ 91.833333, 0.5, 12.27 ],
    [ 92.363333, 0.5, 12.77 ],
    [ 92.893333, 0.5, 13.11 ] ]
  },
  "critical": {
   "file": "sfx-combat",
   "takes": [
    [ 93.423333, 0.85, 14.31 ] ]
  },
  "gun.kestrel": {
   "file": "sfx-gun-kestrel",
   "takes": [
    [ 0.2, 0.62, 8.63 ],
    [ 0.85, 0.62, 7.87 ],
    [ 1.5, 0.62, 8.14 ],
    [ 2.15, 0.62, 9.08 ] ]
  },
  "gun.kestrel.tail": {
   "file": "sfx-gun-kestrel",
   "takes": [
    [ 2.8, 0.9, 10.29 ],
    [ 3.73, 0.9, 8.43 ],
    [ 4.66, 0.9, 9.73 ] ]
  },
  "gun.kestrel.loop": {
   "file": "sfx-gun-kestrel",
   "takes": [
    [ 5.69, 4.32, 10.79 ] ],
   "loop": true
  },
  "gun.kestrel.loop.hi": {
   "file": "sfx-gun-kestrel",
   "takes": [
    [ 10.24, 4.32, 10.37 ] ],
   "loop": true
  },
  "gun.manta": {
   "file": "sfx-gun-manta",
   "takes": [
    [ 0.2, 0.62, 8.66 ],
    [ 0.85, 0.62, 9.52 ],
    [ 1.5, 0.62, 9.44 ],
    [ 2.15, 0.62, 7.36 ] ]
  },
  "gun.manta.tail": {
   "file": "sfx-gun-manta",
   "takes": [
    [ 2.8, 0.9, 10.62 ],
    [ 3.73, 0.9, 10.45 ],
    [ 4.66, 0.9, 10.27 ] ]
  },
  "gun.manta.loop": {
   "file": "sfx-gun-manta",
   "takes": [
    [ 5.69, 4.32, 9.94 ] ],
   "loop": true
  },
  "gun.manta.loop.hi": {
   "file": "sfx-gun-manta",
   "takes": [
    [ 10.24, 4.32, 10.27 ] ],
   "loop": true
  },
  "gun.wraith": {
   "file": "sfx-gun-wraith",
   "takes": [
    [ 0.2, 0.62, 9.29 ],
    [ 0.85, 0.62, 10.12 ],
    [ 1.5, 0.62, 8.37 ],
    [ 2.15, 0.62, 9.22 ] ]
  },
  "gun.wraith.tail": {
   "file": "sfx-gun-wraith",
   "takes": [
    [ 2.8, 0.9, 10.37 ],
    [ 3.73, 0.9, 9.71 ],
    [ 4.66, 0.9, 11.02 ] ]
  },
  "gun.wraith.loop": {
   "file": "sfx-gun-wraith",
   "takes": [
    [ 5.69, 4.32, 11.23 ] ],
   "loop": true
  },
  "gun.wraith.loop.hi": {
   "file": "sfx-gun-wraith",
   "takes": [
    [ 10.24, 4.32, 10.91 ] ],
   "loop": true
  },
  "reactor.open": {
   "file": "sfx-aurelia",
   "takes": [
    [ 0.2, 2.2, 8.96 ] ]
  },
  "reactor.break": {
   "file": "sfx-aurelia",
   "takes": [
    [ 2.43, 3, 8.47 ] ]
  },
  "aurelia.shot": {
   "file": "sfx-aurelia",
   "takes": [
    [ 5.46, 0.62, 7.82 ],
    [ 6.11, 0.62, 7.72 ],
    [ 6.76, 0.62, 7.44 ],
    [ 7.41, 0.62, 7.88 ] ]
  },
  "thunder": {
   "file": "sfx-weather",
   "takes": [
    [ 0.2, 4, 12.38 ],
    [ 4.23, 4, 12.01 ],
    [ 8.26, 4, 12.26 ] ]
  }
 },
 "ambience": {
  "reef": {
   "file": "amb-reef",
   "at": 0.5,
   "seconds": 30,
   "level": 16.85
  },
  "harbour": {
   "file": "amb-harbour",
   "at": 0.5,
   "seconds": 24,
   "level": 19.33
  },
  "furnace": {
   "file": "amb-furnace",
   "at": 0.5,
   "seconds": 11,
   "level": 16.62
  },
  "engine": {
   "file": "amb-engine",
   "at": 0.5,
   "seconds": 6,
   "level": 11.5
  }
 }
};
