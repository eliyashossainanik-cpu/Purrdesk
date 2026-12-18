import { SOUND_MIXES } from '../data/catalog';
import type { SoundId } from '../types/mokataps';

export type TimeBucket = 'morning' | 'afternoon' | 'evening' | 'night';

export type FlowState = 'warming-up' | 'steady' | 'deep-flow' | 'fatigue';

export interface SessionSample {
  id: string;
  timestamp: number;
  bucket: TimeBucket;
  plannedMinutes: number;
  completedMinutes: number;
  swats: number;
  mixId: string | null;
  completed: boolean;
}

export interface MixBanditArm {
  pulls: number;
  rewardSum: number;
}

export interface FocusMlModel {
  sessions: SessionSample[];
  mixArms: Record<string, MixBanditArm>;
  optimalMinutesEma: number;
}

export function getTimeBucket(date: Date = new Date()): TimeBucket {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
}

export function formatBucketLabel(bucket: TimeBucket): string {
  switch (bucket) {
    case 'morning':
      return 'Morning (5 AM – 12 PM)';
    case 'afternoon':
      return 'Afternoon (12 – 5 PM)';
    case 'evening':
      return 'Evening (5 – 10 PM)';
    case 'night':
      return 'Night (10 PM – 5 AM)';
  }
}

export function createSeedMlModel(): FocusMlModel {
  const now = Date.now();
  const hourMs = 3600 * 1000;
  return {
    optimalMinutesEma: 28,
    mixArms: {
      'rainy-night': { pulls: 5, rewardSum: 4.3 },
      'deep-focus': { pulls: 4, rewardSum: 3.7 },
      seaside: { pulls: 2, rewardSum: 1.5 },
      countryside: { pulls: 2, rewardSum: 1.4 },
      'by-the-fire': { pulls: 3, rewardSum: 2.3 },
      'evening-fields': { pulls: 1, rewardSum: 0.7 },
    },
    sessions: [
      { id: 's1', timestamp: now - 48 * hourMs, bucket: 'morning', plannedMinutes: 25, completedMinutes: 25, swats: 0, mixId: 'deep-focus', completed: true },
      { id: 's2', timestamp: now - 36 * hourMs, bucket: 'evening', plannedMinutes: 30, completedMinutes: 30, swats: 1, mixId: 'rainy-night', completed: true },
      { id: 's3', timestamp: now - 24 * hourMs, bucket: 'afternoon', plannedMinutes: 25, completedMinutes: 20, swats: 2, mixId: 'seaside', completed: false },
      { id: 's4', timestamp: now - 16 * hourMs, bucket: 'morning', plannedMinutes: 30, completedMinutes: 30, swats: 0, mixId: 'deep-focus', completed: true },
      { id: 's5', timestamp: now - 10 * hourMs, bucket: 'morning', plannedMinutes: 25, completedMinutes: 25, swats: 0, mixId: 'rainy-night', completed: true },
    ],
  };
}

/**
 * Computes a normalized reward in [0, 1] for a focus session:
 * rewards full completion and penalizes distraction swats.
 */
export function scoreSessionReward(sample: Omit<SessionSample, 'id' | 'timestamp'>): number {
  const ratio = sample.plannedMinutes > 0 ? Math.min(1, sample.completedMinutes / sample.plannedMinutes) : 0;
  const distractionPenalty = Math.min(0.45, sample.swats * 0.12);
  const completionBonus = sample.completed ? 0.15 : 0;
  return Math.max(0.05, Math.min(1, ratio * 0.85 + completionBonus - distractionPenalty));
}

/**
 * Online learning update (Exponential Moving Average + UCB1 bandit arm update).
 * Runs 100% locally in TypeScript — zero network or external API calls.
 */
