import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialVatiraState } from '../data/defaultData';
import { ACHIEVEMENTS } from '../data/gamification';
import type {
  AiPendingAction,
  NavSection,
  VatiraState,
} from '../types/vatira';
import { todayISO, uid } from '../utils/formatters';

const STORAGE_KEY = 'vatira_state_v1';

interface VatiraContextValue {
  state: VatiraState;
  activeSection: NavSection;
  activeSubTab: string | null;
  navigate: (section: NavSection, subTab?: string | null) => void;
  updateState: (
    updater: (prev: VatiraState) => VatiraState,
    auditArea?: string,
    auditDescription?: string
  ) => void;
  resetToEmpty: () => void;
  restoreFromBackup: (jsonText: string) => { ok: boolean; error?: string };
  executeAiAction: (action: AiPendingAction, conversationId: string, messageId: string) => void;
  rejectAiAction: (actionId: string, conversationId: string, messageId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  computedFinance: {
    monthlyIncome: number;
    monthlyExpenses: number;
    totalRegisteredBalance: number;
    availableCash: number;
    reservedAmount: number;
    netPatrimony: number;
  };
  autoComputedFinance: {
    monthlyIncome: number;
    monthlyExpenses: number;
    totalRegisteredBalance: number;
    availableCash: number;
    reservedAmount: number;
    netPatrimony: number;
  };
  isLocked: boolean;
  unlockApp: (pin: string) => boolean;
}

const VatiraContext = createContext<VatiraContextValue | null>(null);

function loadInitialState(): VatiraState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialVatiraState();
    const parsed = JSON.parse(raw) as Partial<VatiraState>;
    const base = createInitialVatiraState();
    return {
      ...base,
      ...parsed,
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
        aiPersonality: {
          ...base.settings.aiPersonality,
          ...(parsed.settings?.aiPersonality ?? {}),
        },
      },
      academy: {
        ...base.academy,
        ...(parsed.academy ?? {}),
      },
    };
  } catch {
    return createInitialVatiraState();
  }
}

