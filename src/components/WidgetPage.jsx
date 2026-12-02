import React, { useCallback, useEffect, useState } from 'react';
import { Dumbbell, CheckCircle2, Circle, RefreshCw, ExternalLink } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatMinutes } from '../lib/dateUtils';

export default function WidgetPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const token = new URLSearchParams(window.location.search).get('token') || '';

  const loadSummary = useCallback(async () => {
    if (!token) {
      setError('Token do widget ausente na URL.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data: res, error: rpcErr } = await supabase.rpc('get_widget_summary', { p_token: token });
    if (rpcErr) {
      setError(rpcErr.message || 'Erro ao carregar widget.');
    } else {
      setData(res);
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    loadSummary();
    const id = setInterval(loadSummary, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, [loadSummary]);

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center text-xs">
        Carregando Hub...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 text-rose-400 p-4 flex items-center justify-center text-xs text-center">
        {error}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-3.5 flex flex-col gap-3">
      {/* Header compacto */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-indigo-400 font-bold">Meu Hub • Hoje</div>
          <div className="text-sm font-extrabold">{data?.date}</div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={loadSummary}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
            title="Atualizar"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <a
            href="/"
            className="p-1.5 rounded-lg bg-indigo-600 text-white"
            title="Abrir Hub completo"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Treino do dia */}
      <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <Dumbbell className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="truncate">
            <span className="text-xs font-bold text-emerald-300">
              {data?.today_workout?.code === 'Descanso'
                ? 'Descanso'
                : `Treino ${data?.today_workout?.code}`}
            </span>
            <span className="text-[11px] text-slate-300 ml-1.5">{data?.today_workout?.name}</span>
          </div>
        </div>
        <span className="text-[10px] text-emerald-300 shrink-0">
          {data?.week_stats?.workouts_done || 0}/sem
        </span>
      </div>

      {/* Hábitos */}
      <div className="flex flex-wrap gap-1.5">
        {(data?.habits_today || []).map((h, i) => (
          <span
            key={i}
            className={`px-2 py-1 rounded-lg text-[11px] border ${
              h.completed
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            {h.icon} {h.name}
          </span>
        ))}
      </div>

      {/* Pendências */}
      <div className="space-y-1.5 flex-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Pendências ({data?.pending_tasks?.length || 0})
        </div>
        {(data?.pending_tasks || []).map((t) => (
          <div key={t.id} className="flex items-center gap-2 text-xs p-2 rounded-lg bg-slate-900 border border-slate-800">
            <Circle className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="truncate flex-1">{t.title}</span>
            {t.priority === 'alta' && <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />}
          </div>
        ))}
        {(data?.pending_tasks || []).length === 0 && (
          <div className="text-xs text-emerald-400 flex items-center gap-1.5 py-2">
            <CheckCircle2 className="w-4 h-4" /> Tudo em dia por hoje!
          </div>
        )}
      </div>

      <div className="text-[10px] text-slate-500 flex justify-between border-t border-slate-900 pt-2">
        <span>Foco semanal: {formatMinutes(data?.week_stats?.focus_minutes || 0)}</span>
        <span>Meu Hub Semanal</span>
      </div>
    </div>
  );
}
