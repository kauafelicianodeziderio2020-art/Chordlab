import test from 'node:test';
import assert from 'node:assert/strict';
import { build, identify, transpose, field, analyzeKey, CHORDS } from './theory.js';
const name = s => identify(s.split(' '))[0].name;
test('acordes e inversões', () => {
  assert.equal(name('C E G'), 'C'); assert.equal(name('E G C'), 'C/E');
  assert.equal(name('B D F Ab'), 'Bdim7'); assert.equal(name('C E Bb D'), 'C9');
  assert.ok(identify(['A','C','E','G']).some(c => c.name === 'C6/A'));
});
test('enarmonia e intervalos', () => {
  assert.deepEqual(build('F#', CHORDS['']), ['F#','A#','C#']);
  assert.deepEqual(build('C', CHORDS.dim7), ['C','Eb','Gb','Bbb']);
});
test('transposição preserva formato', () => {
  assert.equal(transpose('C  Am7 | F/A G7b9', 'C', 'D').result, 'D  Bm7 | G/B A7b9');
  assert.deepEqual(transpose('C xyz', 'C', 'D').bad, ['xyz']);
});
test('escalas, campo e tonalidade', () => {
  assert.deepEqual(field('C','Maior').map(c => c.chord), ['C','Dm','Em','F','G','Am','Bdim']);
  assert.equal(field('A','Menor harmônico',true)[4].chord, 'E7');
  assert.equal(analyzeKey('C Am F G C')[0].name, 'C maior');
  assert.equal(analyzeKey('Am Dm E7 Am')[0].name, 'A menor');
});
