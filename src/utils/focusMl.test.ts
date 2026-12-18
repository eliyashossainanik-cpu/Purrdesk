import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyTypingFlow,
  createSeedMlModel,
  findBestTimeBucket,
  recommendSoundMix,
  scoreSessionReward,
  updateFocusModel,
} from './focusMl';

test('scoreSessionReward rewards clean completion and penalizes swats', () => {
  const clean = scoreSessionReward({
    bucket: 'morning',
    plannedMinutes: 25,
    completedMinutes: 25,
    swats: 0,
    mixId: 'deep-focus',
    completed: true,
  });
  const distracted = scoreSessionReward({
    bucket: 'morning',
    plannedMinutes: 25,
    completedMinutes: 12,
    swats: 3,
    mixId: 'deep-focus',
    completed: false,
  });
  assert.ok(clean > distracted);
  assert.ok(clean <= 1);
  assert.ok(distracted >= 0.05);
});

test('updateFocusModel adapts optimal minutes EMA upward on clean finish and downward on distractions', () => {
  const base = createSeedMlModel();
  const initial = base.optimalMinutesEma;

  const better = updateFocusModel(base, {
    bucket: 'morning',
    plannedMinutes: 30,
    completedMinutes: 30,
    swats: 0,
    mixId: 'deep-focus',
    completed: true,
  });
  assert.ok(better.optimalMinutesEma >= initial);

  const shorter = updateFocusModel(base, {
    bucket: 'afternoon',
    plannedMinutes: 25,
    completedMinutes: 10,
    swats: 3,
    mixId: 'seaside',
    completed: false,
  });
  assert.ok(shorter.optimalMinutesEma <= initial);
});

test('recommendSoundMix and findBestTimeBucket return valid offline predictions', () => {
  const model = createSeedMlModel();
  const mix = recommendSoundMix(model);
  assert.ok(mix.mixId.length > 0);
  assert.ok(mix.mixName.length > 0);

  const best = findBestTimeBucket(model);
  assert.equal(best.bucket, 'morning');
  assert.ok(best.completionRate >= 0 && best.completionRate <= 100);
});

test('classifyTypingFlow detects deep-flow, drifting, and warming-up from timestamps only', () => {
  assert.equal(classifyTypingFlow([100, 200]).state, 'warming-up');

  // Consistent fast intervals -> deep-flow
  const fastSteady = [0, 180, 365, 540, 725, 905, 1085, 1270];
  assert.equal(classifyTypingFlow(fastSteady, 0).state, 'deep-flow');

  // Distractions / swats -> fatigue/drifting
  assert.equal(classifyTypingFlow(fastSteady, 2).state, 'fatigue');
});
