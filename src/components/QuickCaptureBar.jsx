import React, { useMemo, useState } from 'react';
import { Sparkles, Calendar, CheckSquare, Layers, Send, Clock, Tag, Flag } from 'lucide-react';
import { parseQuickInput } from '../lib/quickParser';
import { formatBrDate, toISODate } from '../lib/dateUtils';

export default function QuickCaptureBar({ onQuickSubmit, calendarConnected }) {
  const [input, setInput] = useState('');
  const [target, setTarget] = useState('task'); // 'task' | 'event' | 'both'
  const [busy, setBusy] = useState(false);

  const parsed = useMemo(() => (input.trim() ? parseQuickInput(input) : null), [input]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || busy) return;
    setBusy(true);
    try {
      const data = parseQuickInput(input);
      if ((target === 'event' || target === 'both') && !data.dueDate) {
        data.dueDate = toISODate(new Date());
      }
      await onQuickSubmit({ ...data, target });
      setInput('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3 shadow-sm"
    >
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Sparkles className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Captura rápida: ex. "Revisar aula quinta 19h #estudo !alta"'
            className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setTarget('task')}
              className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition ${
                target === 'task'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Salvar como Tarefa"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Tarefa</span>
            </button>
            <button
              type="button"
              onClick={() => setTarget('event')}
              className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition ${
                target === 'event'
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title={calendarConnected ? 'Enviar para o Google Agenda' : 'Conecte o Google Agenda para enviar'}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Agenda</span>
            </button>
            <button
              type="button"
              onClick={() => setTarget('both')}
              className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition ${
                target === 'both'
                  ? 'bg-violet-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Criar na Agenda e nas Tarefas"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Ambos</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={!input.trim() || busy}
            className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-1.5 disabled:opacity-40 transition"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{busy ? '...' : 'Lançar'}</span>
          </button>
        </div>
      </div>

      {parsed && (
        <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400">Interpretado:</span>
          <span className="font-medium text-slate-800 dark:text-slate-100">"{parsed.title}"</span>
          {parsed.dueDate && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500 dark:text-indigo-300">
              <Calendar className="w-3 h-3" /> {formatBrDate(parsed.dueDate)}
            </span>
          )}
          {parsed.dueTime && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-300">
              <Clock className="w-3 h-3" /> {parsed.dueTime}
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            <Tag className="w-3 h-3" /> {parsed.category}
          </span>
          {parsed.priority === 'alta' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-500">
              <Flag className="w-3 h-3" /> Alta
            </span>
          )}
        </div>
      )}
    </form>
  );
}
