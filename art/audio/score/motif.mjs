export const MOTIF = 'A4:3 D5:3 E5:2 | A5:5 G5:1 F#5:2 | E5:8';
export const MOTIF_MINOR = 'A4:3 D5:3 E5:2 | A5:5 G5:1 F5:2 | E5:8';
export const slow = text => text.replace(/:([\d.]+)/g, (_, d) => ':' + Number(d) * 2);
export const THEME_A = `A4:3 D5:3 E5:2 | A5:5 G5:1 F#5:2 | E5:6 F#5:1 E5:1 | D5:3 C#5:3 B4:2
  | A4:3 D5:3 E5:2 | A5:5 B5:1 A5:2 | C6:3 B5:3 G5:2 | A5:8`;
export const THEME_A2 = `A4:3 D5:3 E5:2 | A5:5 G5:1 F#5:2 | E5:6 F#5:1 E5:1 | D5:3 C#5:3 B4:2
  | A4:3 D5:3 E5:2 | A5:5 B5:1 A5:2 | C6:3 B5:3 A5:2 | D6:7 r:1`;
export const COUNTER_A = `r:6 D4:1 E4:1 | B3:3 D4:3 G4:2 | A4:3 G4:1 E4:4 | F#4:4 E4:2 D4:2
  | r:6 A4:1 B4:1 | D5:3 B4:3 G4:2 | E4:3 G4:3 B4:2 | A4:4 F#4:4`;
export const CHORUS = `B4:2 D5:2 B5:4 | A5:3 E5:5 | C#5:2 E5:2 C#6:4 | B5:3 F#5:5
  | D6:3 B5:3 G5:2 | C#6:3 A5:3 E5:2 | F#5:3 G5:1 F#5:2 E5:2 | D5:8
  | B4:2 D5:2 B5:4 | A5:3 E5:3 A5:2 | A#5:3 C#6:5 | D6:3 C#6:1 B5:4
  | G5:2 B5:2 D6:4 | D6:3 C6:3 Bb5:2 | C6:3 D6:3 E6:2 | D6:8`;
export const SOAR = `${slow(MOTIF)} | F#5:8 | C#5:4 D5:4 | ${slow('A4:3 D5:3 E5:2 | A5:5 B5:1 C#6:2')} | D6:8 | C6:4 E6:4 | D6:14 r:2`;
export const VILLAIN = `${MOTIF_MINOR} | F5:3 E5:3 D5:2
  | A4:3 D5:3 E5:2 | Bb5:5 A5:1 G5:2 | G5:3 F5:3 Eb5:2 | A5:6^ E5:2`;
export const DOOM = `${slow(MOTIF_MINOR)} | F5:8 | E5:4 C#5:4`;

export const HAMMER = `r:7 D4:3 G4:3 A4:2 D5:5 C5:1 Bb4:2 A4:6 G4:1 F4:1 D4:3 G4:3 A4:2 D5:5 Eb5:1 D5:2 C5:3 Bb4:3 G4:2 A4:5 F#4:4`;
export const HAMMER_LIFT = HAMMER.replace('F#4:4', 'F4:4');
export const LAMPS = `D5:3 F5:3 Bb5:2 | A5:5 G5:1 F5:2 | G5:5 A5:1 Bb5:2 | G5:8 | D5:3 F5:3 Bb5:2 | C6:5 Bb5:1 A5:2 | Bb5:3 G5:3 Eb5:2 | C5:3 F5:5
  | Bb5:3 D6:5 | C6:2 Bb5:2 G5:4 | F5:3 Bb5:3 C6:2 | A5:6 F5:2 | Eb5:3 G5:3 C6:2 | Bb5:3 C6:3 D6:2 | C6:8 | C6:2 A5:2 F#5:4`;
