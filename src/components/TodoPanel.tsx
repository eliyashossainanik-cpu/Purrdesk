import { useState } from 'react';
import { Check, CornerUpLeft, Plus, Trash2 } from 'lucide-react';
import type { TodoTask } from '../types/mokataps';

interface TodoPanelProps {
  tasks: TodoTask[];
  activeTaskId: string | null;
  onSelectActive: (id: string) => void;
  onToggleDone: (id: string) => void;
  onAddTask: (title: string) => void;
  onDeleteTask: (id: string) => void;
  onClearActive: () => void;
}

export function TodoPanel({
  tasks,
  activeTaskId,
  onSelectActive,
  onToggleDone,
  onAddTask,
  onDeleteTask,
  onClearActive,
}: TodoPanelProps) {
  const [draft, setDraft] = useState('');

  const activeTask = tasks.find((t) => t.id === activeTaskId && !t.done) ?? null;
  const upNext = tasks.filter((t) => !t.done && t.id !== activeTask?.id);
  const completed = tasks.filter((t) => t.done);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAddTask(draft);
    setDraft('');
  };

  return (
    <section
      aria-label="To-do list"
      className="bg-surface rounded-2xl border border-warm p-5 flex flex-col h-full"
    >
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="font-display text-lg font-semibold text-ink">To-do list</h2>
        <span className="text-xs text-ink-muted tabular-nums">
          {completed.length} of {tasks.length} done
        </span>
      </div>

      {/* Working on */}
      <div className="mb-4">
        <p className="text-xs font-semibold text-ink-muted mb-2">Working on</p>
        {activeTask ? (
          <div className="flex items-center gap-2 rounded-xl bg-accent-soft px-3.5 py-2.5 border border-accent-border">
            <span className="flex-1 text-sm font-bold text-ink truncate">
              {activeTask.title}
            </span>
            <button
              type="button"
              onClick={onClearActive}
              aria-label={`Move '${activeTask.title}' back to up next`}
              title="Move back to Up next"
              className="p-1.5 rounded-lg bg-surface text-ink-soft hover:text-ink border border-warm transition-colors cursor-pointer"
            >
              <CornerUpLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onToggleDone(activeTask.id)}
              aria-label={`Complete '${activeTask.title}'`}
              title="Mark done"
              className="p-1.5 rounded-lg bg-accent text-white hover:bg-accent-hover transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <p className="text-xs text-ink-muted py-2.5 px-3 rounded-xl bg-soft">
            Pick a task below or add one to pin it to your cat&apos;s sticky note.
          </p>
        )}
      </div>

      {/* Up next */}
      <div className="flex-1 space-y-1.5 overflow-y-auto pr-0.5 mb-4">
        <p className="text-xs font-semibold text-ink-muted mb-1.5">Up next</p>
        {upNext.length === 0 && (
          <p className="text-xs text-ink-muted py-2">Nothing queued yet.</p>
        )}
        {upNext.map((task) => (
          <div
            key={task.id}
            className="group flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-soft transition-colors"
          >
            <button
              type="button"
              onClick={() => onToggleDone(task.id)}
              aria-label={`Mark '${task.title}' done`}
              className="w-5 h-5 rounded-full border-2 border-warm hover:border-accent flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            />
            <span className="flex-1 text-sm text-ink truncate">{task.title}</span>
            <button
              type="button"
              onClick={() => onSelectActive(task.id)}
              className="text-xs font-semibold text-accent hover:text-accent-hover px-2 py-1 rounded-lg bg-accent-soft hover:bg-accent-soft whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Work on it
            </button>
            <button
              type="button"
              onClick={() => onDeleteTask(task.id)}
              aria-label={`Delete '${task.title}'`}
              className="p-1 text-ink-muted hover:text-accent-hover opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {completed.length > 0 && (
          <div className="pt-3 mt-3 border-t border-subtle space-y-1">
            {completed.map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl opacity-65"
              >
                <button
                  type="button"
                  onClick={() => onToggleDone(task.id)}
                  aria-label={`Undo '${task.title}'`}
                  className="w-5 h-5 rounded-full bg-[#6FA37A] text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                </button>
                <span className="flex-1 text-sm text-ink-soft line-through truncate">
                  {task.title}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  aria-label={`Delete '${task.title}'`}
                  className="p-1 text-ink-muted hover:text-accent-hover cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add new task */}
      <form onSubmit={handleSubmit} className="flex gap-2 mt-auto pt-2 border-t border-subtle">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a to-do…"
          aria-label="Add a to-do"
          className="flex-1 min-w-0 px-3.5 py-2.5 text-sm rounded-xl border border-warm bg-canvas text-ink placeholder:text-ink-muted"
        />
        <button
          type="submit"
          aria-label="Add to-do"
          className="px-4 py-2.5 rounded-xl bg-ink text-canvas text-sm font-semibold hover:bg-accent transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </form>
    </section>
  );
}
