import React, { useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  CheckCircle2,
  Circle,
  Timer,
  RefreshCw,
  ExternalLink,
  Trash2,
  AlertCircle,
  LayoutGrid,
  Focus
} from 'lucide-react';
import { toISODate } from '../lib/dateUtils';
import HabitsStrip from './HabitsStrip';

export default function WeekView({
  weekDays,
  weekOffset,
  setWeekOffset,
  tasks,
  workouts,
  workoutLogs,
  googleEvents,
  calendarStatus,
  onReconnectCalendar,
  onRefreshCalendar,
  onDeleteGoogleEvent,
  onToggleTask,
  onStartFocus,
  onOpenWorkout,
  habits,
  habitLogs,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit
}) {
  const todayIso = toISODate(new Date());
  const [viewMode, setViewMode] = useState('week'); // 'day' | 'week'
  const [selectedIso, setSelectedIso] = useState(todayIso);

  const visibleDays =
    viewMode === 'day'
      ? weekDays.filter((d) => d.iso === selectedIso).length > 0
        ? weekDays.filter((d) => d.iso === selectedIso)
        : [weekDays[0]]
      : weekDays;

  const getWorkoutForDow = (dow) => workouts.find((w) => (w.days_of_week || []).includes(dow));

  const isWorkoutDoneOnDate = (workoutId, iso) =>
    workoutLogs.some((l) => l.workout_id === workoutId && l.performed_at === iso);

  const backlogTasks = tasks.filter((t) => !t.completed && !t.due_date);

  return (
    <div className="space-y-4">
      <HabitsStrip
        habits={habits}
        habitLogs={habitLogs}
        weekDates={weekDays}
        onToggleHabit={onToggleHabit}
        onAddHabit={onAddHabit}
        onDeleteHabit={onDeleteHabit}
      />

      {/* Barra de controle da semana + Status Google Calendar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-3.5">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setWeekOffset((w) => w - 1)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setWeekOffset(0);
              setSelectedIso(todayIso);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            Hoje
          </button>
          <button
            onClick={() => setWeekOffset((w) => w + 1)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold ml-1">
            {weekDays[0].dayNum} {weekDays[0].monthShort} – {weekDays[6].dayNum} {weekDays[6].monthShort}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {calendarStatus === 'connected' ? (
            <button
              onClick={onRefreshCalendar}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-xs font-medium flex items-center gap-1.5 hover:bg-emerald-500/20"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Google Agenda OK
            </button>
          ) : calendarStatus === 'loading' ? (
            <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-400 flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Sincronizando...
            </span>
          ) : (
            <button
              onClick={onReconnectCalendar}
              className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-amber-500/25"
            >
              <AlertCircle className="w-3.5 h-3.5" /> Reconectar Google Agenda
            </button>
          )}

          <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-medium">
            <button
              onClick={() => setViewMode('day')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 ${
                viewMode === 'day' ? 'bg-indigo-600 text-white' : 'text-slate-500'
              }`}
            >
              <Focus className="w-3.5 h-3.5" /> Dia
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 ${
                viewMode === 'week' ? 'bg-indigo-600 text-white' : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Semana
            </button>
          </div>
        </div>
      </div>

      {/* Seletor de dia no modo Foco do Dia */}
      {viewMode === 'day' && (
        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((d) => {
            const active = d.iso === selectedIso;
            const isToday = d.iso === todayIso;
            return (
              <button
                key={d.iso}
                onClick={() => setSelectedIso(d.iso)}
                className={`py-2 rounded-xl border text-center transition ${
                  active
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow'
                    : isToday
                    ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-500'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <div className="text-[10px] uppercase">{d.short}</div>
                <div className="text-sm font-bold">{d.dayNum}</div>
              </button>
            );
          })}
        </div>
      )}

      {/* Grade dos dias */}
      <div className={`grid gap-3 ${viewMode === 'day' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-7'}`}>
        {visibleDays.map((day) => {
          const isToday = day.iso === todayIso;
          const dayEvents = googleEvents.filter((ev) => ev.dateKey === day.iso);
          const dayTasks = tasks.filter((t) => t.due_date === day.iso);
          const workout = getWorkoutForDow(day.dow);
          const workoutDone = workout ? isWorkoutDoneOnDate(workout.id, day.iso) : false;

          return (
            <div
              key={day.iso}
              className={`rounded-2xl border p-3.5 flex flex-col gap-3 transition ${
                isToday
                  ? 'border-indigo-500/70 bg-indigo-50/40 dark:bg-indigo-950/20 ring-1 ring-indigo-500/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70'
              }`}
            >
              {/* Header do dia */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <div>
                  <div className={`text-xs font-bold uppercase ${isToday ? 'text-indigo-500' : 'text-slate-400'}`}>
                    {day.short}
                  </div>
                  <div className="text-lg font-extrabold leading-tight">{day.dayNum}</div>
                </div>
                {isToday && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white">
                    HOJE
                  </span>
                )}
              </div>

              {/* Card do Treino programado */}
              {workout ? (
                <button
                  onClick={() => onOpenWorkout(workout.code)}
                  className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                    workoutDone
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-indigo-500'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <Dumbbell className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                      <span>Treino {workout.code}</span>
                    </div>
                    <div className="text-[11px] opacity-75 truncate">{workout.name}</div>
                  </div>
                  {workoutDone && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                </button>
              ) : (
                <div className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-[11px] text-slate-400">
                  Descanso / Cardio livre
                </div>
              )}

              {/* Compromissos Google Agenda */}
              {dayEvents.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Agenda ({dayEvents.length})
                  </div>
                  {dayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="group p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-xs"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                          {ev.title}
                        </span>
                        <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 shrink-0">
                          {ev.htmlLink && (
                            <a
                              href={ev.htmlLink}
                              target="_blank"
                              rel="noreferrer"
                              className="p-0.5 hover:text-cyan-400"
                              title="Abrir no Google Agenda"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          <button
                            onClick={() => onDeleteGoogleEvent(ev.id)}
                            className="p-0.5 hover:text-rose-400"
                            title="Remover do Google Agenda"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="text-[11px] text-cyan-700 dark:text-cyan-300 mt-0.5">
                        {ev.isAllDay ? 'Dia todo' : `${ev.startTime}${ev.endTime ? ` - ${ev.endTime}` : ''}`}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Tarefas do dia */}
              <div className="space-y-1.5 flex-1">
                {dayTasks.length > 0 && (
                  <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">
                    Tarefas ({dayTasks.filter((t) => !t.completed).length})
                  </div>
                )}
                {dayTasks.map((task) => (
                  <div
                    key={task.id}
                    className={`p-2 rounded-xl border text-xs flex items-start gap-2 transition ${
                      task.completed
                        ? 'bg-slate-50/50 dark:bg-slate-800/30 border-transparent opacity-55 line-through'
                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200/70 dark:border-slate-700/70'
                    }`}
                  >
                    <button onClick={() => onToggleTask(task)} className="mt-0.5 shrink-0 text-indigo-500">
                      {task.completed ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Circle className="w-4 h-4" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium leading-snug break-words">{task.title}</div>
                      <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-400">
                        {task.due_time && <span>{task.due_time.slice(0, 5)}</span>}
                        {task.priority === 'alta' && <span className="text-rose-500 font-bold">● Alta</span>}
                      </div>
                    </div>
                    {!task.completed && (
                      <button
                        onClick={() => onStartFocus(task)}
                        className="p-1 rounded-lg hover:bg-indigo-500/15 text-slate-400 hover:text-indigo-500 shrink-0"
                        title="Iniciar Pomodoro nesta tarefa"
                      >
                        <Timer className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}

                {dayEvents.length === 0 && dayTasks.length === 0 && (
                  <p className="text-[11px] text-slate-400 italic py-2">Dia livre</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Caixa rápida de tarefas sem data */}
      {backlogTasks.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
            Caixa Geral da Semana (sem dia definido — {backlogTasks.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {backlogTasks.slice(0, 6).map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <button onClick={() => onToggleTask(task)} className="text-indigo-500 shrink-0">
                    <Circle className="w-4 h-4" />
                  </button>
                  <span className="truncate font-medium">{task.title}</span>
                </div>
                <button
                  onClick={() => onStartFocus(task)}
                  className="p-1 text-slate-400 hover:text-indigo-500 shrink-0"
                  title="Focar"
                >
                  <Timer className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