export const MOTIF_G = 'D4:3 G4:3 A4:2 | D5:5 C5:1 Bb4:2 | A4:8';
export const BREAKER = `${slow(MOTIF_G)} | G4:8 | F#4:8 | D4:3 G4:3 A4:2 | Bb4:5 A4:1 G4:2 | A4:3 C5:3 D5:2 | Eb5:5 D5:1 C5:2 | D5:8 | C5:3 Bb4:3 A4:2 | G4:3 A4:3 Bb4:2 | A4:4 F#4:4`;
const FURNACE_CALL = 'D4:3 G4:3 A4:2 | D5:5 C5:1 Bb4:1 A4:1 | A4:6 G4:2 | F#4:6 D4:2 | D4:3 A4:3 Bb4:2 | C5:5 D5:1 Eb5:2';
export const FURNACE = `${FURNACE_CALL} | Eb4:3 G4:3 Bb4:2 | D5:3^ D5:3 D5:2`;
export const FURNACE_ANSWER = `${FURNACE_CALL} | F#4:3 A4:5`;

export const CROWN_BENT = `G#4:3 D5:3 D#5:2 | A5:5 G#5:1 E5:2 | D5:7 r:1 | r:4 C#5:2 B4:2
  | G#4:3 D5:3 D#5:2 | A5:5 B5:1 A5:2 | G#5:3 E5:3 C#5:2 | C#5:4 D#5:4`;
export const CROWN_TRUE = `G#4:3 C#5:3 D#5:2 | G#5:5 F#5:1 E5:2 | D#5:8 | E5:3 C#5:3 B4:2
  | G#4:3 C#5:3 D#5:2 | G#5:5 A5:1 G#5:2 | B5:3 A5:3 F#5:2 | G#5:8 | C#6:5 B5:1 A5:2 | A5:3 E5:5 | F#5:3 A5:3 B5:2 | G#5:8`;
export const CROWN_FALL = `C#5:3 G#4:3 F#4:2 | C#4:5 D4:1 E4:2 | F#4:8 | A4:3 G#4:3 D4:2
  | C#5:3 G#4:3 F#4:2 | C#4:5 E4:1 G#4:2 | A4:3 F#4:3 D4:2 | G#4:8`;
export const CROWN_OVER = `G#4:3 C#5:3 D#5:2 | G#5:5 F#5:1 E5:2 | D#5:8 | C#5:3 D#5:3 E5:2
  | G#4:3 C#5:3 D#5:2 | G#5:5 A5:1 B5:2 | C#6:3 B5:3 A5:2 | B#5:3 G#5:5`;
export const CROWN_FALL_LOW = `C#4:3 G#3:3 F#3:2 | C#3:5 D#3:1 E3:2 | F#3:8 | A3:3 F#3:3 C#3:2
  | C#4:3 G#3:3 F#3:2 | E3:5 F#3:1 G#3:2 | A3:3 E3:3 F#3:2 | G#3:8`;

export const SHANTY = `B4:4 E5:5 F#5:3 | B5:6 A5:2 G5:4 | F#5:12 | r:12 | B4:4 E5:5 F#5:3 | B5:6 C6:2 B5:4 | D6:4 C6:5 A5:3 | B5:9 r:3
  | G5:4 E5:5 C5:3 | A5:6 F#5:2 D5:4 | B5:6 G5:2 E5:4 | E5:9 r:3 | C6:4 A5:5 E5:3 | G5:6 E5:2 C5:4 | F#5:4 B5:5 A5:3 | F#5:12`;
export const SHANTY_REPLY = `r:24 | r:3 B3:2 A3:1 F#3:2 A3:1 B3:3 | B3:3 G3:2 F#3:1 E3:6 | r:36 | r:3 B3:3 C#4:2 D#4:4`;
export const HAUL = `E5:6 D5:2 B4:4 | C5:4 E5:5 G5:3 | B5:6 A5:2 G5:4 | A5:9 F#5:3 | G5:6 F#5:2 E5:4 | E5:4 G5:5 C6:3 | C6:6 B5:2 A5:4 | B5:12
  | B4:8 E5:10 F#5:6 | B5:14 A5:4 G5:6 | F#5:24 | E5:4 G5:5 A5:3 | B5:12`;
export const LEVIATHAN_DEEP = `B2:12 E3:12 F#3:8 | B3:20 A3:4 G3:8 | F#3:31 r:1`;
export const LEVIATHAN_RISE = `B4:3 E5:3 F#5:2 | B5:5 A5:1 G5:2 | F#5:3 G5:3 E5:2 | D5:3 F#5:3 A5:2 | B5:5 D6:1 B5:2 | A5:3 B5:3 G5:2
  | B4:3 E5:3 F#5:2 | G5:5 B5:1 G5:2 | F#5:3 D5:3 B4:2 | A5:3 F#5:3 D5:2 | D#5:3 F#5:3 B5:2 | B5:8`;

