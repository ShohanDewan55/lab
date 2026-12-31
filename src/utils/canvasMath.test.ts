import test from 'node:test';
import assert from 'node:assert/strict';
import { formatMetricValue, heatColor, projectPoint3D } from './canvasMath';
import { ALL_SUBTYPES, buildDefaultParams } from '../config/presets';
import { LEARNING_LIBRARY } from '../data/learningContent';

test('projectPoint3D projects origin to center coordinates', () => {
  const pt = projectPoint3D(0, 0, 0, 0.5, 0.4, 40, 400, 300);
  assert.equal(pt.sx, 400);
  assert.equal(pt.sy, 300);
  assert.equal(pt.depth, 0);
});

test('heatColor clamps out-of-range inputs and returns valid rgb string', () => {
  assert.match(heatColor(-1), /^rgb\(\d+, \d+, \d+\)$/);
  assert.match(heatColor(0.5, true), /^rgb\(\d+, \d+, \d+\)$/);
  assert.match(heatColor(2.5), /^rgb\(\d+, \d+, \d+\)$/);
});

test('formatMetricValue formats integers, decimals, scientific notation, and nulls cleanly', () => {
  assert.equal(formatMetricValue(null), '—');
  assert.equal(formatMetricValue(42), '42');
  assert.equal(formatMetricValue(3.14159), '3.142');
  assert.equal(formatMetricValue(0.00012), '1.20e-4');
});

test('all 37 simulation presets have valid defaults and complete learning modules', () => {
  assert.equal(ALL_SUBTYPES.length, 37);
  for (const { subtype } of ALL_SUBTYPES) {
    const defaults = buildDefaultParams(subtype);
    assert.ok(Object.keys(defaults).length > 0, `Missing defaults for ${subtype.id}`);

    const guide = LEARNING_LIBRARY[subtype.id];
    assert.ok(guide, `Missing LEARNING_LIBRARY entry for ${subtype.id}`);
    assert.ok(guide.equations.length >= 1, `Missing equations for ${subtype.id}`);
    assert.ok(guide.derivationSteps.length >= 2, `Missing derivation steps for ${subtype.id}`);
    assert.ok(guide.experiments.length >= 1, `Missing experiments for ${subtype.id}`);
    assert.ok(
      guide.quiz.correctIndex >= 0 && guide.quiz.correctIndex < guide.quiz.options.length,
      `Invalid quiz index for ${subtype.id}`,
    );
  }
});