export const VatiraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<VatiraState>(loadInitialState);
  const [activeSection, setActiveSection] = useState<NavSection>('inicio');
  const [activeSubTab, setActiveSubTab] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    const init = loadInitialState();
    return !init.settings.pinLockEnabled || !init.settings.pinCode;
  });

  // Sync dark/light theme and accent CSS variables
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const accentMap: Record<string, [string, string]> = {
      emerald: ['#078A5B', '#36C98A'],
      jade: ['#067A54', '#2EC489'],
      teal: ['#0D7A6F', '#32C7B8'],
      mint: ['#0A8F63', '#4BE0A2'],
    };
    const [primary, bright] = accentMap[state.settings.accentColor] ?? accentMap.emerald;
    root.style.setProperty('--vatira-accent', primary);
    root.style.setProperty('--vatira-accent-bright', bright);
  }, [state.settings.theme, state.settings.accentColor]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Erro ao salvar estado local:', err);
    }
  }, [state]);

  const navigate = (section: NavSection, subTab: string | null = null) => {
    setActiveSection(section);
    setActiveSubTab(subTab);
  };

  const evaluateAchievements = (nextState: VatiraState): VatiraState => {
    const unlockedSet = new Set(nextState.unlockedAchievementIds);
    const newlyUnlocked: Array<{ id: string; title: string; unlockedAt: string }> = [];
    const newNotifications = [...nextState.notifications];

    for (const ach of ACHIEVEMENTS) {
      if (!unlockedSet.has(ach.id) && ach.check(nextState)) {
        unlockedSet.add(ach.id);
        newlyUnlocked.push({
          id: ach.id,
          title: ach.title,
          unlockedAt: todayISO(),
        });
        if (nextState.settings.notificationsEnabled) {
          newNotifications.unshift({
            id: uid('ntf'),
            title: `Conquista desbloqueada: ${ach.title}`,
            message: `${ach.description} (+${ach.xp} XP)`,
            kind: 'conquista',
            date: new Date().toISOString(),
            read: false,
            targetSection: 'conquistas',
          });
        }
      }
    }

    if (newlyUnlocked.length === 0) return nextState;
    return {
      ...nextState,
      unlockedAchievementIds: Array.from(unlockedSet),
      achievementHistory: [...newlyUnlocked, ...nextState.achievementHistory],
      notifications: newNotifications.slice(0, 40),
    };
  };

  const updateState = (
    updater: (prev: VatiraState) => VatiraState,
    auditArea?: string,
    auditDescription?: string
  ) => {
    setState((prev) => {
      let next = updater(prev);
      next.lastUpdated = new Date().toISOString();
      if (auditArea && auditDescription) {
        next = {
          ...next,
          auditLogs: [
            {
              id: uid('aud'),
              timestamp: new Date().toISOString(),
              area: auditArea,
              description: auditDescription,
            },
            ...next.auditLogs,
          ].slice(0, 120),
        };
      }
      return evaluateAchievements(next);
    });
  };

  const resetToEmpty = () => {
    const base = createInitialVatiraState();
    const emptyState: VatiraState = {
      ...base,
      incomes: [],
      expenses: [],
      budgets: [],
      incomeGoalMonthly: 0,
      reservedAmount: 0,
      financeOverrides: {},
      assets: [],
      patrimonyHistory: [],
      wishlist: [],
      goals: [],
      agenda: [],
      tasks: [],
      notes: [],
      habits: [],
      studies: [],
      projects: [],
      academy: {
        completedLessonIds: [],
        quizScores: {},
        completedExerciseIds: [],
        history: [],
      },
      longTermPlan: [],
      notifications: [],
      unlockedAchievementIds: [],
      achievementHistory: [],
      auditLogs: [
        {
          id: uid('aud'),
          timestamp: new Date().toISOString(),
          area: 'Configurações',
          description: 'Todos os registros pessoais foram limpos pelo usuário.',
        },
      ],
    };
    setState(emptyState);
  };

  const restoreFromBackup = (jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<VatiraState>;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.incomes) || !Array.isArray(parsed.goals)) {
        return { ok: false, error: 'Arquivo de backup inválido ou incompatível com o formato VATIRA.' };
      }
      const base = createInitialVatiraState();
      setState({
        ...base,
        ...parsed,
        auditLogs: [
          {
            id: uid('aud'),
            timestamp: new Date().toISOString(),
            area: 'Configurações',
            description: 'Dados restaurados a partir de backup JSON.',
          },
          ...(parsed.auditLogs ?? []),
        ].slice(0, 120),
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Não foi possível ler o JSON selecionado.' };
    }
  };

  const executeAiAction = (action: AiPendingAction, conversationId: string, messageId: string) => {
    updateState((prev) => {
      let next = { ...prev };
      const p = action.payload;

      if (action.type === 'create_goal') {
        next.goals = [
          {
            id: uid('goal'),
            name: String(p.name || 'Nova Meta'),
            description: String(p.description || 'Meta sugerida via VATIRA IA'),
            targetAmount: Math.max(1, Number(p.targetAmount) || 1000),
            currentAmount: Math.max(0, Number(p.currentAmount) || 0),
            monthlyPlanned: Math.max(0, Number(p.monthlyPlanned) || 100),
            deadline: String(p.deadline || todayISO()),
            priority: (p.priority as 'alta' | 'media' | 'baixa') || 'media',
            category: String(p.category || 'Geral'),
            status: 'ativa',
            stages: [],
            contributions: [],
            createdAt: todayISO(),
          },
          ...prev.goals,
        ];
      } else if (action.type === 'add_expense') {
        next.expenses = [
          {
            id: uid('exp'),
            title: String(p.title || 'Despesa'),
            amount: Math.max(0, Number(p.amount) || 0),
            category: String(p.category || 'Geral'),
            kind: (p.kind as 'fixa' | 'variavel' | 'assinatura' | 'planejada') || 'variavel',
            date: String(p.date || todayISO()),
            paid: true,
          },
          ...prev.expenses,
        ];
      } else if (action.type === 'add_income') {
        next.incomes = [
          {
            id: uid('inc'),
            title: String(p.title || 'Renda'),
            amount: Math.max(0, Number(p.amount) || 0),
            kind: (p.kind as 'mensal' | 'extra') || 'extra',
            category: 'Geral',
            date: String(p.date || todayISO()),
            recurring: p.kind === 'mensal',
          },
          ...prev.incomes,
        ];
      } else if (action.type === 'add_task') {
        next.tasks = [
          {
            id: uid('tsk'),
            title: String(p.title || 'Nova tarefa'),
            priority: (p.priority as 'alta' | 'media' | 'baixa') || 'media',
            dueDate: String(p.dueDate || todayISO()),
            category: 'Geral',
            completed: false,
          },
          ...prev.tasks,
        ];
      } else if (action.type === 'add_note') {
        next.notes = [
          {
            id: uid('not'),
            title: String(p.title || 'Anotação VATIRA IA'),
            folder: String(p.folder || 'Geral'),
            content: String(p.content || ''),
            isIdea: false,
            favorite: false,
            updatedAt: new Date().toISOString(),
          },
          ...prev.notes,
        ];
      } else if (action.type === 'add_habit') {
        next.habits = [
          {
            id: uid('hab'),
            name: String(p.name || 'Novo hábito'),
            category: 'Rotina',
            frequency: (p.frequency as 'diario' | 'semanal') || 'diario',
            history: [],
            createdAt: todayISO(),
          },
          ...prev.habits,
        ];
      }

      next.conversations = next.conversations.map((conv) =>
        conv.id !== conversationId
          ? conv
          : {
              ...conv,
              messages: conv.messages.map((m) =>
                m.id !== messageId
                  ? m
                  : {
                      ...m,
                      pendingActions: m.pendingActions?.map((a) =>
                        a.id === action.id ? { ...a, status: 'confirmada' } : a
                      ),
                    }
              ),
            }
      );

      return next;
    }, 'VATIRA IA', `Ação confirmada: ${action.summary}`);
  };

  const rejectAiAction = (actionId: string, conversationId: string, messageId: string) => {
    updateState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((conv) =>
        conv.id !== conversationId
          ? conv
          : {
              ...conv,
              messages: conv.messages.map((m) =>
                m.id !== messageId
                  ? m
                  : {
                      ...m,
                      pendingActions: m.pendingActions?.map((a) =>
                        a.id === actionId ? { ...a, status: 'recusada' } : a
                      ),
                    }
              ),
            }
      ),
    }));
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const autoComputedFinance = useMemo(() => {
    const currentMonth = todayISO().slice(0, 7);
    const monthlyIncome = state.incomes
      .filter((i) => i.date.startsWith(currentMonth))
      .reduce((sum, i) => sum + i.amount, 0);
    const monthlyExpenses = state.expenses
      .filter((e) => e.date.startsWith(currentMonth))
      .reduce((sum, e) => sum + e.amount, 0);

    const totalIncomes = state.incomes.reduce((s, i) => s + i.amount, 0);
    const totalExpenses = state.expenses.reduce((s, e) => s + e.amount, 0);
    const reservedAmount = state.reservedAmount;
    const totalRegisteredBalance = Math.max(0, totalIncomes - totalExpenses + reservedAmount);
    const availableCash = monthlyIncome - monthlyExpenses;

    const assetsSum = state.assets
      .filter((a) => a.kind !== 'emprestimo')
      .reduce((s, a) => s + a.amount, 0);
    const loansSum = state.assets
      .filter((a) => a.kind === 'emprestimo')
      .reduce((s, a) => s + a.amount, 0);
    const netPatrimony = assetsSum + reservedAmount - loansSum;

    return {
      monthlyIncome,
      monthlyExpenses,
      totalRegisteredBalance,
      availableCash,
      reservedAmount,
      netPatrimony,
    };
  }, [state.incomes, state.expenses, state.reservedAmount, state.assets]);

  const computedFinance = useMemo(() => {
    const ov = state.financeOverrides;
    const monthlyIncome = ov?.monthlyIncome ?? autoComputedFinance.monthlyIncome;
    const monthlyExpenses = ov?.monthlyExpenses ?? autoComputedFinance.monthlyExpenses;
    const reservedAmount = ov?.reservedAmount ?? autoComputedFinance.reservedAmount;
    const totalRegisteredBalance =
      ov?.totalRegisteredBalance ??
      Math.max(
        0,
        autoComputedFinance.totalRegisteredBalance -
          autoComputedFinance.reservedAmount +
          reservedAmount
      );
    const availableCash = ov?.availableCash ?? (monthlyIncome - monthlyExpenses);

    const netPatrimony =
      autoComputedFinance.netPatrimony - autoComputedFinance.reservedAmount + reservedAmount;

    return {
      monthlyIncome,
      monthlyExpenses,
      totalRegisteredBalance,
      availableCash,
      reservedAmount,
      netPatrimony,
    };
  }, [autoComputedFinance, state.financeOverrides]);

  const unlockApp = (pin: string) => {
    if (pin === state.settings.pinCode) {
      setUnlocked(true);
      return true;
    }
    return false;
  };

  return (
    <VatiraContext.Provider
      value={{
        state,
        activeSection,
        activeSubTab,
        navigate,
        updateState,
        resetToEmpty,
        restoreFromBackup,
        executeAiAction,
        rejectAiAction,
        markNotificationRead,
        markAllNotificationsRead,
        computedFinance,
        autoComputedFinance,
        isLocked: state.settings.pinLockEnabled && Boolean(state.settings.pinCode) && !unlocked,
        unlockApp,
      }}
    >
      {children}
    </VatiraContext.Provider>
  );
};

export function useVatira(): VatiraContextValue {
  const ctx = useContext(VatiraContext);
  if (!ctx) throw new Error('useVatira deve ser usado dentro de VatiraProvider');
  return ctx;
}