export const FORGE = `F#4:3 B4:3 C#5:2 | F#5:5 E#5:1 D#5:2 | C#5:7 r:1 | r:4 D#5:2 E#5:2 | F#4:3 B4:3 C#5:2 | F#5:5 G#5:1 F#5:2 | A#5:3 G#5:3 E#5:2 | F#5:8
  | D#5:3 B4:3 G#4:2 | G#5:5 F#5:1 E5:2 | F#5:3 D#5:3 B4:2 | C#5:6 F#4:2 | D#5:3 B4:3 G#5:2 | B5:5 A#5:1 G#5:2 | G#5:3 E#5:3 C#5:2 | F#5:3 C#6:5`;
export const HEROIC = `G#5:2 B5:2 B5:4 | A#5:3 F#5:5 | F#5:2 A#5:2 D#6:4 | B5:3 G#5:5 | G#5:3 B5:3 E6:2 | C#6:3 A#5:3 F#5:2 | D#6:8 | B5:3 C#6:3 D#6:2
  | E6:5 D#6:1 B5:2 | C#6:3 A#5:5 | A#5:3 C#6:3 D#6:2 | D#6:5 B5:3 | E6:3 D#6:3 B5:2 | D6:3 B5:3 G5:2 | E6:3 C#6:3 A5:2 | D#6:7 r:1`;
export const HALCYON_SONG = `F#4:3 B4:3 C#5:2 | F#5:5 E5:1 D5:2 | C#5:8 | A#4:3 C#5:3 E5:2 | F#4:3 B4:3 C#5:2 | F#5:5 G5:1 F#5:2 | B5:3 A5:3 G5:2 | A#5:3 F#5:5
  | D5:3 G5:3 B5:2 | A5:5 G5:1 E5:2 | F#5:3 D5:3 B4:2 | D5:4 F#5:4 | G5:3 E5:3 B4:2 | D5:5 E5:1 D5:2 | E5:3 G5:3 B5:2 | A#5:4 C#6:4`;
export const HALCYON_TRUE = `F#5:3 B5:3 C#6:2 | F#6:5 E6:1 D6:2 | C#6:5 B5:3 | A#5:3 C#6:5 | D6:3 B5:3 G5:2 | C#6:3 A5:3 E5:2 | G5:3 B5:3 E6:2 | C#6:4 A#5:4`;

export const BACKWARDS = `E5:8 | F5:2 G5:1 A5:5 | E5:2 D5:3 A4:3 | r:8 | E5:8 | F5:2 G5:1 A5:5 | E5:2 D5:3 A4:3 | A4:8`;
export const LIMB = `A4:3 D5:3 E5:2 | A5:5 G5:1 F#5:2 | E5:7 r:1 | r:4 D5:2 E5:2 | A4:3 D5:3 E5:2 | A5:5 B5:1 C#6:2 | D6:5 B5:3 | A5:8`;
export const SUNRISE = `${slow(MOTIF)} | F#5:3 G5:3 A5:2 | B5:5 A5:3 | ${slow('A4:3 D5:3 E5:2 | A5:5 B5:1 C#6:2')} | D6:8 | C6:4 E6:4 | D6:3 B5:5 | E6:8`;
export const MIRROR = `A4:3 D5:3 E5:2 | A5:5 G5:1 F5:2 | E5:8 | F5:3 E5:3 C#5:2 | A4:3 D5:3 E5:2 | Bb5:5 A5:1 G5:2 | G5:3 F5:3 D5:2 | E5:4 C#5:4`;
export const MIRROR_LOW = `D4:3 A3:3 G3:2 | D3:5 E3:1 F3:2 | G3:8 | A3:3 G3:3 E3:2 | D4:3 A3:3 G3:2 | D3:5 F3:1 G3:2 | Bb3:3 A3:3 F3:2 | A3:8`;
export const RESOLVED = 'A4:3 D5:3 E5:2 | A5:5 G5:1 F#5:2 | D5:8';
