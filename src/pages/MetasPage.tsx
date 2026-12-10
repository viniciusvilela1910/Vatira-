import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { SimpleBarChart } from '../components/Charts';
import { useVatira } from '../context/VatiraContext';
import type { Goal, Priority } from '../types/vatira';
import { computeGoalMetrics, formatBRL, formatDateBR, todayISO, uid } from '../utils/formatters';

export const MetasPage: React.FC = () => {
  const { state, updateState } = useVatira();
  const masked = state.settings.privacyBlurAmounts;

  const [tab, setTab] = useState<'lista' | 'comparar'>('lista');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [monthlyPlanned, setMonthlyPlanned] = useState('');
  const [deadline, setDeadline] = useState(() => {
    const dt = new Date();
    dt.setFullYear(dt.getFullYear() + 1);
    return dt.toISOString().slice(0, 10);
  });
  const [priority, setPriority] = useState<Priority>('alta');
  const [category, setCategory] = useState('Objetivos');

  const [contribAmounts, setContribAmounts] = useState<Record<string, string>>({});
  const [stageTitles, setStageTitles] = useState<Record<string, string>>({});
  const [compareGoalId, setCompareGoalId] = useState<string>(state.goals[0]?.id ?? '');

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(targetAmount.replace(',', '.'));
    const current = Math.max(0, Number(currentAmount.replace(',', '.')) || 0);
    const monthly = Math.max(0, Number(monthlyPlanned.replace(',', '.')) || 0);
    if (!name.trim() || !Number.isFinite(target) || target <= 0) return;

    const newGoal: Goal = {
      id: uid('goal'),
      name: name.trim(),
      description: description.trim() || 'Objetivo pessoal cadastrado no VATIRA.',
      targetAmount: target,
      currentAmount: current,
      monthlyPlanned: monthly,
      deadline,
      priority,
      category: category.trim() || 'Geral',
      status: current >= target ? 'concluida' : 'ativa',
      stages: [],
      contributions:
        current > 0
          ? [{ id: uid('ctr'), amount: current, date: todayISO(), note: 'Valor inicial' }]
          : [],
      createdAt: todayISO(),
    };

    updateState(
      (prev) => ({ ...prev, goals: [newGoal, ...prev.goals] }),
      'Metas',
      `Nova meta criada: ${newGoal.name} (${formatBRL(newGoal.targetAmount)})`
    );
    setName('');
    setDescription('');
    setTargetAmount('');
    setCurrentAmount('0');
    setMonthlyPlanned('');
  };

  const addContribution = (goal: Goal) => {
    const raw = contribAmounts[goal.id] ?? '';
    const amount = Number(raw.replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) return;

    updateState(
      (prev) => ({
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== goal.id) return g;
          const nextCurrent = g.currentAmount + amount;
          return {
            ...g,
            currentAmount: nextCurrent,
            status: nextCurrent >= g.targetAmount ? 'concluida' : g.status,
            stages: g.stages.map((st) => ({
              ...st,
              completed: st.completed || nextCurrent >= st.targetAmount,
            })),
            contributions: [
              { id: uid('ctr'), amount, date: todayISO(), note: 'Aporte manual' },
              ...g.contributions,
            ],
          };
        }),
      }),
      'Metas',
      `Aporte de ${formatBRL(amount)} registrado na meta "${goal.name}"`
    );
    setContribAmounts((prev) => ({ ...prev, [goal.id]: '' }));
  };

  const addStage = (goalId: string) => {
    const title = (stageTitles[goalId] ?? '').trim();
    if (!title) return;
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const nextIndex = g.stages.length + 1;
        const suggestedVal = Math.round((g.targetAmount / (nextIndex + 1)) * nextIndex);
        return {
          ...g,
          stages: [
            ...g.stages,
            { id: uid('stg'), title, targetAmount: suggestedVal, completed: false },
          ],
        };
      }),
    }));
    setStageTitles((prev) => ({ ...prev, [goalId]: '' }));
  };

  const selectedCompareGoal = useMemo(
    () => state.goals.find((g) => g.id === compareGoalId) ?? state.goals[0] ?? null,
    [state.goals, compareGoalId]
  );

  const comparisonPlans = useMemo(() => {
    if (!selectedCompareGoal) return [];
    const remaining = Math.max(0, selectedCompareGoal.targetAmount - selectedCompareGoal.currentAmount);
    const base = Math.max(50, selectedCompareGoal.monthlyPlanned || 200);
    const plans = [
      { label: 'Plano Conservador (0,75x)', monthly: Math.round(base * 0.75) },
      { label: 'Plano Atual (1x)', monthly: Math.round(base) },
      { label: 'Plano Acelerado (1,5x)', monthly: Math.round(base * 1.5) },
    ];
    return plans.map((p) => ({
      ...p,
      months: p.monthly > 0 ? Math.ceil(remaining / p.monthly) : 0,
    }));
  }, [selectedCompareGoal]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111A15] dark:text-[#E8F0EB]">Metas</h1>
          <p className="text-sm text-[#60756A] dark:text-[#93A89C]">
            Cálculo automático de valor restante, previsão de conclusão e ritmo por mês, semana e dia
          </p>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-[#E8EFEA] dark:bg-[#141D19] border border-[#D4DFD8] dark:border-[#25332C]">
          <button
            type="button"
            onClick={() => setTab('lista')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
              tab === 'lista' ? 'bg-[#078A5B] text-white' : 'text-[#60756A] dark:text-[#93A89C]'
            }`}
          >
            Minhas Metas
          </button>
          <button
            type="button"
            onClick={() => setTab('comparar')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
              tab === 'comparar' ? 'bg-[#078A5B] text-white' : 'text-[#60756A] dark:text-[#93A89C]'
            }`}
          >
            Comparar Planos
          </button>
        </div>
      </div>

      {tab === 'lista' ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Formulário nova meta */}
          <form
            onSubmit={handleCreateGoal}
            className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-semibold">Criar nova meta</h2>
            <div>
              <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Nome da meta</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Comprar um produto"
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Descrição</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalhes do objetivo"
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Valor desejado (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  placeholder="2400"
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Valor atual (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={currentAmount}
                  onChange={(e) => setCurrentAmount(e.target.value)}
                  placeholder="100"
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Economia mensal (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={monthlyPlanned}
                  onChange={(e) => setMonthlyPlanned(e.target.value)}
                  placeholder="200"
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Prazo desejado</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Prioridade</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                >
                  <option value="alta">Alta</option>
                  <option value="media">Média</option>
                  <option value="baixa">Baixa</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Categoria</label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              Criar meta
            </button>
          </form>

          {/* Lista de metas */}
          <div className="xl:col-span-2 space-y-4">
            {state.goals.map((goal) => {
              const m = computeGoalMetrics(goal);
              return (
                <div
                  key={goal.id}
                  className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#60756A] dark:text-[#93A89C]">
                        {goal.category} · Prioridade {goal.priority} ·{' '}
                        {goal.status === 'ativa'
                          ? 'Ativa'
                          : goal.status === 'pausada'
                          ? 'Pausada'
                          : 'Concluída'}
                      </div>
                      <h3 className="text-lg font-semibold mt-0.5">{goal.name}</h3>
                      <p className="text-xs text-[#60756A] dark:text-[#93A89C] mt-0.5">
                        {goal.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {goal.status !== 'concluida' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateState(
                              (prev) => ({
                                ...prev,
                                goals: prev.goals.map((g) =>
                                  g.id === goal.id
                                    ? { ...g, status: g.status === 'ativa' ? 'pausada' : 'ativa' }
                                    : g
                                ),
                              }),
                              'Metas',
                              `Meta "${goal.name}" ${goal.status === 'ativa' ? 'pausada' : 'retomada'}`
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          {goal.status === 'ativa' ? (
                            <>
                              <Pause className="w-3.5 h-3.5" /> Pausar
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" /> Retomar
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          updateState(
                            (prev) => ({
                              ...prev,
                              goals: prev.goals.filter((g) => g.id !== goal.id),
                            }),
                            'Metas',
                            `Meta removida: ${goal.name}`
                          )
                        }
                        className="p-1.5 rounded-lg text-[#60756A] hover:text-red-500"
                        title="Excluir meta"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Barra de progresso */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5 font-mono-num">
                      <span>
                        Atual: <strong>{formatBRL(goal.currentAmount, masked)}</strong> · Restante:{' '}
                        <strong>{formatBRL(m.remaining, masked)}</strong>
                      </span>
                      <span className="text-[#078A5B] dark:text-[#36C98A] font-semibold">
                        {m.progressPct.toFixed(1)}% de {formatBRL(goal.targetAmount, masked)}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#E5ECE7] dark:bg-[#101814] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#078A5B] dark:bg-[#36C98A] transition-all"
                        style={{ width: `${m.progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Métricas calculadas automaticamente */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16]">
                      <div className="text-[#60756A] dark:text-[#93A89C]">Economia planejada</div>
                      <input
                        type="number"
                        value={goal.monthlyPlanned}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          updateState((prev) => ({
                            ...prev,
                            goals: prev.goals.map((g) =>
                              g.id === goal.id ? { ...g, monthlyPlanned: val } : g
                            ),
                          }));
                        }}
                        className="mt-0.5 w-full bg-transparent font-mono-num font-semibold text-[#078A5B] dark:text-[#36C98A] focus:outline-none"
                      />
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16]">
                      <div className="text-[#60756A] dark:text-[#93A89C]">Previsão de conclusão</div>
                      <div className="mt-0.5 font-mono-num font-semibold">
                        {m.estimatedMonthsByPlanned !== null
                          ? `${m.estimatedMonthsByPlanned} meses`
                          : 'Defina plano'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16]">
                      <div className="text-[#60756A] dark:text-[#93A89C]">Necessário / mês</div>
                      <div className="mt-0.5 font-mono-num font-semibold">
                        {formatBRL(m.requiredPerMonth, masked)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16]">
                      <div className="text-[#60756A] dark:text-[#93A89C]">Necessário / semana</div>
                      <div className="mt-0.5 font-mono-num font-semibold">
                        {formatBRL(m.requiredPerWeek, masked)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16]">
                      <div className="text-[#60756A] dark:text-[#93A89C]">Necessário / dia</div>
                      <div className="mt-0.5 font-mono-num font-semibold">
                        {formatBRL(m.requiredPerDay, masked)}
                      </div>
                    </div>
                  </div>

                  {/* Alerta de progresso */}
                  {state.settings.goalAlertsEnabled && !m.isOnTrack && m.remaining > 0 && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-300">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        Para atingir o prazo de {formatDateBR(goal.deadline)}, o ritmo necessário é{' '}
                        <strong>{formatBRL(m.requiredPerMonth)}/mês</strong> (atualmente planejado:{' '}
                        {formatBRL(goal.monthlyPlanned)}/mês).
                      </span>
                    </div>
                  )}

                  {/* Novo aporte + Etapas */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E5ECE7] dark:border-[#223029]">
                    <div className="space-y-2">
                      <div className="text-xs font-semibold">Registrar contribuição</div>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          step="0.01"
                          value={contribAmounts[goal.id] ?? ''}
                          onChange={(e) =>
                            setContribAmounts((prev) => ({ ...prev, [goal.id]: e.target.value }))
                          }
                          placeholder="Valor R$"
                          className="flex-1 px-3 py-1.5 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num"
                        />
                        <button
                          type="button"
                          onClick={() => addContribution(goal)}
                          className="px-3 py-1.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium whitespace-nowrap"
                        >
                          Registrar aporte
                        </button>
                      </div>
                      {goal.contributions.length > 0 && (
                        <div className="text-[11px] text-[#60756A] dark:text-[#93A89C] space-y-1 max-h-24 overflow-y-auto">
                          {goal.contributions.slice(0, 4).map((c) => (
                            <div key={c.id} className="flex justify-between font-mono-num">
                              <span>{formatDateBR(c.date)}</span>
                              <span className="text-[#078A5B] dark:text-[#36C98A]">
                                +{formatBRL(c.amount, masked)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold">Etapas da meta</div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={stageTitles[goal.id] ?? ''}
                          onChange={(e) =>
                            setStageTitles((prev) => ({ ...prev, [goal.id]: e.target.value }))
                          }
                          placeholder="Nova etapa intermediária"
                          className="flex-1 px-3 py-1.5 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => addStage(goal.id)}
                          className="px-3 py-1.5 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          Adicionar
                        </button>
                      </div>
                      <div className="space-y-1">
                        {goal.stages.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() =>
                              updateState((prev) => ({
                                ...prev,
                                goals: prev.goals.map((g) =>
                                  g.id !== goal.id
                                    ? g
                                    : {
                                        ...g,
                                        stages: g.stages.map((item) =>
                                          item.id === st.id
                                            ? { ...item, completed: !item.completed }
                                            : item
                                        ),
                                      }
                                ),
                              }))
                            }
                            className="flex items-center gap-2 text-xs text-left w-full py-0.5"
                          >
                            <CheckCircle2
                              className={`w-3.5 h-3.5 shrink-0 ${
                                st.completed
                                  ? 'text-[#078A5B] dark:text-[#36C98A]'
                                  : 'text-[#93A89C]'
                              }`}
                            />
                            <span className={st.completed ? 'line-through opacity-60' : ''}>
                              {st.title}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            {state.goals.length === 0 && (
              <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-10 text-center text-sm text-[#60756A] dark:text-[#93A89C]">
                Nenhuma meta criada ainda. Use o formulário ao lado para cadastrar sua primeira meta.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Comparador de planos de meta</h2>
              <p className="text-xs text-[#60756A] dark:text-[#93A89C]">
                Compare quantos meses são necessários em diferentes ritmos mensais de economia
              </p>
            </div>
            <select
              value={selectedCompareGoal?.id ?? ''}
              onChange={(e) => setCompareGoalId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
            >
              {state.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {selectedCompareGoal && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="space-y-3">
                {comparisonPlans.map((plan) => (
                  <div
                    key={plan.label}
                    className="p-4 rounded-xl border border-[#E5ECE7] dark:border-[#24332C] flex items-center justify-between"
                  >
                    <div>
                      <div className="text-sm font-medium">{plan.label}</div>
                      <div className="text-xs text-[#60756A] dark:text-[#93A89C] font-mono-num">
                        Aporte mensal: {formatBRL(plan.monthly, masked)}
                      </div>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="text-base font-semibold text-[#078A5B] dark:text-[#36C98A]">
                        {plan.months} meses
                      </div>
                      <div className="text-[11px] text-[#60756A] dark:text-[#93A89C]">estimativa</div>
                    </div>
                  </div>
                ))}
              </div>
              <SimpleBarChart
                labels={comparisonPlans.map((p) => p.label)}
                values={comparisonPlans.map((p) => p.months)}
                primaryLabel="Meses estimados"
                unit="un"
                height={180}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
