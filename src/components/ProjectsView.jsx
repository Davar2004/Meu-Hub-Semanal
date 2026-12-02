import React, { useState } from 'react';
import { FolderKanban, Plus, Trash2, CheckCircle2, Circle, CalendarPlus } from 'lucide-react';
import { formatBrDate, toISODate } from '../lib/dateUtils';

export default function ProjectsView({
  projects,
  tasks,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onAddTask,
  onToggleTask,
  onUpdateTask
}) {
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('');
  const [category, setCategory] = useState('estudo');
  const [taskInputs, setTaskInputs] = useState({});

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAddProject({
      title: title.trim(),
      deadline: deadline || null,
      category,
      status: 'ativo'
    });
    setTitle('');
    setDeadline('');
  };

  const handleAddProjectTask = async (projectId) => {
    const text = (taskInputs[projectId] || '').trim();
    if (!text) return;
    await onAddTask({ title: text, project_id: projectId, due_date: null, priority: 'media' });
    setTaskInputs((prev) => ({ ...prev, [projectId]: '' }));
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleCreateProject}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-12 gap-2"
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Novo projeto / pauta (ex: Trabalho da faculdade, Freela vídeo...)"
          className="sm:col-span-6 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="sm:col-span-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-2.5 py-2 text-xs"
        >
          <option value="estudo">Estudo</option>
          <option value="trabalho">Trabalho</option>
          <option value="pessoal">Pessoal</option>
        </select>
        <input
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          className="sm:col-span-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-2.5 py-2 text-xs"
          title="Prazo final"
        />
        <button
          type="submit"
          className="sm:col-span-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold flex items-center justify-center gap-1 py-2"
        >
          <Plus className="w-4 h-4" /> Criar
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {projects.map((proj) => {
          const pTasks = tasks.filter((t) => t.project_id === proj.id);
          const doneCount = pTasks.filter((t) => t.completed).length;
          const pct = pTasks.length ? Math.round((doneCount / pTasks.length) * 100) : 0;

          return (
            <div
              key={proj.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <FolderKanban className="w-4 h-4 text-indigo-500" />
                    <h3 className="font-bold text-base">{proj.title}</h3>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {proj.category} {proj.deadline ? `• Prazo: ${formatBrDate(proj.deadline)}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <select
                    value={proj.status}
                    onChange={(e) => onUpdateProject(proj.id, { status: e.target.value })}
                    className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[11px] font-medium"
                  >
                    <option value="ativo">Ativo</option>
                    <option value="pausado">Pausado</option>
                    <option value="concluido">Concluído</option>
                  </select>
                  <button
                    onClick={() => onDeleteProject(proj.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                  <span>Progresso ({doneCount}/{pTasks.length})</span>
                  <span>{pct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-indigo-500 transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {pTasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <button onClick={() => onToggleTask(t)} className="text-indigo-500 shrink-0">
                        {t.completed ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Circle className="w-4 h-4" />}
                      </button>
                      <span className={`truncate ${t.completed ? 'line-through opacity-50' : ''}`}>{t.title}</span>
                    </div>
                    {!t.completed && !t.due_date && (
                      <button
                        onClick={() => onUpdateTask(t.id, { due_date: toISODate(new Date()) })}
                        className="px-2 py-1 rounded-lg bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500 hover:text-white text-[10px] font-semibold flex items-center gap-1 shrink-0"
                        title="Puxar esta etapa para hoje"
                      >
                        <CalendarPlus className="w-3 h-3" /> Hoje
                      </button>
                    )}
                    {t.due_date && <span className="text-[10px] text-slate-400 shrink-0">{formatBrDate(t.due_date)}</span>}
                  </div>
                ))}
              </div>

              <div className="flex gap-2 mt-auto pt-1">
                <input
                  value={taskInputs[proj.id] || ''}
                  onChange={(e) => setTaskInputs((prev) => ({ ...prev, [proj.id]: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddProjectTask(proj.id)}
                  placeholder="Adicionar etapa ao projeto..."
                  className="flex-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs outline-none"
                />
                <button
                  onClick={() => handleAddProjectTask(proj.id)}
                  className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-indigo-600 hover:text-white text-xs font-semibold transition"
                >
                  + Etapa
                </button>
              </div>
            </div>
          );
        })}

        {projects.length === 0 && (
          <div className="lg:col-span-2 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-400">
            Crie projetos aqui para organizar entregas maiores sem poluir sua semana.
          </div>
        )}
      </div>
    </div>
  );
}
