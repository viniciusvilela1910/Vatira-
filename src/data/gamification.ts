import type { VatiraState } from '../types/vatira';
import { todayISO } from '../utils/formatters';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: 'Consistência' | 'Aprendizado' | 'Organização' | 'Planejamento';
  xp: number;
  check: (state: VatiraState) => boolean;
}

export interface ChallengeDef {
  id: string;
  cadence: 'semanal' | 'mensal';
  title: string;
  description: string;
  xpReward: number;
  progress: (state: VatiraState) => { current: number; target: number };
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_plan',
    title: 'Arquiteto de Objetivos',
    description: 'Registrou pelo menos 1 meta pessoal com plano mensal definido.',
    category: 'Planejamento',
    xp: 80,
    check: (s) => s.goals.length >= 1,
  },
  {
    id: 'ach_three_goals',
    title: 'Visão Estruturada',
    description: 'Mantém 3 ou mais metas registradas com acompanhamento ativo.',
    category: 'Planejamento',
    xp: 140,
    check: (s) => s.goals.length >= 3,
  },
  {
    id: 'ach_budget_clear',
    title: 'Clareza Orçamentária',
    description: 'Definiu limites para pelo menos 3 categorias de despesas.',
    category: 'Planejamento',
    xp: 90,
    check: (s) => s.budgets.length >= 3,
  },
  {
    id: 'ach_habit_streak_3',
    title: 'Ritmo Constante',
    description: 'Alcançou uma sequência de 3 dias consecutivos em um hábito.',
    category: 'Consistência',
    xp: 100,
    check: (s) => s.habits.some((h) => computeHabitStreak(h.history) >= 3),
  },
  {
    id: 'ach_habit_streak_7',
    title: 'Semana Ininterrupta',
    description: 'Completou 7 dias seguidos de um mesmo hábito.',
    category: 'Consistência',
    xp: 220,
    check: (s) => s.habits.some((h) => computeHabitStreak(h.history) >= 7),
  },
  {
    id: 'ach_tasks_5',
    title: 'Execução Firme',
    description: 'Concluiu 5 tarefas na central de Organização.',
    category: 'Organização',
    xp: 110,
    check: (s) => s.tasks.filter((t) => t.completed).length >= 5,
  },
  {
    id: 'ach_notes_3',
    title: 'Segundo Cérebro',
    description: 'Organizou pelo menos 3 anotações ou ideias estruturadas.',
    category: 'Organização',
    xp: 75,
    check: (s) => s.notes.length >= 3,
  },
  {
    id: 'ach_academy_first',
    title: 'Estudante Contínuo',
    description: 'Concluiu a primeira aula na VATIRA Academia.',
    category: 'Aprendizado',
    xp: 90,
    check: (s) => s.academy.completedLessonIds.length >= 1,
  },
  {
    id: 'ach_academy_quiz_5',
    title: 'Domínio Aplicado',
    description: 'Concluiu 5 aulas ou questionários na VATIRA Academia.',
    category: 'Aprendizado',
    xp: 200,
    check: (s) => s.academy.completedLessonIds.length >= 5,
  },
  {
    id: 'ach_project_portfolio',
    title: 'Construtor de Portfólio',
    description: 'Registrou um projeto pessoal estruturado com etapas e habilidades.',
    category: 'Planejamento',
    xp: 120,
    check: (s) => s.projects.some((p) => p.tasks.length >= 2 && p.skills.length >= 1),
  },
];

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'chl_week_habits',
    cadence: 'semanal',
    title: 'Consistência nos Hábitos',
    description: 'Registrar 5 check-ins de hábitos nesta semana.',
    xpReward: 120,
    progress: (s) => {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 6);
      const minDate = weekAgo.toISOString().slice(0, 10);
      const count = s.habits.reduce(
        (acc, h) => acc + h.history.filter((d) => d >= minDate).length,
        0
      );
      return { current: Math.min(5, count), target: 5 };
    },
  },
  {
    id: 'chl_week_academy',
    cadence: 'semanal',
    title: 'Trilha de Conhecimento',
    description: 'Concluir 2 aulas na VATIRA Academia.',
    xpReward: 100,
    progress: (s) => ({
      current: Math.min(2, s.academy.completedLessonIds.length),
      target: 2,
    }),
  },
  {
    id: 'chl_month_tasks',
    cadence: 'mensal',
    title: 'Cadência de Entregas',
    description: 'Concluir 8 tarefas organizadas no mês.',
    xpReward: 180,
    progress: (s) => ({
      current: Math.min(8, s.tasks.filter((t) => t.completed).length),
      target: 8,
    }),
  },
  {
    id: 'chl_month_contributions',
    cadence: 'mensal',
    title: 'Disciplina de Metas',
    description: 'Registrar 3 aportes planejados nas suas metas.',
    xpReward: 160,
    progress: (s) => {
      const totalContribs = s.goals.reduce((acc, g) => acc + g.contributions.length, 0);
      return { current: Math.min(3, totalContribs), target: 3 };
    },
  },
];

export function computeHabitStreak(history: string[]): number {
  if (!history.length) return 0;
  const set = new Set(history);
  let streak = 0;
  const cursor = new Date(`${todayISO()}T00:00:00`);
  // Se hoje não foi marcado ainda, verifica a partir de ontem
  if (!set.has(cursor.toISOString().slice(0, 10))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (set.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computeUserXP(state: VatiraState): {
  totalXP: number;
  level: number;
  levelTitle: string;
  currentLevelXP: number;
  nextLevelXP: number;
} {
  const achXP = state.unlockedAchievementIds.reduce((sum, id) => {
    const found = ACHIEVEMENTS.find((a) => a.id === id);
    return sum + (found?.xp ?? 0);
  }, 0);
  const taskXP = state.tasks.filter((t) => t.completed).length * 15;
  const lessonXP = state.academy.completedLessonIds.length * 40;
  const exerciseXP = state.academy.completedExerciseIds.length * 25;
  const habitCheckXP = state.habits.reduce((sum, h) => sum + h.history.length * 10, 0);
  const studyXP = Math.floor(
    state.studies.reduce((sum, st) => sum + st.completedMinutes, 0) / 15
  ) * 10;

  const totalXP = achXP + taskXP + lessonXP + exerciseXP + habitCheckXP + studyXP;
  const level = Math.floor(totalXP / 250) + 1;
  const currentLevelXP = totalXP % 250;
  const nextLevelXP = 250;

  const titles = [
    'Iniciante Organizado',
    'Planejador Consistente',
    'Estrategista Pessoal',
    'Analista Disciplinado',
    'Arquiteto de Metas',
    'Mentor da Própria Rotina',
  ];
  const levelTitle = titles[Math.min(titles.length - 1, level - 1)];

  return { totalXP, level, levelTitle, currentLevelXP, nextLevelXP };
}
