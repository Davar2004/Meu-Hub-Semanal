import React, { useState } from 'react';
import { Plus, Trash2, Check, X } from 'lucide-react';
import { toISODate } from '../lib/dateUtils';

export default function HabitsStrip({ habits, habitLogs, weekDates, onToggleHabit, onAddHabit, onDeleteHabit }) {
  const todayIso = toISODate(new Date());
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🔥');
  const [targetPerWeek, setTargetPerWeek] = useState(5);

  const weekSet = new Set(weekDates.map((d) => d.iso));

  const isDoneToday = (habitId) =>
    habitLogs.some((l) => l.habit_id === habitId && l.log_date === todayIso && l.completed);

  const weekCount = (habitId) =>
    habitLogs.filter((l) => l.habit_id === habitId && weekSet.has(l.log_date) && l.completed).length;

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onAddHabit({ name: name.trim(), icon: icon.trim() || '🔥', target_per_week: Number(targetPerWeek) || 5 });
    setName('');
    setIcon('🔥');
    setTargetPerWeek(5);
    setShowModal(false);
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-3.5">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Cardio, Esportes & Hábitos de Hoje
        </span>
        <button
          onClick={() => setShowModal(true)}
          className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> Gerenciar
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {habits.map((h) => {
          const done = isDoneToday(h.id);
          const count = weekCount(h.id);
          return (
            <button
              key={h.id}
              onClick={() => onToggleHabit(h.id, todayIso, !done)}
              className={`group flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition active:scale-95 ${
                done
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700/70 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
              }`}
            >
              <span className="text-base leading-none">{h.icon}</span>
              <span className="font-medium">{h.name}</span>
              <span className="text-[11px] opacity-70 px-1.5 py-0.5 rounded-md bg-black/5 dark:bg-white/10">
                {count}/{h.target_per_week}
              </span>
              {done && <Check className="w-3.5 h-3.5 text-emerald-500" />}
            </button>
          );
        })}
        {habits.length === 0 && (
          <p className="text-xs text-slate-400">Nenhum hábito ativo. Clique em "Gerenciar" para criar.</p>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base">Hábitos & Cardio</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 mb-5">
              <div className="flex gap-2">
                <input
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="w-14 text-center rounded-xl bg-slate-100 dark:bg-slate-800 px-2 py-2 text-base"
                  maxLength={4}
                  title="Emoji"
                />
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Futebol semanal, Corrida 5km..."
                  className="flex-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs text-slate-500">Meta semanal (dias):</label>
                <input
                  type="number"
                  min={1}
                  max={7}
                  value={targetPerWeek}
                  onChange={(e) => setTargetPerWeek(e.target.value)}
                  className="w-20 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-sm text-center"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  Adicionar
                </button>
              </div>
            </form>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {habits.map((h) => (
                <div key={h.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-sm">
                  <span>
                    {h.icon} <strong>{h.name}</strong>{' '}
                    <span className="text-xs text-slate-400">({h.target_per_week}x/sem)</span>
                  </span>
                  <button
                    onClick={() => onDeleteHabit(h.id)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                    title="Remover hábito"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
