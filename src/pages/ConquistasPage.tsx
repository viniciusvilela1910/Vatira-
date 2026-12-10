import React, { useMemo } from 'react';
import { Award, Flame, Medal, Trophy } from 'lucide-react';
import { useVatira } from '../context/VatiraContext';
import {
  ACHIEVEMENTS,
  CHALLENGES,
  computeHabitStreak,
  computeUserXP,
} from '../data/gamification';
import { formatDateBR } from '../utils/formatters';

export const ConquistasPage: React.FC = () => {
  const { state } = useVatira();

  const xpStats = useMemo(() => computeUserXP(state), [state]);
  const bestStreak = useMemo(
    () =>
      state.habits.reduce((max, h) => Math.max(max, computeHabitStreak(h.history)), 0),
    [state.habits]
  );
  const totalStudyMinutes = state.studies.reduce((s, st) => s + st.completedMinutes, 0);
  const totalTasksCompleted = state.tasks.filter((t) => t.completed).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111A15] dark:text-[#E8F0EB]">Conquistas</h1>
        <p className="text-sm text-[#60756A] dark:text-[#93A89C]">
          Gamificação focada em consistência, hábitos saudáveis, organização e aprendizado contínuo
        </p>
      </div>

      {/* Nível e XP */}
      <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#078A5B]/15 border border-[#078A5B]/40 flex items-center justify-center text-[#078A5B] dark:text-[#36C98A]">
              <Trophy className="w-7 h-7" />
            </div>
            <div>
              <div className="text-xs text-[#078A5B] dark:text-[#36C98A] font-medium">
                Nível {xpStats.level} · {xpStats.levelTitle}
              </div>
              <div className="text-2xl font-bold font-mono-num mt-0.5">{xpStats.totalXP} XP</div>
            </div>
          </div>

          <div className="w-full md:w-80 space-y-1.5">
            <div className="flex justify-between text-xs font-mono-num text-[#60756A] dark:text-[#93A89C]">
              <span>Progresso do nível</span>
              <span>
                {xpStats.currentLevelXP} / {xpStats.nextLevelXP} XP
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#E5ECE7] dark:bg-[#101814] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#078A5B] dark:bg-[#36C98A]"
                style={{ width: `${(xpStats.currentLevelXP / xpStats.nextLevelXP) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Estatísticas pessoais & Recordes */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
          <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Maior sequência atual</div>
          <div className="mt-1 text-xl font-bold font-mono-num flex items-center gap-1.5 text-[#078A5B] dark:text-[#36C98A]">
            <Flame className="w-5 h-5" />
            {bestStreak} dias
          </div>
        </div>
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
          <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Aulas concluídas</div>
          <div className="mt-1 text-xl font-bold font-mono-num">
            {state.academy.completedLessonIds.length}
          </div>
        </div>
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
          <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Tarefas concluídas</div>
          <div className="mt-1 text-xl font-bold font-mono-num">{totalTasksCompleted}</div>
        </div>
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
          <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Minutos de estudo</div>
          <div className="mt-1 text-xl font-bold font-mono-num">{totalStudyMinutes} min</div>
        </div>
      </div>

      {/* Desafios semanais e mensais */}
      <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6 space-y-4">
        <h2 className="text-base font-semibold">Desafios semanais e mensais</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CHALLENGES.map((ch) => {
            const { current, target } = ch.progress(state);
            const pct = Math.min(100, Math.round((current / target) * 100));
            return (
              <div
                key={ch.id}
                className="p-4 rounded-xl border border-[#E5ECE7] dark:border-[#24332C] bg-[#F8FBF9] dark:bg-[#121A16] space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#078A5B] dark:text-[#36C98A] font-medium">
                    Desafio {ch.cadence}
                  </span>
                  <span className="font-mono-num text-[#60756A] dark:text-[#93A89C]">
                    +{ch.xpReward} XP
                  </span>
                </div>
                <div className="text-sm font-semibold">{ch.title}</div>
                <p className="text-xs text-[#60756A] dark:text-[#93A89C]">{ch.description}</p>
                <div className="h-2 rounded-full bg-[#E5ECE7] dark:bg-[#0D1512] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#078A5B] dark:bg-[#36C98A]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono-num text-[#60756A] dark:text-[#93A89C]">
                  {current} / {target} ({pct}%)
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Medalhas e emblemas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6 space-y-4">
          <h2 className="text-base font-semibold">Medalhas e emblemas</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = state.unlockedAchievementIds.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`p-4 rounded-xl border transition-opacity ${
                    unlocked
                      ? 'border-[#078A5B]/50 bg-[#078A5B]/8'
                      : 'border-[#E5ECE7] dark:border-[#24332C] opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#60756A] dark:text-[#93A89C]">
                      {ach.category} · +{ach.xp} XP
                    </span>
                    {unlocked ? (
                      <Medal className="w-4 h-4 text-[#078A5B] dark:text-[#36C98A]" />
                    ) : (
                      <Award className="w-4 h-4 text-[#93A89C]" />
                    )}
                  </div>
                  <div className="text-sm font-semibold mt-1">{ach.title}</div>
                  <p className="text-xs text-[#60756A] dark:text-[#93A89C] mt-1">
                    {ach.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6">
          <h2 className="text-base font-semibold mb-3">Histórico de conquistas</h2>
          {state.achievementHistory.length === 0 ? (
            <div className="text-sm text-[#60756A] dark:text-[#93A89C]">
              Nenhuma conquista desbloqueada ainda.
            </div>
          ) : (
            <div className="divide-y divide-[#E5ECE7] dark:divide-[#223029]">
              {state.achievementHistory.map((item, idx) => (
                <div key={`${item.id}_${idx}`} className="py-2.5 flex justify-between text-xs">
                  <span className="font-medium">{item.title}</span>
                  <span className="font-mono-num text-[#60756A] dark:text-[#93A89C]">
                    {formatDateBR(item.unlockedAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
