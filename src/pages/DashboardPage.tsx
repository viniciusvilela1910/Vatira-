import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { SimpleBarChart } from '../components/Charts';
import { CustomizeValuesModal } from '../components/CustomizeValuesModal';
import { useVatira } from '../context/VatiraContext';
import { checkServerHasGeminiKey } from '../utils/aiRouter';
import { generateSummaryWithOptionalKey, getOptionalGeminiKey } from '../utils/clientGemini';
import { generateLocalSummary } from '../utils/localAiEngine';
import {
  computeGoalMetrics,
  formatBRL,
  formatDateBR,
  formatDateTimeBR,
  todayISO,
} from '../utils/formatters';

export const DashboardPage: React.FC = () => {
  const { state, updateState, navigate, computedFinance } = useVatira();
  const [editingOrder, setEditingOrder] = useState(false);
  const [customizeValuesOpen, setCustomizeValuesOpen] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const masked = state.settings.privacyBlurAmounts;
  const activeGoals = state.goals.filter((g) => g.status === 'ativa');

  const overallGoalsProgress = useMemo(() => {
    if (activeGoals.length === 0) return 0;
    const totalTarget = activeGoals.reduce((s, g) => s + g.targetAmount, 0);
    const totalCurrent = activeGoals.reduce((s, g) => s + Math.min(g.currentAmount, g.targetAmount), 0);
    return totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0;
  }, [activeGoals]);

  const pendingTasks = state.tasks.filter((t) => !t.completed);
  const completedTasks = state.tasks.filter((t) => t.completed);
  const todayStr = todayISO();
  const habitsDoneToday = state.habits.filter((h) => h.history.includes(todayStr)).length;

  const generateDashboardAiSummary = async () => {
    setAiLoading(true);
    setAiError(null);
    const scope = 'Resumo diário inteligente do painel inicial';
    const contextSnapshot = {
      financeiro: computedFinance,
      metasAtivas: activeGoals.map((g) => ({
        nome: g.name,
        atual: g.currentAmount,
        alvo: g.targetAmount,
        mensalPlanejado: g.monthlyPlanned,
      })),
      tarefasPendentes: pendingTasks.length,
      habitosHoje: `${habitsDoneToday}/${state.habits.length}`,
      projetosEmAndamento: state.projects.filter((p) => p.status === 'em_andamento').length,
    };

    try {
      const optionalKey = getOptionalGeminiKey();
      if (optionalKey) {
        const text = await generateSummaryWithOptionalKey(optionalKey, scope, contextSnapshot);
        if (text.trim()) {
          setAiSummary(text);
          return;
        }
      }

      if (await checkServerHasGeminiKey()) {
        const res = await fetch('/api/ai/summary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scope, contextSnapshot }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.summary) {
            setAiSummary(data.summary);
            return;
          }
        }
      }

      setAiSummary(generateLocalSummary(scope, state, computedFinance));
    } catch {
      setAiSummary(generateLocalSummary(scope, state, computedFinance));
    } finally {
      setAiLoading(false);
    }
  };

  const moveCard = (cardId: string, dir: -1 | 1) => {
    const order = [...state.settings.dashboardCardOrder];
    const idx = order.indexOf(cardId);
    if (idx === -1) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= order.length) return;
    [order[idx], order[targetIdx]] = [order[targetIdx], order[idx]];
    updateState((prev) => ({
      ...prev,
      settings: { ...prev.settings, dashboardCardOrder: order },
    }));
  };

  const renderCard = (cardId: string, index: number, total: number) => {
    const cardHeaderActions = editingOrder ? (
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => moveCard(cardId, -1)}
          disabled={index === 0}
          className="p-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#26352E] disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/5"
          title="Mover para cima"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => moveCard(cardId, 1)}
          disabled={index === total - 1}
          className="p-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#26352E] disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/5"
          title="Mover para baixo"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
      </div>
    ) : null;

    if (cardId === 'resumo_financeiro') {
      const budgetCategories = state.budgets.slice(0, 5);
      const currentMonth = todayStr.slice(0, 7);
      const labels = budgetCategories.map((b) => b.category);
      const realized = budgetCategories.map((b) =>
        state.expenses
          .filter((e) => e.category === b.category && e.date.startsWith(currentMonth))
          .reduce((s, e) => s + e.amount, 0)
      );
      const limits = budgetCategories.map((b) => b.limit);

      return (
        <section
          key={cardId}
          className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6"
        >
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#111A15] dark:text-[#E8F0EB]">
                Resumo financeiro
              </h2>
              <p className="text-xs text-[#60756A] dark:text-[#93A89C]">
                Orçamento planejado versus despesas registradas no mês
              </p>
            </div>
            <div className="flex items-center gap-2">
              {cardHeaderActions}
              <button
                type="button"
                onClick={() => navigate('financeiro', 'orcamento')}
                className="text-xs font-medium text-[#078A5B] dark:text-[#36C98A] hover:underline whitespace-nowrap shrink-0"
              >
                Abrir Financeiro
              </button>
            </div>
          </div>
          <SimpleBarChart
            labels={labels}
            values={realized}
            secondaryValues={limits}
            primaryLabel="Realizado"
            secondaryLabel="Limite planejado"
            unit="R$"
            height={175}
          />
        </section>
      );
    }

    if (cardId === 'metas_objetivos') {
      return (
        <section
          key={cardId}
          className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6"
        >
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#111A15] dark:text-[#E8F0EB]">
                Próximos objetivos
              </h2>
              <p className="text-xs text-[#60756A] dark:text-[#93A89C]">
                Progresso geral das metas ativas: {overallGoalsProgress.toFixed(1)}%
              </p>
            </div>
            <div className="flex items-center gap-2">
              {cardHeaderActions}
              <button
                type="button"
                onClick={() => navigate('metas')}
                className="text-xs font-medium text-[#078A5B] dark:text-[#36C98A] hover:underline whitespace-nowrap shrink-0"
              >
                Gerenciar Metas
              </button>
            </div>
          </div>

          {activeGoals.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#60756A] dark:text-[#93A89C]">
              Nenhuma meta ativa registrada ainda.
            </div>
          ) : (
            <div className="space-y-4">
              {activeGoals.slice(0, 3).map((goal) => {
                const m = computeGoalMetrics(goal);
                return (
                  <div key={goal.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium text-[#111A15] dark:text-[#E8F0EB] truncate">
                        {goal.name}
                      </span>
                      <span className="font-mono-num text-xs text-[#078A5B] dark:text-[#36C98A] shrink-0">
                        {m.progressPct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E5ECE7] dark:bg-[#101814] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#078A5B] dark:bg-[#36C98A]"
                        style={{ width: `${Math.min(100, m.progressPct)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#60756A] dark:text-[#93A89C] font-mono-num">
                      <span>
                        {formatBRL(goal.currentAmount, masked)} / {formatBRL(goal.targetAmount, masked)}
                      </span>
                      <span>
                        {m.estimatedMonthsByPlanned !== null
                          ? `Previsão: ${m.estimatedMonthsByPlanned} meses`
                          : `Prazo: ${formatDateBR(goal.deadline)}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      );
    }

    if (cardId === 'resumo_produtividade') {
      return (
        <section
          key={cardId}
          className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6"
        >
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#111A15] dark:text-[#E8F0EB]">
                Resumo de produtividade
              </h2>
              <p className="text-xs text-[#60756A] dark:text-[#93A89C]">
                Tarefas, hábitos e projetos em andamento
              </p>
            </div>
            <div className="flex items-center gap-2">
              {cardHeaderActions}
              <button
                type="button"
                onClick={() => navigate('organizacao')}
                className="text-xs font-medium text-[#078A5B] dark:text-[#36C98A] hover:underline whitespace-nowrap shrink-0"
              >
                Abrir Organização
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="p-3 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16]">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Tarefas pendentes</div>
              <div className="text-xl font-semibold font-mono-num mt-1">{pendingTasks.length}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16]">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Concluídas</div>
              <div className="text-xl font-semibold font-mono-num mt-1 text-[#078A5B] dark:text-[#36C98A]">
                {completedTasks.length}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16]">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Hábitos hoje</div>
              <div className="text-xl font-semibold font-mono-num mt-1">
                {habitsDoneToday}/{state.habits.length}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {pendingTasks.slice(0, 3).map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 py-2 border-b last:border-0 border-[#E5ECE7] dark:border-[#24332C] text-sm"
              >
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (prev) => ({
                        ...prev,
                        tasks: prev.tasks.map((item) =>
                          item.id === t.id
                            ? { ...item, completed: true, completedAt: todayStr }
                            : item
                        ),
                      }),
                      'Organização',
                      `Tarefa concluída: ${t.title}`
                    )
                  }
                  className="flex items-center gap-2.5 text-left hover:text-[#078A5B] dark:hover:text-[#36C98A] transition-colors truncate"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#93A89C]" />
                  <span className="truncate">{t.title}</span>
                </button>
                <span className="text-xs font-mono-num text-[#60756A] dark:text-[#93A89C] shrink-0">
                  {formatDateBR(t.dueDate)}
                </span>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (cardId === 'vatira_ia') {
      return (
        <section
          key={cardId}
          className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6"
        >
          <div className="flex items-center justify-between gap-4 mb-3">
            <div>
              <h2 className="text-base font-semibold text-[#111A15] dark:text-[#E8F0EB]">
                Resumo inteligente da VATIRA IA
              </h2>
              <p className="text-xs text-[#60756A] dark:text-[#93A89C]">
                Análise contextual gerada sob demanda pelo modelo Gemini
              </p>
            </div>
            <div className="flex items-center gap-2">
              {cardHeaderActions}
              <button
                type="button"
                onClick={generateDashboardAiSummary}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#078A5B] hover:bg-[#06754D] text-white transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
                {aiLoading ? 'Analisando...' : 'Gerar resumo'}
              </button>
            </div>
          </div>

          {aiError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-300 mb-3">
              {aiError}
            </div>
          )}

          {aiSummary ? (
            <div className="text-sm leading-relaxed text-[#2D3E35] dark:text-[#D5E1DA] whitespace-pre-line">
              {aiSummary}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16] text-sm text-[#4D6156] dark:text-[#93A89C] flex items-center justify-between gap-4">
              <span>
                Clique em &ldquo;Gerar resumo&rdquo; para receber uma leitura personalizada do seu
                fluxo financeiro, metas e rotina atual.
              </span>
              <button
                type="button"
                onClick={() => navigate('ia')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#078A5B] dark:text-[#36C98A] hover:underline whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Abrir chat
              </button>
            </div>
          )}
        </section>
      );
    }

    if (cardId === 'acesso_rapido') {
      return (
        <section
          key={cardId}
          className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6"
        >
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#111A15] dark:text-[#E8F0EB]">
                Acesso rápido
              </h2>
              <p className="text-xs text-[#60756A] dark:text-[#93A89C]">
                Atalhos diretos para suas ferramentas mais utilizadas
              </p>
            </div>
            {cardHeaderActions}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {state.settings.shortcuts.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => navigate(sc.section, sc.subTab ?? null)}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#D9E2DC] dark:border-[#27362E] bg-[#F8FBF9] dark:bg-[#131C18] hover:border-[#078A5B] dark:hover:border-[#36C98A] text-sm font-medium text-left transition-colors"
              >
                <span className="truncate">{sc.label}</span>
                <ArrowRight className="w-4 h-4 text-[#078A5B] dark:text-[#36C98A] shrink-0" />
              </button>
            ))}
          </div>
        </section>
      );
    }

    // atividades_recentes
    return (
      <section
        key={cardId}
        className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6"
      >
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#111A15] dark:text-[#E8F0EB]">
              Atividades recentes
            </h2>
            <p className="text-xs text-[#60756A] dark:text-[#93A89C]">
              Últimas atualizações registradas no seu workspace
            </p>
          </div>
          {cardHeaderActions}
        </div>
        {state.auditLogs.length === 0 ? (
          <div className="text-sm text-[#60756A] dark:text-[#93A89C]">
            Nenhuma atividade recente registrada.
          </div>
        ) : (
          <div className="space-y-2.5">
            {state.auditLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="flex items-start justify-between gap-3 py-2 border-b last:border-0 border-[#E5ECE7] dark:border-[#24332C] text-xs"
              >
                <div>
                  <span className="font-medium text-[#078A5B] dark:text-[#36C98A]">{log.area}</span>
                  <span className="mx-1.5 text-[#93A89C]">·</span>
                  <span className="text-[#111A15] dark:text-[#E8F0EB]">{log.description}</span>
                </div>
                <span className="font-mono-num text-[#60756A] dark:text-[#93A89C] shrink-0">
                  {formatDateTimeBR(log.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-6">
      {/* Saudação personalizada */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#D4DFD8] dark:border-[#25332C]">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#111A15] dark:text-[#E8F0EB]">
            Olá, {state.settings.displayName || 'Vinícius Vilela'}!
          </h1>
          <p className="mt-1 text-sm text-[#4D6156] dark:text-[#93A89C]">
            Bem-vindo ao seu painel pessoal de inteligência financeira, metas e organização. O VATIRA organiza informações inseridas manualmente por você e não realiza operações bancárias.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              updateState((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  privacyBlurAmounts: !prev.settings.privacyBlurAmounts,
                },
              }))
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#26352E] text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
          >
            {masked ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {masked ? 'Mostrar valores' : 'Ocultar valores'}
          </button>
          <button
            type="button"
            onClick={() => setCustomizeValuesOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#26352E] text-xs font-medium hover:border-[#078A5B] hover:text-[#078A5B] dark:hover:text-[#36C98A] transition-colors whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
            Personalizar valores
          </button>
          <button
            type="button"
            onClick={() => setEditingOrder((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              editingOrder
                ? 'border-[#078A5B] bg-[#078A5B] text-white'
                : 'border-[#D4DFD8] dark:border-[#26352E] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {editingOrder ? 'Concluir posição' : 'Personalizar painel'}
          </button>
        </div>
      </div>

      {/* KPIs principais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <button
          type="button"
          onClick={() => setCustomizeValuesOpen(true)}
          className="text-left rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4 hover:border-[#078A5B] transition-colors"
        >
          <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Valor total registrado</div>
          <div className="mt-1.5 text-lg font-semibold font-mono-num text-[#111A15] dark:text-[#E8F0EB]">
            {formatBRL(computedFinance.totalRegisteredBalance, masked)}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setCustomizeValuesOpen(true)}
          className="text-left rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4 hover:border-[#078A5B] transition-colors"
        >
          <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Renda mensal registrada</div>
          <div className="mt-1.5 text-lg font-semibold font-mono-num text-[#078A5B] dark:text-[#36C98A]">
            {formatBRL(computedFinance.monthlyIncome, masked)}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setCustomizeValuesOpen(true)}
          className="text-left rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4 hover:border-[#078A5B] transition-colors"
        >
          <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Despesas do mês</div>
          <div className="mt-1.5 text-lg font-semibold font-mono-num text-[#111A15] dark:text-[#E8F0EB]">
            {formatBRL(computedFinance.monthlyExpenses, masked)}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setCustomizeValuesOpen(true)}
          className="text-left rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4 hover:border-[#078A5B] transition-colors"
        >
          <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Valor reservado</div>
          <div className="mt-1.5 text-lg font-semibold font-mono-num text-[#078A5B] dark:text-[#36C98A]">
            {formatBRL(computedFinance.reservedAmount, masked)}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setCustomizeValuesOpen(true)}
          className="text-left rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4 hover:border-[#078A5B] transition-colors"
        >
          <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Dinheiro disponível</div>
          <div
            className={`mt-1.5 text-lg font-semibold font-mono-num ${
              computedFinance.availableCash >= 0
                ? 'text-[#078A5B] dark:text-[#36C98A]'
                : 'text-red-500'
            }`}
          >
            {formatBRL(computedFinance.availableCash, masked)}
          </div>
        </button>
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
          <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Metas ativas · Progresso</div>
          <div className="mt-1.5 text-lg font-semibold font-mono-num text-[#111A15] dark:text-[#E8F0EB]">
            {activeGoals.length} · {overallGoalsProgress.toFixed(0)}%
          </div>
        </div>
      </div>

      {/* Cards personalizáveis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {state.settings.dashboardCardOrder.map((cardId, idx, arr) =>
          renderCard(cardId, idx, arr.length)
        )}
      </div>

      <CustomizeValuesModal
        open={customizeValuesOpen}
        onClose={() => setCustomizeValuesOpen(false)}
      />
    </div>
  );
};
