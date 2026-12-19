import type { DayKey, DayStat, TodoTask } from '../types/mokataps';

const STORAGE_KEY = 'mokataps_state_v1';

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isFocusWorkMode(mode: string): boolean {
  return mode === 'focus' || mode === 'stopwatch';
}

export function clampMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) return 25;
  return Math.min(90, Math.max(1, Math.round(minutes)));
}

export function getTodayDayKey(date: Date = new Date()): DayKey {
  const map: DayKey[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return map[date.getDay()];
}

export function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .trim();
}

export function isBlockedDomain(domain: string, blocklist: string[]): boolean {
  const clean = normalizeDomain(domain);
  if (!clean) return false;
  return blocklist.some((entry) => {
    const rule = normalizeDomain(entry);
    if (!rule) return false;
    return clean === rule || clean.endsWith(`.${rule}`);
  });
}

export interface CompleteTaskResult {
  tasks: TodoTask[];
  activeTaskId: string | null;
  completedTitle: string | null;
}

export function completeTaskAndAdvance(
  tasks: TodoTask[],
  activeTaskId: string | null,
  targetTaskId: string,
  now: number = Date.now(),
): CompleteTaskResult {
  const target = tasks.find((t) => t.id === targetTaskId);
  if (!target) {
    return { tasks, activeTaskId, completedTitle: null };
  }

  const nextDone = !target.done;
  const updated = tasks.map((t) =>
    t.id === targetTaskId
      ? { ...t, done: nextDone, completedAt: nextDone ? now : undefined }
      : t,
  );

  let nextActiveId = activeTaskId;
  if (nextDone && activeTaskId === targetTaskId) {
    const nextQueued = updated.find((t) => !t.done);
    nextActiveId = nextQueued ? nextQueued.id : null;
  } else if (!nextDone && !activeTaskId) {
    nextActiveId = targetTaskId;
  }

  return {
    tasks: updated,
    activeTaskId: nextActiveId,
    completedTitle: nextDone ? target.title : null,
  };
}

export function addTaskItem(
  tasks: TodoTask[],
  activeTaskId: string | null,
  rawTitle: string,
  id: string = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  now: number = Date.now(),
): { tasks: TodoTask[]; activeTaskId: string | null; added: TodoTask | null } {
  const title = rawTitle.trim();
  if (!title) {
    return { tasks, activeTaskId, added: null };
  }
  const newTask: TodoTask = {
    id,
    title,
    done: false,
    createdAt: now,
  };
  const nextTasks = [...tasks, newTask];
  const nextActiveId = activeTaskId ?? id;
  return { tasks: nextTasks, activeTaskId: nextActiveId, added: newTask };
}

export function recordFocusMinutes(
  weekStats: DayStat[],
  dayKey: DayKey,
  minutes: number,
  incrementSession: boolean = true,
): DayStat[] {
  const delta = Math.max(0, Math.round(minutes));
  return weekStats.map((entry) =>
    entry.day === dayKey
      ? {
          ...entry,
          minutes: entry.minutes + delta,
          sessions: entry.sessions + (incrementSession ? 1 : 0),
        }
      : entry,
  );
}

export function recordCompletedTaskStat(
  weekStats: DayStat[],
  dayKey: DayKey,
  taskTitle: string,
): DayStat[] {
  const title = taskTitle.trim();
  if (!title) return weekStats;
  return weekStats.map((entry) => {
    if (entry.day !== dayKey) return entry;
    if (entry.completedTasks.includes(title)) return entry;
    return {
      ...entry,
      completedTasks: [title, ...entry.completedTasks],
    };
  });
}

export function getWeeklyTotals(weekStats: DayStat[], pendingTasksCount: number) {
  const totalMinutes = weekStats.reduce((sum, d) => sum + d.minutes, 0);
  const totalSessions = weekStats.reduce((sum, d) => sum + d.sessions, 0);
  const doneCount = weekStats.reduce((sum, d) => sum + d.completedTasks.length, 0);
  const totalPlanned = doneCount + pendingTasksCount;
  return { totalMinutes, totalSessions, doneCount, totalPlanned };
}

export function computeStreak(weekStats: DayStat[], fallback: number = 0): number {
  let maxRun = 0;
  let current = 0;
  for (const day of weekStats) {
    if (day.minutes > 0 || day.completedTasks.length > 0) {
      current += 1;
      if (current > maxRun) maxRun = current;
    } else {
      current = 0;
    }
  }
  return Math.max(maxRun, fallback);
}

export function formatMinutesHuman(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function loadPersisted<T>(fallback: T): T {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export function savePersisted<T>(data: T): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors gracefully
  }
}
