import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeOf } from '../src/sim/grade.js';

const clear = {
  outcome: 'victory', shipId: 'kestrel', practiceStage: 0, stage: 6, bossesDefeated: 6,
  score: 5.1e6, grazes: 130, accuracy: 0.36, hitsTaken: 16, livesLost: 0, livesRemaining: 4,
};
const lost = { ...clear, outcome: 'gameover', livesRemaining: 0, livesLost: 4 };

test('a grade tells a fine clear from an ordinary, a careless and a costly one', () => {
  assert.equal(gradeOf({ ...clear, score: 6.8e6, grazes: 170, hitsTaken: 6 }), 'S');
  assert.equal(gradeOf(clear), 'A');
  assert.equal(gradeOf({ ...clear, score: 3.9e6, grazes: 180, hitsTaken: 32, livesLost: 1, livesRemaining: 3 }), 'B');
  assert.equal(gradeOf({ ...clear, score: 3e6, hitsTaken: 45, livesLost: 4, livesRemaining: 1 }), 'C');
});

test('a run that ends early is measured by the sectors it flew', () => {
  assert.equal(gradeOf({ ...lost, stage: 1, bossesDefeated: 0, score: 9e4, grazes: 12, hitsTaken: 12, livesLost: 3 }), 'D');
  assert.equal(gradeOf({ ...lost, stage: 3, bossesDefeated: 2, score: 9e5, grazes: 70, hitsTaken: 20 }), 'D');
  assert.equal(gradeOf({ ...lost, stage: 5, bossesDefeated: 4, score: 3e6, grazes: 150, hitsTaken: 28 }), 'C');
  assert.equal(gradeOf({ ...lost, stage: 6, bossesDefeated: 5, score: 3.8e6, grazes: 180, hitsTaken: 34 }), 'C');
});

test('a drill is graded by how clean it was, whatever it scored', () => {
  const drill = { ...clear, practiceStage: 3, stage: 3, bossesDefeated: 1, score: 5e4, grazes: 12, livesRemaining: 3 };
  assert.equal(gradeOf({ ...drill, hitsTaken: 0 }), 'S');
  assert.equal(gradeOf({ ...drill, hitsTaken: 2 }), 'A');
  assert.equal(gradeOf({ ...drill, hitsTaken: 7, livesLost: 1, livesRemaining: 2 }), 'B');
  assert.equal(gradeOf({ ...drill, outcome: 'gameover', bossesDefeated: 0, hitsTaken: 12, livesLost: 3, livesRemaining: 0 }), 'D');
});
