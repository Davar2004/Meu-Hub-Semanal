import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dumbbell,
  Plus,
  Trash2,
  Check,
  Timer,
  TrendingUp,
  ClipboardPaste,
  Save,
  RotateCcw,
  Award,
  X
} from 'lucide-react';
import { DAYS_SHORT, formatBrDate } from '../lib/dateUtils';

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  } catch {}
}

function LoadChart({ points }) {
  if (!points || points.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-400">
        Finalize pelo menos um treino com este exercício para visualizar o gráfico de evolução.
      </div>
    );
  }

  const width = 560;
  const height = 180;
  const padX = 36;
  const padY = 22;
  const values = points.map((p) => Number(p.load_kg));
  const minVal = Math.max(0, Math.min(...values) - 5);
  const maxVal = Math.max(...values) + 5;
  const range = Math.max(1, maxVal - minVal);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - ((Number(p.load_kg) - minVal) / range) * (height - padY * 2);
    return { x, y, ...p };
  });

  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[320px] h-48">
        {[0, 0.5, 1].map((t) => {
          const y = padY + t * (height - padY * 2);
          const label = Math.round(maxVal - t * range);
          return (
            <g key={t}>
              <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="currentColor" strokeOpacity="0.1" />
              <text x={8} y={y + 4} fontSize="10" fill="currentColor" opacity="0.5">
                {label}kg
              </text>
            </g>
          );
        })}

        {coords.length > 1 && (
          <path d={pathD} fill="none" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {coords.map((c) => (
          <g key={c.id}>
            <circle cx={c.x} cy={c.y} r="5" fill="#6366f1" stroke="#ffffff" strokeWidth="2" />
            <text x={c.x} y={c.y - 10} textAnchor="middle" fontSize="10" fontWeight="bold" fill="currentColor">
              {Number(c.load_kg)}kg
            </text>
            <text x={c.x} y={height - 4} textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.6">
              {formatBrDate(c.performed_at)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function WorkoutsView({
  workouts,
  exercises,
  workoutLogs,
  loadHistory,
  initialCode,
  onUpdateWorkout,
  onAddExercise,
  onBulkAddExercises,
  onUpdateExercise,
  onDeleteExercise,
  onFinishWorkout
}) {
  const [subTab, setSubTab] = useState('train'); // 'train' | 'evolution'
  const [selectedCode, setSelectedCode] = useState(initialCode || 'A');
  const [checkedSets, setCheckedSets] = useState({});
  const [sessionLoads, setSessionLoads] = useState({});
  const [newEx, setNewEx] = useState({ name: '', sets: 3, reps: '10-12', rest_seconds: 90, current_load_kg: 0 });
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [editingName, setEditingName] = useState('');
  const [finishing, setFinishing] = useState(false);

  // Cronômetro de descanso
  const [restLeft, setRestLeft] = useState(0);
  const [restRunning, setRestRunning] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (initialCode) setSelectedCode(initialCode);
  }, [initialCode]);

  const currentWorkout = useMemo(
    () => workouts.find((w) => w.code === selectedCode) || workouts[0],
    [workouts, selectedCode]
  );

  useEffect(() => {
    if (currentWorkout) setEditingName(currentWorkout.name);
  }, [currentWorkout]);

  const workoutExercises = useMemo(
    () =>
      exercises
        .filter((e) => e.workout_id === currentWorkout?.id)
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    [exercises, currentWorkout]
  );

  useEffect(() => {
    if (!restRunning) return;
    timerRef.current = setInterval(() => {
      setRestLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setRestRunning(false);
          playBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [restRunning]);

  const startRest = (seconds) => {
    setRestLeft(seconds || 90);
    setRestRunning(true);
  };

  const toggleSet = (exId, setIndex, restSeconds) => {
    const key = `${exId}-${setIndex}`;
    setCheckedSets((prev) => {
      const next = !prev[key];
      if (next) startRest(restSeconds);
      return { ...prev, [key]: next };
    });
  };

  const toggleDay = async (dow) => {
    if (!currentWorkout) return;
    const days = currentWorkout.days_of_week || [];
    const updated = days.includes(dow) ? days.filter((d) => d !== dow) : [...days, dow].sort();
    await onUpdateWorkout(currentWorkout.id, { days_of_week: updated });
  };

  const handleSaveName = async () => {
    if (!currentWorkout || !editingName.trim()) return;
    await onUpdateWorkout(currentWorkout.id, { name: editingName.trim() });
  };

  const handleAddEx = async (e) => {
    e.preventDefault();
    if (!currentWorkout || !newEx.name.trim()) return;
    await onAddExercise({
      workout_id: currentWorkout.id,
      name: newEx.name.trim(),
      sets: Number(newEx.sets) || 3,
      reps: newEx.reps.trim() || '10-12',
      rest_seconds: Number(newEx.rest_seconds) || 90,
      current_load_kg: Number(newEx.current_load_kg) || 0,
      sort_order: workoutExercises.length
    });
    setNewEx({ name: '', sets: 3, reps: '10-12', rest_seconds: 90, current_load_kg: 0 });
  };

  const handleParsePaste = async () => {
    if (!currentWorkout || !pasteText.trim()) return;
    const lines = pasteText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 2);

    const parsed = lines.map((line, idx) => {
      const setsReps = line.match(/(\d+)\s*[xX×]\s*([\d\-a-zA-Z]+)/);
      const loadMatch = line.match(/(\d+(?:[.,]\d+)?)\s*kg/i);
      const cleanName = line
        .replace(/(\d+)\s*[xX×]\s*([\d\-a-zA-Z]+)/, '')
        .replace(/(\d+(?:[.,]\d+)?)\s*kg/i, '')
        .replace(/^[-•\d.)\s]+/, '')
        .trim();

      return {
        workout_id: currentWorkout.id,
        name: cleanName || line,
        sets: setsReps ? Number(setsReps[1]) : 3,
        reps: setsReps ? setsReps[2] : '10-12',
        rest_seconds: 90,
        current_load_kg: loadMatch ? Number(loadMatch[1].replace(',', '.')) : 0,
        sort_order: workoutExercises.length + idx
      };
    });

    await onBulkAddExercises(parsed);
    setPasteText('');
    setShowPasteModal(false);
  };

  const handleCompleteWorkout = async () => {
    if (!currentWorkout || finishing) return;
    setFinishing(true);
    try {
      const items = workoutExercises.map((ex) => {
        const load =
          sessionLoads[ex.id] !== undefined ? Number(sessionLoads[ex.id]) : Number(ex.current_load_kg || 0);
        const doneSets = Array.from({ length: ex.sets }).filter((_, i) => checkedSets[`${ex.id}-${i}`]).length;
        return {
          exercise_id: ex.id,
          exercise_name: ex.name,
          load_kg: load,
          sets_completed: doneSets || ex.sets,
          reps_text: ex.reps
        };
      });
      await onFinishWorkout(currentWorkout, items);
      setCheckedSets({});
      setSessionLoads({});
    } finally {
      setFinishing(false);
    }
  };

  // Evolução de Cargas
  const uniqueExerciseNames = useMemo(() => {
    const names = new Set();
    loadHistory.forEach((h) => names.add(h.exercise_name));
    exercises.forEach((e) => names.add(e.name));
    return Array.from(names).sort();
  }, [loadHistory, exercises]);

  const [selectedExName, setSelectedExName] = useState('');
  const activeExName = selectedExName || uniqueExerciseNames[0] || '';
  const chartPoints = useMemo(
    () =>
      loadHistory
        .filter((h) => h.exercise_name === activeExName)
        .sort((a, b) => a.performed_at.localeCompare(b.performed_at)),
    [loadHistory, activeExName]
  );

  const monthLogsCount = useMemo(() => {
    const prefix = new Date().toISOString().slice(0, 7);
    return workoutLogs.filter((l) => (l.performed_at || '').startsWith(prefix)).length;
  }, [workoutLogs]);

  return (
    <div className="space-y-4">
      {/* Sub-navegação */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {workouts.map((w) => (
            <button
              key={w.id}
              onClick={() => {
                setSelectedCode(w.code);
                setSubTab('train');
              }}
              className={`px-4 py-2 rounded-xl font-bold text-sm transition ${
                subTab === 'train' && selectedCode === w.code
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400'
              }`}
            >
              Treino {w.code}
            </button>
          ))}
        </div>

        <button
          onClick={() => setSubTab(subTab === 'evolution' ? 'train' : 'evolution')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition ${
            subTab === 'evolution'
              ? 'bg-emerald-600 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500'
          }`}
        >
          <TrendingUp className="w-4 h-4" /> Evolução de Cargas
        </button>
      </div>

      {subTab === 'evolution' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-400">Treinos neste mês</div>
              <div className="text-2xl font-extrabold mt-1 text-emerald-500">{monthLogsCount}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-400">Total de treinos registrados</div>
              <div className="text-2xl font-extrabold mt-1 text-indigo-500">{workoutLogs.length}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-400">Maior carga ({activeExName || '-'})</div>
              <div className="text-2xl font-extrabold mt-1 text-cyan-500">
                {chartPoints.length ? `${Math.max(...chartPoints.map((p) => Number(p.load_kg)))} kg` : '—'}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="font-bold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-500" /> Progressão por Exercício
              </h3>
              <select
                value={activeExName}
                onChange={(e) => setSelectedExName(e.target.value)}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm outline-none"
              >
                {uniqueExerciseNames.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <LoadChart points={chartPoints} />
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h3 className="font-bold text-sm mb-3">Últimos Treinos Concluídos</h3>
            <div className="space-y-2">
              {workoutLogs.slice(0, 10).map((log) => (
                <div key={log.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-sm">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-emerald-500" />
                    <span className="font-semibold">Treino {log.workout_code}</span>
                  </div>
                  <span className="text-xs text-slate-400">{formatBrDate(log.performed_at)}</span>
                </div>
              ))}
              {workoutLogs.length === 0 && (
                <p className="text-xs text-slate-400">Nenhum treino finalizado ainda.</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        currentWorkout && (
          <div className="space-y-4">
            {/* Cabeçalho da ficha + dias da semana */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <Dumbbell className="w-5 h-5 text-indigo-500 shrink-0" />
                  <input
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onBlur={handleSaveName}
                    className="font-bold text-lg bg-transparent outline-none focus:bg-slate-100 dark:focus:bg-slate-800 px-2 py-1 rounded-lg flex-1"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowPasteModal(true)}
                    className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" /> Colar de PDF
                  </button>
                  <button
                    onClick={handleCompleteWorkout}
                    disabled={finishing || workoutExercises.length === 0}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 shadow"
                  >
                    <Save className="w-3.5 h-3.5" /> {finishing ? 'Salvando...' : 'Finalizar Treino'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-400 mr-1">Dias na agenda:</span>
                {DAYS_SHORT.map((label, dow) => {
                  const active = (currentWorkout.days_of_week || []).includes(dow);
                  return (
                    <button
                      key={dow}
                      onClick={() => toggleDay(dow)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cronômetro de descanso */}
            <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Timer className={`w-5 h-5 text-indigo-500 ${restRunning ? 'animate-pulse' : ''}`} />
                <div>
                  <div className="text-[11px] uppercase font-bold text-indigo-500">Descanso</div>
                  <div className="text-xl font-mono font-extrabold">
                    {String(Math.floor(restLeft / 60)).padStart(2, '0')}:{String(restLeft % 60).padStart(2, '0')}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[45, 60, 90, 120].map((sec) => (
                  <button
                    key={sec}
                    onClick={() => startRest(sec)}
                    className="px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/80 text-xs font-semibold hover:bg-indigo-600 hover:text-white transition"
                  >
                    {sec}s
                  </button>
                ))}
                <button
                  onClick={() => {
                    setRestRunning(false);
                    setRestLeft(0);
                  }}
                  className="p-1.5 rounded-lg bg-white/80 dark:bg-slate-900/80 text-slate-500 hover:text-rose-500"
                  title="Zerar"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Lista de Exercícios */}
            <div className="space-y-2.5">
              {workoutExercises.map((ex) => {
                const currentLoad =
                  sessionLoads[ex.id] !== undefined ? sessionLoads[ex.id] : ex.current_load_kg;

                return (
                  <div
                    key={ex.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm sm:text-base">{ex.name}</div>
                        <div className="text-xs text-slate-400">
                          {ex.sets} séries × {ex.reps} reps • descanso {ex.rest_seconds}s
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl px-2.5 py-1">
                          <input
                            type="number"
                            step="0.5"
                            value={currentLoad}
                            onChange={(e) =>
                              setSessionLoads((prev) => ({ ...prev, [ex.id]: e.target.value }))
                            }
                            onBlur={(e) =>
                              onUpdateExercise(ex.id, { current_load_kg: Number(e.target.value) || 0 })
                            }
                            className="w-14 bg-transparent text-right font-bold text-sm outline-none"
                          />
                          <span className="text-xs text-slate-400">kg</span>
                        </div>
                        <button
                          onClick={() => onDeleteExercise(ex.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {Array.from({ length: ex.sets }).map((_, idx) => {
                        const done = Boolean(checkedSets[`${ex.id}-${idx}`]);
                        return (
                          <button
                            key={idx}
                            onClick={() => toggleSet(ex.id, idx, ex.rest_seconds)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition active:scale-95 ${
                              done
                                ? 'bg-emerald-500 border-emerald-500 text-white shadow'
                                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                            }`}
                          >
                            {done && <Check className="w-3.5 h-3.5" />}
                            Série {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {workoutExercises.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-400">
                  Nenhum exercício no Treino {currentWorkout.code} ainda. Adicione abaixo ou clique em <strong>Colar de PDF</strong>.
                </div>
              )}
            </div>

            {/* Form novo exercício */}
            <form
              onSubmit={handleAddEx}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-2 sm:grid-cols-6 gap-2"
            >
              <input
                value={newEx.name}
                onChange={(e) => setNewEx({ ...newEx, name: e.target.value })}
                placeholder="Nome do exercício (ex: Supino Inclinado)"
                className="col-span-2 sm:col-span-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="number"
                min={1}
                max={10}
                value={newEx.sets}
                onChange={(e) => setNewEx({ ...newEx, sets: e.target.value })}
                placeholder="Séries"
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm"
                title="Séries"
              />
              <input
                value={newEx.reps}
                onChange={(e) => setNewEx({ ...newEx, reps: e.target.value })}
                placeholder="Reps (10-12)"
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm"
                title="Repetições"
              />
              <input
                type="number"
                step="0.5"
                value={newEx.current_load_kg}
                onChange={(e) => setNewEx({ ...newEx, current_load_kg: e.target.value })}
                placeholder="Carga kg"
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm"
                title="Carga atual (kg)"
              />
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-1 py-2"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </form>
          </div>
        )
      )}

      {/* Modal Colar de PDF */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Importar exercícios para Treino {selectedCode}</h3>
              <button onClick={() => setShowPasteModal(false)} className="p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Copie as linhas do seu PDF e cole aqui (um exercício por linha). Ex: <code>Supino Inclinado 4x10 24kg</code>
            </p>
            <textarea
              rows={7}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={"Supino Inclinado 4x10 24kg\nCrucifixo Máquina 3x12 35kg\nTríceps Corda 3x15 20kg"}
              className="w-full rounded-xl bg-slate-100 dark:bg-slate-800 p-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowPasteModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                onClick={handleParsePaste}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white"
              >
                Importar exercícios
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
