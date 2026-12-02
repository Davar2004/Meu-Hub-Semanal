import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Dumbbell,
  CheckSquare,
  FolderKanban,
  CalendarCheck2,
  Settings,
  Timer
} from 'lucide-react';
import {
  supabase,
  saveGoogleProviderToken,
  getGoogleProviderToken,
  clearGoogleProviderToken,
  signInWithGoogleCalendar
} from './lib/supabase';
import { fetchGoogleEvents, createGoogleEvent, deleteGoogleEvent } from './lib/googleCalendar';
import { getWeekDays, toISODate } from './lib/dateUtils';
import AuthScreen from './components/AuthScreen';
import QuickCaptureBar from './components/QuickCaptureBar';
import WeekView from './components/WeekView';
import WorkoutsView from './components/WorkoutsView';
import TasksView from './components/TasksView';
import ProjectsView from './components/ProjectsView';
import SundayReviewView from './components/SundayReviewView';
import PomodoroModal from './components/PomodoroModal';
import SettingsView from './components/SettingsView';
import WidgetPage from './components/WidgetPage';

export default function App() {
  // Rota dedicada ao Widget Android (sem exigir login OAuth)
  if (window.location.pathname === '/widget') {
    return <WidgetPage />;
  }

  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState('week');
  const [selectedWorkoutCode, setSelectedWorkoutCode] = useState('A');
  const [weekOffset, setWeekOffset] = useState(0);
  const [toast, setToast] = useState('');

  // Dados do Supabase
  const [settings, setSettings] = useState(null);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [workouts, setWorkouts] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [loadHistory, setLoadHistory] = useState([]);
  const [habits, setHabits] = useState([]);
  const [habitLogs, setHabitLogs] = useState([]);
  const [focusSessions, setFocusSessions] = useState([]);
  const [weeklyReviews, setWeeklyReviews] = useState([]);

  // Google Calendar
  const [googleEvents, setGoogleEvents] = useState([]);
  const [calendarStatus, setCalendarStatus] = useState('idle'); // 'idle' | 'loading' | 'connected' | 'expired'

  // Modo Foco (Pomodoro)
  const [focusTask, setFocusTask] = useState(undefined); // undefined = fechado, null = livre, object = tarefa

  const weekDays = useMemo(() => getWeekDays(weekOffset), [weekOffset]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Controle de sessão
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.provider_token) {
        saveGoogleProviderToken(data.session.provider_token);
      }
      setSession(data?.session || null);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (nextSession?.provider_token) {
        saveGoogleProviderToken(nextSession.provider_token);
      }
      setSession(nextSession || null);
      setAuthReady(true);
    });

    return () => listener?.subscription?.unsubscribe();
  }, []);

  // Aplicar tema claro/escuro
  useEffect(() => {
    const isLight = settings?.theme === 'light';
    document.documentElement.classList.toggle('dark', !isLight);
  }, [settings?.theme]);

  // Carregar dados do Supabase
  const loadAllData = useCallback(async () => {
    if (!session) return;
    const [
      settingsRes,
      projectsRes,
      tasksRes,
      workoutsRes,
      exercisesRes,
      logsRes,
      historyRes,
      habitsRes,
      habitLogsRes,
      focusRes,
      reviewsRes
    ] = await Promise.all([
      supabase.from('app_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('tasks').select('*').order('created_at', { ascending: false }),
      supabase.from('workouts').select('*').order('code', { ascending: true }),
      supabase.from('workout_exercises').select('*').order('sort_order', { ascending: true }),
      supabase.from('workout_logs').select('*').order('performed_at', { ascending: false }).limit(60),
      supabase.from('exercise_load_history').select('*').order('performed_at', { ascending: true }).limit(300),
      supabase.from('habits').select('*').eq('active', true).order('sort_order', { ascending: true }),
      supabase.from('habit_logs').select('*').order('log_date', { ascending: false }).limit(200),
      supabase.from('focus_sessions').select('*').order('started_at', { ascending: false }).limit(200),
      supabase.from('weekly_reviews').select('*').order('week_start', { ascending: false }).limit(20)
    ]);

    if (settingsRes.error && settingsRes.error.code === '42501') {
      setAuthError('Esta conta Google não tem permissão para acessar este Hub privado.');
      return;
    }

    setSettings(settingsRes.data || null);
    setProjects(projectsRes.data || []);
    setTasks(tasksRes.data || []);
    setWorkouts(workoutsRes.data || []);
    setExercises(exercisesRes.data || []);
    setWorkoutLogs(logsRes.data || []);
    setLoadHistory(historyRes.data || []);
    setHabits(habitsRes.data || []);
    setHabitLogs(habitLogsRes.data || []);
    setFocusSessions(focusRes.data || []);
    setWeeklyReviews(reviewsRes.data || []);
  }, [session]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Carregar eventos do Google Agenda para a semana visível
  const loadCalendar = useCallback(async () => {
    if (!session) return;
    const token = session.provider_token || getGoogleProviderToken();
    if (!token) {
      setCalendarStatus('expired');
      return;
    }
    setCalendarStatus('loading');
    try {
      const items = await fetchGoogleEvents(token, weekDays[0].iso, weekDays[6].iso);
      setGoogleEvents(items);
      setCalendarStatus('connected');
    } catch (err) {
      if (err.code === 'TOKEN_EXPIRED' || err.code === 'NO_TOKEN') {
        clearGoogleProviderToken();
        setCalendarStatus('expired');
      } else {
        setCalendarStatus('expired');
      }
    }
  }, [session, weekDays]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  // Captura Rápida
  const handleQuickSubmit = async ({ title, dueDate, dueTime, priority, category, target }) => {
    if (target === 'task' || target === 'both') {
      const { error } = await supabase.from('tasks').insert({
        title,
        due_date: dueDate,
        due_time: dueTime,
        priority,
        category
      });
      if (error) {
        showToast('Erro ao salvar tarefa.');
        return;
      }
    }

    if (target === 'event' || target === 'both') {
      const token = session?.provider_token || getGoogleProviderToken();
      try {
        await createGoogleEvent(token, {
          title,
          date: dueDate || toISODate(new Date()),
          startTime: dueTime,
          description: `Criado pelo Meu Hub Semanal (${category})`
        });
        await loadCalendar();
      } catch {
        showToast('Tarefa salva, mas reconecte o Google Agenda para criar eventos lá.');
        setCalendarStatus('expired');
      }
    }

    await loadAllData();
    showToast(target === 'event' ? 'Evento enviado ao Google Agenda!' : 'Lançado com sucesso!');
  };

  // Handlers de Tarefas
  const handleAddTask = async (payload) => {
    await supabase.from('tasks').insert(payload);
    await loadAllData();
  };

  const handleToggleTask = async (task) => {
    const completed = !task.completed;
    await supabase
      .from('tasks')
      .update({ completed, completed_at: completed ? new Date().toISOString() : null })
      .eq('id', task.id);
    await loadAllData();
  };

  const handleUpdateTask = async (id, patch) => {
    await supabase.from('tasks').update(patch).eq('id', id);
    await loadAllData();
  };

  const handleDeleteTask = async (id) => {
    await supabase.from('tasks').delete().eq('id', id);
    await loadAllData();
  };

  // Handlers de Hábitos
  const handleToggleHabit = async (habitId, logDate, completed) => {
    await supabase
      .from('habit_logs')
      .upsert({ habit_id: habitId, log_date: logDate, completed }, { onConflict: 'habit_id,log_date' });
    await loadAllData();
  };

  const handleAddHabit = async (payload) => {
    await supabase.from('habits').insert({ ...payload, sort_order: habits.length + 1 });
    await loadAllData();
  };

  const handleDeleteHabit = async (id) => {
    await supabase.from('habits').delete().eq('id', id);
    await loadAllData();
  };

  // Handlers de Treinos
  const handleUpdateWorkout = async (id, patch) => {
    await supabase.from('workouts').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id);
    await loadAllData();
  };

  const handleAddExercise = async (payload) => {
    await supabase.from('workout_exercises').insert(payload);
    await loadAllData();
  };

  const handleBulkAddExercises = async (rows) => {
    if (!rows.length) return;
    await supabase.from('workout_exercises').insert(rows);
    await loadAllData();
    showToast(`${rows.length} exercícios importados!`);
  };

  const handleUpdateExercise = async (id, patch) => {
    await supabase.from('workout_exercises').update(patch).eq('id', id);
    await loadAllData();
  };

  const handleDeleteExercise = async (id) => {
    await supabase.from('workout_exercises').delete().eq('id', id);
    await loadAllData();
  };

  const handleFinishWorkout = async (workout, items) => {
    const todayIso = toISODate(new Date());
    const { data: logRow, error } = await supabase
      .from('workout_logs')
      .insert({
        workout_id: workout.id,
        workout_code: workout.code,
        performed_at: todayIso
      })
      .select()
      .single();

    if (error || !logRow) {
      showToast('Erro ao registrar treino.');
      return;
    }

    if (items.length > 0) {
      await supabase.from('exercise_load_history').insert(
        items.map((it) => ({
          workout_log_id: logRow.id,
          exercise_id: it.exercise_id,
          exercise_name: it.exercise_name,
          load_kg: it.load_kg,
          sets_completed: it.sets_completed,
          reps_text: it.reps_text,
          performed_at: todayIso
        }))
      );

      for (const it of items) {
        await supabase
          .from('workout_exercises')
          .update({ current_load_kg: it.load_kg })
          .eq('id', it.exercise_id);
      }
    }

    await loadAllData();
    showToast(`Treino ${workout.code} finalizado e cargas registradas!`);
  };

  // Handlers de Projetos
  const handleAddProject = async (payload) => {
    await supabase.from('projects').insert(payload);
    await loadAllData();
  };

  const handleUpdateProject = async (id, patch) => {
    await supabase.from('projects').update(patch).eq('id', id);
    await loadAllData();
  };

  const handleDeleteProject = async (id) => {
    await supabase.from('projects').delete().eq('id', id);
    await loadAllData();
  };

  // Pomodoro
  const handleSaveFocusSession = async (taskId, durationMinutes) => {
    await supabase.from('focus_sessions').insert({ task_id: taskId, duration_minutes: durationMinutes });
    if (taskId) {
      const found = tasks.find((t) => t.id === taskId);
      if (found) {
        await supabase
          .from('tasks')
          .update({ focus_minutes: (found.focus_minutes || 0) + durationMinutes })
          .eq('id', taskId);
      }
    }
    await loadAllData();
    showToast(`+${durationMinutes} min de foco salvos!`);
  };

  // Revisão de Domingo
  const handleCloseWeek = async ({
    weekStartIso,
    nextMondayIso,
    tasksCompleted,
    pendingIds,
    workoutsCompleted,
    focusMinutesTotal,
    notes
  }) => {
    if (pendingIds.length > 0) {
      await supabase.from('tasks').update({ due_date: nextMondayIso }).in('id', pendingIds);
    }
    await supabase.from('weekly_reviews').upsert(
      {
        week_start: weekStartIso,
        tasks_completed: tasksCompleted,
        tasks_moved: pendingIds.length,
        workouts_completed: workoutsCompleted,
        focus_minutes_total: focusMinutesTotal,
        notes
      },
      { onConflict: 'week_start' }
    );
    await loadAllData();
    showToast(`Semana fechada! ${pendingIds.length} pendências movidas para segunda.`);
  };

  // Settings & Google
  const handleUpdateSettings = async (patch) => {
    await supabase.from('app_settings').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', 1);
    await loadAllData();
    showToast('Configurações salvas.');
  };

  const handleDeleteGoogleEvent = async (eventId) => {
    const token = session?.provider_token || getGoogleProviderToken();
    try {
      await deleteGoogleEvent(token, eventId);
      await loadCalendar();
      showToast('Evento removido do Google Agenda.');
    } catch {
      setCalendarStatus('expired');
      showToast('Reconecte o Google Agenda para remover eventos.');
    }
  };

  const handleSignOut = async () => {
    clearGoogleProviderToken();
    await supabase.auth.signOut();
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-400 text-sm">
        Carregando Meu Hub Semanal...
      </div>
    );
  }

  if (!session) {
    return <AuthScreen authError={authError} />;
  }

  const navItems = [
    { id: 'week', label: 'Semana', icon: Calendar },
    { id: 'workouts', label: 'Treinos', icon: Dumbbell },
    { id: 'tasks', label: 'Tarefas', icon: CheckSquare },
    { id: 'projects', label: 'Projetos', icon: FolderKanban },
    { id: 'review', label: 'Revisão', icon: CalendarCheck2 },
    { id: 'settings', label: 'Ajustes', icon: Settings }
  ];

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      {/* Header fixo */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-950/85 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white shadow">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-sm sm:text-base leading-none">Meu Hub Semanal</h1>
              <span className="text-[11px] text-slate-400 hidden sm:inline">Agenda • Treinos • Foco</span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            onClick={() => setFocusTask(null)}
            className="px-3 py-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Timer className="w-4 h-4" />
            <span className="hidden sm:inline">Pomodoro</span>
          </button>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="max-w-7xl mx-auto px-4 pt-4 space-y-4">
        <QuickCaptureBar
          onQuickSubmit={handleQuickSubmit}
          calendarConnected={calendarStatus === 'connected'}
        />

        {activeTab === 'week' && (
          <WeekView
            weekDays={weekDays}
            weekOffset={weekOffset}
            setWeekOffset={setWeekOffset}
            tasks={tasks}
            workouts={workouts}
            workoutLogs={workoutLogs}
            googleEvents={googleEvents}
            calendarStatus={calendarStatus}
            onReconnectCalendar={signInWithGoogleCalendar}
            onRefreshCalendar={loadCalendar}
            onDeleteGoogleEvent={handleDeleteGoogleEvent}
            onToggleTask={handleToggleTask}
            onStartFocus={(t) => setFocusTask(t)}
            onOpenWorkout={(code) => {
              setSelectedWorkoutCode(code);
              setActiveTab('workouts');
            }}
            habits={habits}
            habitLogs={habitLogs}
            onToggleHabit={handleToggleHabit}
            onAddHabit={handleAddHabit}
            onDeleteHabit={handleDeleteHabit}
          />
        )}

        {activeTab === 'workouts' && (
          <WorkoutsView
            workouts={workouts}
            exercises={exercises}
            workoutLogs={workoutLogs}
            loadHistory={loadHistory}
            initialCode={selectedWorkoutCode}
            onUpdateWorkout={handleUpdateWorkout}
            onAddExercise={handleAddExercise}
            onBulkAddExercises={handleBulkAddExercises}
            onUpdateExercise={handleUpdateExercise}
            onDeleteExercise={handleDeleteExercise}
            onFinishWorkout={handleFinishWorkout}
          />
        )}

        {activeTab === 'tasks' && (
          <TasksView
            tasks={tasks}
            projects={projects}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onStartFocus={(t) => setFocusTask(t)}
          />
        )}

        {activeTab === 'projects' && (
          <ProjectsView
            projects={projects}
            tasks={tasks}
            onAddProject={handleAddProject}
            onUpdateProject={handleUpdateProject}
            onDeleteProject={handleDeleteProject}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onUpdateTask={handleUpdateTask}
          />
        )}

        {activeTab === 'review' && (
          <SundayReviewView
            tasks={tasks}
            workoutLogs={workoutLogs}
            focusSessions={focusSessions}
            weeklyReviews={weeklyReviews}
            onCloseWeek={handleCloseWeek}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            userEmail={session.user?.email}
            onUpdateSettings={handleUpdateSettings}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      {/* Navegação inferior no celular */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-lg px-2 py-1.5 grid grid-cols-6 gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-semibold transition ${
                active ? 'text-indigo-500 bg-indigo-500/10' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Modal Pomodoro */}
      {focusTask !== undefined && (
        <PomodoroModal
          task={focusTask}
          settings={settings}
          onClose={() => setFocusTask(undefined)}
          onSaveSession={handleSaveFocusSession}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
