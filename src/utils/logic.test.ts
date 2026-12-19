import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addTaskItem,
  clampMinutes,
  completeTaskAndAdvance,
  computeStreak,
  formatMinutesHuman,
  formatTimer,
  getWeeklyTotals,
  isBlockedDomain,
  isFocusWorkMode,
  normalizeDomain,
  recordCompletedTaskStat,
  recordFocusMinutes,
} from './logic';
import type { DayStat, TodoTask } from '../types/mokataps';

test('formatTimer pads minutes and seconds cleanly and switches to HH:MM:SS past 1 hour', () => {
  assert.equal(formatTimer(1500), '25:00');
  assert.equal(formatTimer(65), '01:05');
  assert.equal(formatTimer(0), '00:00');
  assert.equal(formatTimer(-12), '00:00');
  assert.equal(formatTimer(3661), '01:01:01');
  assert.equal(isFocusWorkMode('focus'), true);
  assert.equal(isFocusWorkMode('stopwatch'), true);
  assert.equal(isFocusWorkMode('short-break'), false);
  assert.equal(isFocusWorkMode('long-break'), false);
});

test('clampMinutes keeps durations within 1 to 90 minutes', () => {
  assert.equal(clampMinutes(0), 1);
  assert.equal(clampMinutes(25.4), 25);
  assert.equal(clampMinutes(140), 90);
  assert.equal(clampMinutes(Number.NaN), 25);
});

test('normalizeDomain and isBlockedDomain detect exact and subdomain matches', () => {
  assert.equal(normalizeDomain('https://www.YouTube.com/watch?v=abc'), 'youtube.com');
  assert.equal(isBlockedDomain('m.youtube.com', ['youtube.com']), true);
  assert.equal(isBlockedDomain('https://reddit.com/r/cats', ['reddit.com']), true);
  assert.equal(isBlockedDomain('docs.local', ['youtube.com', 'reddit.com']), false);
  assert.equal(isBlockedDomain('', ['youtube.com']), false);
});

test('completeTaskAndAdvance auto-promotes the next unfinished task', () => {
  const tasks: TodoTask[] = [
    { id: 't1', title: 'Finish essay', done: false, createdAt: 1 },
    { id: 't2', title: 'Read chapter 4', done: false, createdAt: 2 },
    { id: 't3', title: 'Make flashcards', done: true, createdAt: 3 },
  ];
  const result = completeTaskAndAdvance(tasks, 't1', 't1', 100);
  assert.equal(result.completedTitle, 'Finish essay');
  assert.equal(result.activeTaskId, 't2');
  assert.equal(result.tasks.find((t) => t.id === 't1')?.done, true);
});

test('addTaskItem trims input and assigns active task when none selected', () => {
  const empty = addTaskItem([], null, '   ');
  assert.equal(empty.added, null);
  assert.equal(empty.tasks.length, 0);

  const created = addTaskItem([], null, '  Write lab notes ', 'new-1', 50);
  assert.equal(created.added?.title, 'Write lab notes');
  assert.equal(created.activeTaskId, 'new-1');
  assert.equal(created.tasks.length, 1);
});

test('weekly stats helpers accumulate minutes, tasks, totals, and streak', () => {
  const base: DayStat[] = [
    { day: 'Mon', label: 'Monday', minutes: 25, sessions: 1, completedTasks: ['A'] },
    { day: 'Tue', label: 'Tuesday', minutes: 50, sessions: 2, completedTasks: ['B'] },
    { day: 'Wed', label: 'Wednesday', minutes: 0, sessions: 0, completedTasks: [] },
  ];
  const withMins = recordFocusMinutes(base, 'Wed', 25, true);
  assert.equal(withMins[2].minutes, 25);
  assert.equal(withMins[2].sessions, 1);

  const withTask = recordCompletedTaskStat(withMins, 'Wed', 'C');
  assert.deepEqual(withTask[2].completedTasks, ['C']);

  const totals = getWeeklyTotals(withTask, 2);
  assert.equal(totals.totalMinutes, 100);
  assert.equal(totals.totalSessions, 4);
  assert.equal(totals.doneCount, 3);
  assert.equal(totals.totalPlanned, 5);

  assert.equal(computeStreak(withTask, 0), 3);
  assert.equal(formatMinutesHuman(45), '45m');
  assert.equal(formatMinutesHuman(95), '1h 35m');
  assert.equal(formatMinutesHuman(120), '2h');
});
