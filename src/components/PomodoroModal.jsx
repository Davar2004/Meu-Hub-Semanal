import React, { useEffect, useRef, useState } from 'react';
import { Timer, Play, Pause, RotateCcw, Check, X } from 'lucide-react';

export default function PomodoroModal({ task, settings, onClose, onSaveSession }) {
  const workMins = settings?.pomodoro_minutes || 25;
  const breakMins = settings?.short_break_minutes || 5;
  const [mode, setMode] = useState('work'); // 'work' | 'break'
  const [secondsLeft, setSecondsLeft] = useState(workMins * 60);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    setSecondsLeft((mode === 'work' ? workMins : breakMins) * 60);
    setRunning(false);
  }, [mode, workMins, breakMins]);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          setRunning(false);
          if (mode === 'work') {
            onSaveSession(task?.id || null, workMins);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [running, mode, workMins, task, onSaveSession]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleLogEarly = async () => {
    const elapsedMins = Math.max(1, Math.round((workMins * 60 - secondsLeft) / 60));
    await onSaveSession(task?.id || null, elapsedMins);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl text-center space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-indigo-500">
            <Timer className="w-4 h-4" /> Modo Foco
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-sm font-medium text-slate-500 dark:text-slate-300 truncate">
          {task ? `Tarefa: ${task.title}` : 'Sessão livre de foco'}
        </div>

        <div className="flex justify-center gap-2">
          <button
            onClick={() => setMode('work')}
            className={`px-3 py-1 rounded-xl text-xs font-bold ${
              mode === 'work' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
            }`}
          >
            Foco ({workMins}m)
          </button>
          <button
            onClick={() => setMode('break')}
            className={`px-3 py-1 rounded-xl text-xs font-bold ${
              mode === 'break' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
            }`}
          >
            Pausa ({breakMins}m)
          </button>
        </div>

        <div className="text-6xl font-mono font-black tracking-tight py-2">
          {mins}:{secs}
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => setRunning((r) => !r)}
            className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-2 shadow-lg"
          >
            {running ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            {running ? 'Pausar' : 'Iniciar'}
          </button>
          <button
            onClick={() => {
              setRunning(false);
              setSecondsLeft((mode === 'work' ? workMins : breakMins) * 60);
            }}
            className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>

        {mode === 'work' && secondsLeft < workMins * 60 && (
          <button
            onClick={handleLogEarly}
            className="w-full py-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-500/25"
          >
            <Check className="w-4 h-4" /> Encerrar e salvar tempo focado
          </button>
        )}
      </div>
    </div>
  );
}
