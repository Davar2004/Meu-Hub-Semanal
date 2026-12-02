import React, { useMemo, useState } from 'react';
import { CalendarCheck2, ArrowRight, CheckCircle2, Dumbbell, Timer, AlertTriangle } from 'lucide-react';
import { formatBrDate, formatMinutes, getMondayOfWeek, getNextMondayISO, toISODate } from '../lib/dateUtils';

export default function SundayReviewView({
  tasks,
  workoutLogs,
  focusSessions,
  weeklyReviews,
  onCloseWeek
}) {
  const weekStartIso = toISODate(getMondayOfWeek(new Date()));
  const nextMondayIso = getNextMondayISO();
  const [notes, setNotes] = useState('');
  const [closing, setClosing] = useState(false);

  const stats = useMemo(() => {
    const completedThisWeek = tasks.filter(
      (t) => t.completed && t.completed_at && t.completed_at.slice(0, 10) >= weekStartIso
    );
    const pendingToMove = tasks.filter(
      (t) => !t.completed && t.due_date && t.due_date < nextMondayIso
    );
    const workoutsDone = workoutLogs.filter((l) => l.performed_at >= weekStartIso).length;
    const focusMins = focusSessions
      .filter((s) => (s.started_at || '').slice(0, 10) >= weekStartIso)
      .reduce((acc, s) => acc + (Number(s.duration_minutes) || 0), 0);

    return {
      completedCount: completedThisWeek.length,
      pendingToMove,
      workoutsDone,
      focusMins
    };
  }, [tasks, workoutLogs, focusSessions, weekStartIso, nextMondayIso]);

  const handleClose = async () => {
    setClosing(true);
    try {
      await onCloseWeek({
        weekStartIso,
        nextMondayIso,
        tasksCompleted: stats.completedCount,
        pendingIds: stats.pendingToMove.map((t) => t.id),
        workoutsCompleted: stats.workoutsDone,
        focusMinutesTotal: stats.focusMins,
        notes: notes.trim()
      });
      setNotes('');
    } finally {
      setClosing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
        <div>
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <CalendarCheck2 className="w-5 h-5 text-indigo-500" /> Revisão de Domingo
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Semana iniciada em {formatBrDate(weekStartIso)} • Feche o ciclo e leve o que faltou para segunda ({formatBrDate(nextMondayIso)}).
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
            <div className="text-xs text-emerald-600 dark:text-emerald-300 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Concluídas
            </div>
            <div className="text-2xl font-extrabold mt-1">{stats.completedCount}</div>
          </div>
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
            <div className="text-xs text-amber-600 dark:text-amber-300 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> Pendências p/ mover
            </div>
            <div className="text-2xl font-extrabold mt-1">{stats.pendingToMove.length}</div>
          </div>
          <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
            <div className="text-xs text-indigo-600 dark:text-indigo-300 flex items-center gap-1">
              <Dumbbell className="w-3.5 h-3.5" /> Treinos feitos
            </div>
            <div className="text-2xl font-extrabold mt-1">{stats.workoutsDone}</div>
          </div>
          <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/20">
            <div className="text-xs text-cyan-600 dark:text-cyan-300 flex items-center gap-1">
              <Timer className="w-3.5 h-3.5" /> Tempo Focado
            </div>
            <div className="text-2xl font-extrabold mt-1">{formatMinutes(stats.focusMins)}</div>
          </div>
        </div>

        {stats.pendingToMove.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-slate-400 uppercase">
              Tarefas que serão reagendadas para {formatBrDate(nextMondayIso)}:
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {stats.pendingToMove.map((t) => (
                <div key={t.id} className="text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex justify-between">
                  <span>{t.title}</span>
                  <span className="text-slate-400">{formatBrDate(t.due_date)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1.5">
            Notas da semana (o que funcionou bem e o que ajustar):
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex: Treinos renderam muito bem; precisa adiantar leitura na terça..."
            className="w-full rounded-xl bg-slate-100 dark:bg-slate-800 p-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <button
          onClick={handleClose}
          disabled={closing}
          className="w-full sm:w-auto px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 disabled:opacity-50"
        >
          <span>{closing ? 'Fechando semana...' : 'Fechar Semana & Mover Pendências'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Histórico de revisões */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <h3 className="font-bold text-sm mb-3">Histórico de Fechamentos</h3>
        <div className="space-y-2">
          {weeklyReviews.map((rev) => (
            <div key={rev.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                <span>Semana de {formatBrDate(rev.week_start)}</span>
                <span className="text-slate-400 font-normal">
                  ✅ {rev.tasks_completed} tarefas • 🏋️ {rev.workouts_completed} treinos • ⏱ {formatMinutes(rev.focus_minutes_total)}
                </span>
              </div>
              {rev.notes && <p className="text-slate-500 dark:text-slate-300">{rev.notes}</p>}
            </div>
          ))}
          {weeklyReviews.length === 0 && (
            <p className="text-xs text-slate-400">Nenhuma revisão registrada ainda.</p>
          )}
        </div>
      </div>
    </div>
  );
}