export function updateFocusModel(
  model: FocusMlModel,
  sample: Omit<SessionSample, 'id' | 'timestamp'>,
  now: number = Date.now(),
): FocusMlModel {
  const reward = scoreSessionReward(sample);
  const entry: SessionSample = {
    ...sample,
    id: `ml-${now}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now,
  };

  // Adaptive optimal duration EMA: nudge longer when distraction-free & completed,
  // nudge shorter when interrupted or swatted.
  const targetMinutes = sample.completed && sample.swats === 0
    ? Math.min(50, sample.plannedMinutes + 5)
    : sample.swats >= 2 || !sample.completed
      ? Math.max(15, sample.plannedMinutes - 5)
      : sample.plannedMinutes;

  const alpha = 0.3;
  const nextEma = Math.round(
    Math.max(15, Math.min(50, model.optimalMinutesEma * (1 - alpha) + targetMinutes * alpha)),
  );

  const nextArms = { ...model.mixArms };
  if (sample.mixId) {
    const prev = nextArms[sample.mixId] ?? { pulls: 0, rewardSum: 0 };
    nextArms[sample.mixId] = {
      pulls: prev.pulls + 1,
      rewardSum: prev.rewardSum + reward,
    };
  }

  return {
    sessions: [entry, ...model.sessions].slice(0, 60),
    mixArms: nextArms,
    optimalMinutesEma: nextEma,
  };
}

/**
 * Predicts the highest-utility ambient sound mix using UCB1 (Upper Confidence Bound)
 * multi-armed bandit scoring.
 */
export function recommendSoundMix(model: FocusMlModel): { mixId: string; mixName: string; meanScore: number } {
  const totalPulls = Math.max(
    1,
    Object.values(model.mixArms).reduce((sum, arm) => sum + arm.pulls, 0),
  );

  let bestId = SOUND_MIXES[0].id;
  let bestUcb = -1;
  let bestMean = 0.7;

  for (const mix of SOUND_MIXES) {
    const arm = model.mixArms[mix.id];
    if (!arm || arm.pulls === 0) {
      return { mixId: mix.id, mixName: mix.name, meanScore: 0.75 };
    }
    const mean = arm.rewardSum / arm.pulls;
    const explore = Math.sqrt((2 * Math.log(totalPulls)) / arm.pulls) * 0.14;
    const ucb = mean + explore;
    if (ucb > bestUcb) {
      bestUcb = ucb;
      bestId = mix.id;
      bestMean = mean;
    }
  }

  const found = SOUND_MIXES.find((m) => m.id === bestId) ?? SOUND_MIXES[0];
  return {
    mixId: found.id,
    mixName: found.name,
    meanScore: Math.round(bestMean * 100) / 100,
  };
}

/**
 * Identifies the user's strongest time-of-day window using Laplace-smoothed mean reward.
 */
export function findBestTimeBucket(model: FocusMlModel): {
  bucket: TimeBucket;
  label: string;
  sessionCount: number;
  completionRate: number;
} {
  const buckets: TimeBucket[] = ['morning', 'afternoon', 'evening', 'night'];
  const priorWeight = 1;
  const priorMean = 0.65;

  let bestBucket: TimeBucket = 'morning';
  let bestScore = -1;
  let bestCount = 0;
  let bestCompletion = 0;

  for (const bucket of buckets) {
    const group = model.sessions.filter((s) => s.bucket === bucket);
    const rewardTotal = group.reduce((sum, s) => sum + scoreSessionReward(s), 0);
    const smoothed = (rewardTotal + priorWeight * priorMean) / (group.length + priorWeight);
    if (smoothed > bestScore) {
      bestScore = smoothed;
      bestBucket = bucket;
      bestCount = group.length;
      bestCompletion =
        group.length > 0
          ? Math.round((group.filter((s) => s.completed).length / group.length) * 100)
          : 0;
    }
  }

  return {
    bucket: bestBucket,
    label: formatBucketLabel(bestBucket),
    sessionCount: bestCount,
    completionRate: bestCompletion,
  };
}

/**
 * Live local keystroke cadence classifier (privacy-preserving: uses timestamps ONLY,
 * never reads or stores character content).
 */
export function classifyTypingFlow(timestampsMs: number[], recentSwats: number = 0): {
  state: FlowState;
  label: string;
  cadenceKpm: number;
  guidance: string;
} {
  if (timestampsMs.length < 4) {
    return {
      state: 'warming-up',
      label: 'Warming up',
      cadenceKpm: 0,
      guidance: 'Start typing to let PurrDesk calibrate your focus rhythm locally.',
    };
  }

  const intervals: number[] = [];
  for (let i = 1; i < timestampsMs.length; i++) {
    const gap = timestampsMs[i] - timestampsMs[i - 1];
    if (gap > 35 && gap < 4000) {
      intervals.push(gap);
    }
  }

  if (intervals.length < 3) {
    return {
      state: 'warming-up',
      label: 'Warming up',
      cadenceKpm: 0,
      guidance: 'Keep a steady pace for a few seconds to measure rhythm.',
    };
  }

  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const variance = intervals.reduce((a, b) => a + (b - mean) ** 2, 0) / intervals.length;
  const cv = Math.sqrt(variance) / mean; // coefficient of variation
  const kpm = Math.round(60000 / mean);

  if (recentSwats >= 2 || (cv > 1.05 && mean > 680)) {
    return {
      state: 'fatigue',
      label: 'Drifting',
      cadenceKpm: kpm,
      guidance: 'Rhythm looks scattered. A 5-minute nap break can reset your focus.',
    };
  }

  if (cv < 0.58 && mean <= 420) {
    return {
      state: 'deep-flow',
      label: 'Deep flow',
      cadenceKpm: kpm,
      guidance: 'Consistent rhythm detected. Keep Focus Guard on and ride the momentum.',
    };
  }

  return {
    state: 'steady',
    label: 'Steady pace',
    cadenceKpm: kpm,
    guidance: 'Good working cadence. Pair with your top ambient mix to stay locked in.',
  };
}

export function getMixSoundList(mixId: string): SoundId[] {
  const mix = SOUND_MIXES.find((m) => m.id === mixId);
  return mix ? (Object.keys(mix.sounds) as SoundId[]) : [];
}
