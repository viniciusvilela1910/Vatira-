export type NavSection =
  | 'inicio'
  | 'financeiro'
  | 'metas'
  | 'simuladores'
  | 'relatorios'
  | 'ia'
  | 'academia'
  | 'projetos'
  | 'organizacao'
  | 'conquistas'
  | 'configuracoes';

export type Priority = 'alta' | 'media' | 'baixa';

export interface IncomeEntry {
  id: string;
  title: string;
  amount: number;
  kind: 'mensal' | 'extra';
  category: string;
  date: string; // YYYY-MM-DD
  recurring: boolean;
  notes?: string;
}

export interface ExpenseEntry {
  id: string;
  title: string;
  amount: number;
  kind: 'fixa' | 'variavel' | 'assinatura' | 'planejada';
  category: string;
  date: string; // YYYY-MM-DD
  paid: boolean;
  notes?: string;
}

export interface CategoryBudget {
  id: string;
  category: string;
  limit: number;
}

export interface AssetItem {
  id: string;
  name: string;
  kind: 'bem' | 'receber' | 'emprestimo';
  amount: number;
  date: string;
  notes?: string;
}

export interface WishlistItem {
  id: string;
  name: string;
  estimatedPrice: number;
  priority: Priority;
  necessityScore: number; // 1-5
  waitUntil?: string;
  status: 'avaliando' | 'aprovada' | 'adiada' | 'comprada';
  notes?: string;
}

export interface GoalStage {
  id: string;
  title: string;
  targetAmount: number;
  completed: boolean;
}

export interface GoalContribution {
  id: string;
  amount: number;
  date: string;
  note?: string;
}

export interface Goal {
  id: string;
  name: string;
  description: string;
  targetAmount: number;
  currentAmount: number;
  monthlyPlanned: number;
  deadline: string; // YYYY-MM-DD
  priority: Priority;
  category: string;
  status: 'ativa' | 'pausada' | 'concluida';
  stages: GoalStage[];
  contributions: GoalContribution[];
  createdAt: string;
}

export interface AgendaEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  kind: 'compromisso' | 'evento' | 'lembrete';
  location?: string;
  notes?: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  priority: Priority;
  dueDate: string; // YYYY-MM-DD
  category: string;
  completed: boolean;
  completedAt?: string;
}

export interface NoteItem {
  id: string;
  title: string;
  folder: string;
  content: string;
  isIdea: boolean;
  favorite: boolean;
  updatedAt: string;
}

export interface HabitItem {
  id: string;
  name: string;
  category: string;
  frequency: 'diario' | 'semanal';
  history: string[]; // YYYY-MM-DD completed dates
  createdAt: string;
}

export interface StudyItem {
  id: string;
  subject: string;
  topic: string;
  schedule: string;
  targetMinutes: number;
  completedMinutes: number;
  status: 'pendente' | 'em_andamento' | 'concluido';
  notes?: string;
}

export interface ProjectTask {
  id: string;
  title: string;
  stage: string;
  deadline: string;
  completed: boolean;
}

export interface ProjectItem {
  id: string;
  name: string;
  idea: string;
  objective: string;
  deadline: string;
  status: 'ideacao' | 'em_andamento' | 'pausado' | 'concluido';
  estimatedCost: number;
  simulatedRevenue: number;
  stages: string[];
  tasks: ProjectTask[];
  skills: string[];
  inPortfolio: boolean;
  careerNote?: string;
  createdAt: string;
}

export interface AcademyProgress {
  completedLessonIds: string[];
  quizScores: Record<string, number>;
  completedExerciseIds: string[];
  history: Array<{ id: string; title: string; kind: 'aula' | 'quiz' | 'exercicio'; date: string }>;
}

export interface AiAttachment {
  id: string;
  name: string;
  mimeType: string;
  base64Data?: string;
  textContent?: string;
  previewUrl?: string;
}

export interface AiPendingAction {
  id: string;
  type: 'create_goal' | 'add_expense' | 'add_income' | 'add_task' | 'add_note' | 'add_habit';
  summary: string;
  payload: Record<string, unknown>;
  status: 'pendente' | 'confirmada' | 'recusada';
}

export interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  attachments?: AiAttachment[];
  pendingActions?: AiPendingAction[];
  feedback?: 'up' | 'down';
}

export interface AiConversation {
  id: string;
  title: string;
  favorite: boolean;
  updatedAt: string;
  messages: AiMessage[];
}

export interface AiPersonality {
  tone: 'direto' | 'equilibrado' | 'didatico' | 'analitico';
  detailLevel: 'conciso' | 'padrao' | 'aprofundado';
  customDirective: string;
  allowDataContext: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  kind: 'info' | 'alerta' | 'conquista';
  date: string;
  read: boolean;
  targetSection?: NavSection;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  area: string;
  description: string;
}

export interface LongTermMilestone {
  id: string;
  horizon: '1 ano' | '3 anos' | '5 anos' | '10 anos';
  title: string;
  category: string;
  targetDate: string;
  notes: string;
  completed: boolean;
}

export interface FavoriteShortcut {
  id: string;
  label: string;
  section: NavSection;
  subTab?: string;
}

export interface UserSettings {
  displayName: string;
  theme: 'dark' | 'light';
  accentColor: 'emerald' | 'jade' | 'teal' | 'mint';
  aiPersonality: AiPersonality;
  notificationsEnabled: boolean;
  goalAlertsEnabled: boolean;
  privacyBlurAmounts: boolean;
  pinLockEnabled: boolean;
  pinCode: string;
  dashboardCardOrder: string[];
  shortcuts: FavoriteShortcut[];
}

export interface FinanceOverrides {
  totalRegisteredBalance?: number;
  monthlyIncome?: number;
  monthlyExpenses?: number;
  reservedAmount?: number;
  availableCash?: number;
}

export interface VatiraState {
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
  budgets: CategoryBudget[];
  incomeGoalMonthly: number;
  reservedAmount: number;
  financeOverrides?: FinanceOverrides;
  assets: AssetItem[];
  patrimonyHistory: Array<{ month: string; value: number }>;
  wishlist: WishlistItem[];
  goals: Goal[];
  agenda: AgendaEvent[];
  tasks: TaskItem[];
  notes: NoteItem[];
  habits: HabitItem[];
  studies: StudyItem[];
  projects: ProjectItem[];
  academy: AcademyProgress;
  conversations: AiConversation[];
  activeConversationId: string;
  longTermPlan: LongTermMilestone[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  unlockedAchievementIds: string[];
  achievementHistory: Array<{ id: string; title: string; unlockedAt: string }>;
  settings: UserSettings;
  lastUpdated: string;
}
