import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Timer, Trash2, Calendar, FolderKanban, Plus } from 'lucide-react';
import { formatBrDate, formatMinutes, toISODate } from '../lib/dateUtils';

export default function TasksView({
  tasks,
  projects,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
  onStartFocus
}) {
  const [filter, setFilter] = useState('pending'); // 'pending' | 'backlog' | 'completed' | 'all'
  const [projectFilter, setProjectFilter] = useState('all');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(toISODate(new Date()));
  const [priority, setPriority] = useState('media');
  const [projectId, setProjectId] = useState('');

  const projectMap = useMemo(() => {
    const map = {};
    projects.forEach((p) => (map[p.id] = p));
    return map;
  }, [projects]);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filter === 'pending' && t.completed) return false;
      if (filter === 'completed' && !t.completed) return false;
      if (filter === 'backlog' && (t.completed || t.due_date)) return false;
      if (projectFilter !== 'all' && t.project_id !== projectFilter) return false;
      return true;
    });
  }, [tasks, filter, projectFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAddTask({
      title: title.trim(),
      due_date: dueDate || null,
      priority,
      project_id: projectId || null
    });
    setTitle('');
  };

  return (
    <div className="space-y-4">
      {/* Formulário completo de tarefa */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-12 gap-2"
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nova tarefa..."
          className="sm:col-span-5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="sm:col-span-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-2.5 py-2 text-xs"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="sm:col-span-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-2.5 py-2 text-xs"
        >
          <option value="baixa">Prioridade Baixa</option>
          <option value="media">Prioridade Média</option>
          <option value="alta">Prioridade Alta</option>
        </select>
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="sm:col-span-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-2.5 py-2 text-xs"
        >
          <option value="">Sem projeto</option>
          {projects
            .filter((p) => p.status !== 'concluido')
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
        </select>
        <button
          type="submit"
          className="sm:col-span-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold flex items-center justify-center py-2"
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>

      {/* Filtros */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            ['pending', 'Pendentes'],
            ['backlog', 'Sem data'],
            ['completed', 'Concluídas'],
            ['all', 'Todas']
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                filter === key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs"
        >
          <option value="all">Todos os projetos</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </div>

      {/* Lista */}
      <div className="space-y-2">
        {filtered.map((task) => {
          const proj = task.project_id ? projectMap[task.project_id] : null;
          return (
            <div
              key={task.id}
              className={`rounded-2xl border p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition ${
                task.completed
                  ? 'border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-900/40 opacity-60'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <button onClick={() => onToggleTask(task)} className="mt-0.5 text-indigo-500 shrink-0">
                  {task.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>
                <div className="min-w-0">
                  <div className={`font-semibold text-sm ${task.completed ? 'line-through' : ''}`}>
                    {task.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-400">
                    {task.due_date && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {formatBrDate(task.due_date)}
                        {task.due_time ? ` ${task.due_time.slice(0, 5)}` : ''}
                      </span>
                    )}
                    {proj && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-500">
                        <FolderKanban className="w-3 h-3" /> {proj.title}
                      </span>
                    )}
                    {task.focus_minutes > 0 && (
                      <span className="text-emerald-500 font-medium">⏱ {formatMinutes(task.focus_minutes)}</span>
                    )}
                    {task.priority === 'alta' && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500 font-bold">Alta</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  type="date"
                  value={task.due_date || ''}
                  onChange={(e) => onUpdateTask(task.id, { due_date: e.target.value || null })}
                  className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[11px]"
                  title="Alterar data"
                />
                {!task.completed && (
                  <button
                    onClick={() => onStartFocus(task)}
                    className="px-2.5 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500 hover:text-white text-xs font-semibold flex items-center gap-1 transition"
                  >
                    <Timer className="w-3.5 h-3.5" /> Focar
                  </button>
                )}
                <button
                  onClick={() => onDeleteTask(task.id)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-400">
            Nenhuma tarefa encontrada nesse filtro.
          </div>
        )}
      </div>
    </div>
  );
}
