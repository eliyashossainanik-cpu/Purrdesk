import { useState } from 'react';
import { Check, Flame, Sparkles, Timer, Volume2 } from 'lucide-react';
import type { DayKey, DayStat } from '../types/mokataps';
import type { FlowState, FocusMlModel } from '../utils/focusMl';
import { findBestTimeBucket, recommendSoundMix } from '../utils/focusMl';
import { formatMinutesHuman, getTodayDayKey, getWeeklyTotals } from '../utils/logic';

interface StatsViewProps {
  weekStats: DayStat[];
  pendingTasksCount: number;
  streakDays: number;
  keystrokesToday: number;
  tabsSwattedToday: number;
  mlModel: FocusMlModel;
  flowState: { state: FlowState; label: string; cadenceKpm: number; guidance: string };
  onApplyRecommendedMinutes: (minutes: number) => void;
  onApplyRecommendedMix: (mixId: string) => void;
}

export function StatsView({
  weekStats,
  pendingTasksCount,
  streakDays,
  keystrokesToday,
  tabsSwattedToday,
  mlModel,
  flowState,
  onApplyRecommendedMinutes,
  onApplyRecommendedMix,
}: StatsViewProps) {
  const today = getTodayDayKey();
  const [selectedDay, setSelectedDay] = useState<DayKey>(
    weekStats.some((d) => d.day === today) ? today : 'Thu',
  );

  const { totalMinutes, totalSessions, doneCount, totalPlanned } = getWeeklyTotals(
    weekStats,
    pendingTasksCount,
  );
  const maxMinutes = Math.max(30, ...weekStats.map((d) => d.minutes));
  const currentDayStat = weekStats.find((d) => d.day === selectedDay) ?? weekStats[0];

  const recommendedMix = recommendSoundMix(mlModel);
  const bestBucket = findBestTimeBucket(mlModel);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-4xl font-semibold text-ink">
          Your <span className="text-accent">stats.</span>
        </h1>
        <p className="text-xs sm:text-base text-ink-soft mt-1.5">
          You&apos;re on a <span className="font-bold text-ink">{streakDays}-day streak</span>. Keep it going! Tap any day to see what you finished.
        </p>
      </div>

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface rounded-2xl border border-warm p-4">
          <p className="text-xs font-semibold text-ink-muted">Weekly focus</p>
          <p className="font-display text-2xl font-semibold text-ink mt-1 tabular-nums">
            {formatMinutesHuman(totalMinutes)}
          </p>
          <p className="text-xs text-ink-muted mt-0.5 tabular-nums">{totalSessions} sessions</p>
        </div>
        <div className="bg-surface rounded-2xl border border-warm p-4">
          <p className="text-xs font-semibold text-ink-muted">Current streak</p>
          <p className="font-display text-2xl font-semibold text-ink mt-1 tabular-nums flex items-center gap-1.5">
            <Flame className="w-5 h-5 text-accent" />
            {streakDays} days
          </p>
          <p className="text-xs text-ink-muted mt-0.5">Keep the chain going</p>
        </div>
        <div className="bg-surface rounded-2xl border border-warm p-4">
          <p className="text-xs font-semibold text-ink-muted">Key taps today</p>
          <p className="font-display text-2xl font-semibold text-ink mt-1 tabular-nums">
            {keystrokesToday}
          </p>
          <p className="text-xs text-ink-muted mt-0.5">Count only, never text</p>
        </div>
        <div className="bg-surface rounded-2xl border border-warm p-4">
          <p className="text-xs font-semibold text-ink-muted">Tabs swatted</p>
          <p className="font-display text-2xl font-semibold text-ink mt-1 tabular-nums">
            {tabsSwattedToday}
          </p>
          <p className="text-xs text-ink-muted mt-0.5">Blocked by Focus Guard</p>
        </div>
      </div>

      {/* Main grid: Week selector + Focus Coach */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-surface rounded-2xl border border-warm p-6 space-y-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">
              This week · {doneCount} of {totalPlanned} done
            </h2>
            <span className="text-xs text-ink-muted">Tap a day</span>
          </div>

          {/* 7-day interactive selector */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {weekStats.map((day) => {
              const selected = day.day === selectedDay;
              const isToday = day.day === today;
              return (
                <button
                  key={day.day}
                  type="button"
                  onClick={() => setSelectedDay(day.day)}
                  aria-pressed={selected}
                  className={`flex flex-col items-center justify-center py-2.5 sm:py-3 rounded-xl border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-ink border-ink text-canvas'
                      : 'bg-canvas border-warm text-ink hover:bg-soft'
                  }`}
                >
                  <span className={`text-[10px] sm:text-[11px] font-semibold ${selected ? 'opacity-80' : 'text-ink-muted'}`}>
                    {day.day}
                  </span>
                  <span className="font-display text-base sm:text-lg font-semibold tabular-nums mt-0.5">
                    {day.completedTasks.length > 0 ? day.completedTasks.length : '–'}
                  </span>
                  <span
                    className={`text-[8px] font-bold tracking-wider uppercase mt-0.5 ${
                      isToday ? (selected ? 'text-[#F4C54C]' : 'text-accent') : 'invisible'
                    }`}
                  >
                    Today
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected day details */}
          <div className="pt-4 border-t border-subtle space-y-3">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                {currentDayStat.label}
              </h3>
              <span className="text-xs text-ink-muted tabular-nums">
                {currentDayStat.completedTasks.length} done · {currentDayStat.minutes} min focused
              </span>
            </div>

            {currentDayStat.completedTasks.length === 0 ? (
              <p className="text-sm text-ink-muted py-3">
                No completed tasks logged for {currentDayStat.label} yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {currentDayStat.completedTasks.map((title, idx) => (
                  <li
                    key={`${title}-${idx}`}
                    className="flex items-center gap-2.5 text-sm text-ink"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#6FA37A] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    <span>{title}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 7-day bar chart */}
          <div className="pt-4 border-t border-subtle">
            <p className="text-xs font-semibold text-ink-muted mb-4">Minutes focused (7 days)</p>
            <div className="grid grid-cols-7 gap-2 items-end h-32">
              {weekStats.map((day) => {
                const pct = Math.max(day.minutes > 0 ? 12 : 3, Math.round((day.minutes / maxMinutes) * 100));
                const isSelected = day.day === selectedDay;
                return (
                  <div key={day.day} className="flex flex-col items-center justify-end h-full gap-1.5">
                    <span className="text-[11px] font-mono-tabular text-ink-muted">
                      {day.minutes > 0 ? `${day.minutes}m` : ''}
                    </span>
                    <div
                      className={`w-full max-w-[36px] rounded-t-lg transition-colors ${
                        isSelected
                          ? 'bg-accent'
                          : day.minutes > 0
                            ? 'bg-[#E9B09A]'
                            : 'bg-deep'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                    <span className="text-[11px] font-semibold text-ink-soft">{day.day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: On-Device ML Focus Coach */}
        <div className="lg:col-span-5 bg-soft rounded-2xl border border-warm p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-accent text-xs font-semibold mb-1">
              <Sparkles className="w-4 h-4" />
              <span>On-device Focus Coach</span>
            </div>
            <h2 className="font-display text-xl font-semibold text-ink">
              Learned offline from your rhythm
            </h2>
            <p className="text-xs text-ink-soft mt-1">
              Runs locally with moving-average duration adaptation, UCB1 sound-mix scoring, and timestamp-only cadence tracking. No internet or server used.
            </p>
          </div>

          <div className="space-y-3">
            {/* Optimal session duration */}
            <div className="bg-surface rounded-xl border border-warm p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-ink-muted">Suggested focus length</p>
                <p className="font-display text-xl font-semibold text-ink tabular-nums">
                  {mlModel.optimalMinutesEma} minutes
                </p>
              </div>
              <button
                type="button"
                onClick={() => onApplyRecommendedMinutes(mlModel.optimalMinutesEma)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-ink text-canvas text-xs font-semibold hover:bg-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Timer className="w-3.5 h-3.5" />
                Set timer
              </button>
            </div>

            {/* Recommended Sound Mix */}
            <div className="bg-surface rounded-xl border border-warm p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-ink-muted">Best-performing sound mix</p>
                <p className="font-display text-lg font-semibold text-ink">
                  {recommendedMix.mixName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onApplyRecommendedMix(recommendedMix.mixId)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-accent-soft text-accent text-xs font-semibold hover:bg-accent-soft transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Play mix
              </button>
            </div>

            {/* Best Time Bucket */}
            <div className="bg-surface rounded-xl border border-warm p-4">
              <p className="text-xs font-semibold text-ink-muted">Strongest time of day</p>
              <p className="font-display text-lg font-semibold text-ink mt-0.5">
                {bestBucket.label}
              </p>
              <p className="text-xs text-ink-soft mt-1 tabular-nums">
                {bestBucket.sessionCount} tracked sessions · {bestBucket.completionRate}% completion rate
              </p>
            </div>

            {/* Live Typing Flow */}
            <div className="bg-surface rounded-xl border border-warm p-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-ink-muted">Live typing rhythm</p>
                {flowState.cadenceKpm > 0 && (
                  <span className="font-mono-tabular text-xs text-ink-muted">
                    {flowState.cadenceKpm} keys/min
                  </span>
                )}
              </div>
              <p className="font-display text-lg font-semibold text-ink mt-0.5">
                {flowState.label}
              </p>
              <p className="text-xs text-ink-soft mt-1">{flowState.guidance}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
