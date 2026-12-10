import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  Calculator,
  CalendarCheck,
  FolderKanban,
  GraduationCap,
  Home,
  LayoutGrid,
  Lock,
  Menu,
  MessageSquareText,
  Search,
  Settings,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { VatiraProvider, useVatira } from './context/VatiraContext';
import { AcademiaPage } from './pages/AcademiaPage';
import { ConfiguracoesPage } from './pages/ConfiguracoesPage';
import { ConquistasPage } from './pages/ConquistasPage';
import { DashboardPage } from './pages/DashboardPage';
import { FinanceiroPage } from './pages/FinanceiroPage';
import { MetasPage } from './pages/MetasPage';
import { OrganizacaoPage } from './pages/OrganizacaoPage';
import { ProjetosPage } from './pages/ProjetosPage';
import { RelatoriosPage } from './pages/RelatoriosPage';
import { SimuladoresPage } from './pages/SimuladoresPage';
import { VatiraAiPage } from './pages/VatiraAiPage';
import type { NavSection } from './types/vatira';
import { formatDateTimeBR } from './utils/formatters';

const MAIN_MENU: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'financeiro', label: 'Financeiro', icon: Wallet },
  { id: 'metas', label: 'Metas', icon: Target },
  { id: 'simuladores', label: 'Simuladores', icon: Calculator },
  { id: 'relatorios', label: 'Relatórios', icon: BarChart3 },
  { id: 'ia', label: 'VATIRA IA', icon: MessageSquareText },
  { id: 'academia', label: 'Academia', icon: GraduationCap },
  { id: 'projetos', label: 'Projetos', icon: FolderKanban },
  { id: 'organizacao', label: 'Organização', icon: CalendarCheck },
  { id: 'conquistas', label: 'Conquistas', icon: Award },
  { id: 'configuracoes', label: 'Configurações', icon: Settings },
];

const VatiraShell: React.FC = () => {
  const {
    state,
    activeSection,
    navigate,
    markNotificationRead,
    markAllNotificationsRead,
    isLocked,
    unlockApp,
  } = useVatira();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ area: string; title: string; subtitle: string; section: NavSection; subTab?: string }> = [];

    MAIN_MENU.forEach((m) => {
      if (m.label.toLowerCase().includes(q)) {
        results.push({ area: 'Menu', title: m.label, subtitle: 'Área principal', section: m.id });
      }
    });

    state.incomes.forEach((i) => {
      if (i.title.toLowerCase().includes(q) || i.category.toLowerCase().includes(q)) {
        results.push({ area: 'Financeiro · Renda', title: i.title, subtitle: i.category, section: 'financeiro', subTab: 'renda' });
      }
    });
    state.expenses.forEach((e) => {
      if (e.title.toLowerCase().includes(q) || e.category.toLowerCase().includes(q)) {
        results.push({ area: 'Financeiro · Despesa', title: e.title, subtitle: e.category, section: 'financeiro', subTab: 'despesas' });
      }
    });
    state.goals.forEach((g) => {
      if (g.name.toLowerCase().includes(q) || g.description.toLowerCase().includes(q)) {
        results.push({ area: 'Metas', title: g.name, subtitle: g.category, section: 'metas' });
      }
    });
    state.tasks.forEach((t) => {
      if (t.title.toLowerCase().includes(q)) {
        results.push({ area: 'Organização · Tarefas', title: t.title, subtitle: t.category, section: 'organizacao' });
      }
    });
    state.notes.forEach((n) => {
      if (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)) {
        results.push({ area: 'Organização · Notas', title: n.title, subtitle: n.folder, section: 'organizacao' });
      }
    });
    state.projects.forEach((p) => {
      if (p.name.toLowerCase().includes(q) || p.idea.toLowerCase().includes(q)) {
        results.push({ area: 'Projetos', title: p.name, subtitle: p.status, section: 'projetos' });
      }
    });
    state.conversations.forEach((c) => {
      if (c.title.toLowerCase().includes(q)) {
        results.push({ area: 'VATIRA IA', title: c.title, subtitle: 'Conversa', section: 'ia' });
      }
    });

    return results.slice(0, 12);
  }, [searchQuery, state]);

  if (isLocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0D1512] text-[#E8F0EB] p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!unlockApp(pinInput)) {
              setPinError(true);
            }
          }}
          className="w-full max-w-sm rounded-2xl border border-[#25332C] bg-[#19231E] p-7 space-y-4 text-center"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#078A5B]/15 text-[#36C98A] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold">VATIRA Protegido</h1>
          <p className="text-xs text-[#93A89C]">
            Digite seu PIN pessoal para acessar os registros de {state.settings.displayName}.
          </p>
          <input
            type="password"
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError(false);
            }}
            placeholder="PIN"
            className="w-full px-4 py-2.5 rounded-xl border border-[#2A3A32] bg-[#0D1512] text-center font-mono-num text-base tracking-widest"
          />
          {pinError && <div className="text-xs text-red-400">PIN incorreto.</div>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-sm font-medium"
          >
            Desbloquear
          </button>
        </form>
      </div>
    );
  }

  if (activeSection === 'ia') {
    return (
      <div className="h-[100dvh] w-screen overflow-hidden bg-[#F4F7F5] text-[#111A15] dark:bg-[#0D1512] dark:text-[#E8F0EB]">
        <VatiraAiPage />
      </div>
    );
  }

  const activeMenuObj = MAIN_MENU.find((m) => m.id === activeSection) ?? MAIN_MENU[0];

  return (
    <div className="min-h-screen flex bg-[#F4F7F5] text-[#111A15] dark:bg-[#0D1512] dark:text-[#E8F0EB]">
      {/* Sidebar Desktop (260px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#D4DFD8] dark:border-[#1E2B24] bg-white dark:bg-[#111A16]">
        <div className="h-16 px-6 flex items-center border-b border-[#E5ECE7] dark:border-[#1E2B24]">
          <button
            type="button"
            onClick={() => navigate('inicio')}
            className="text-lg font-bold tracking-tight font-display text-[#078A5B] dark:text-[#36C98A] whitespace-nowrap"
          >
            VATIRA
          </button>
        </div>

        <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto" aria-label="Menu principal">
          {MAIN_MENU.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#078A5B] text-white'
                    : 'text-[#455A4F] dark:text-[#93A89C] hover:bg-[#EAF1EC] dark:hover:bg-[#19231E] hover:text-[#111A15] dark:hover:text-[#E8F0EB]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E5ECE7] dark:border-[#1E2B24] text-xs text-[#60756A] dark:text-[#93A89C]">
          <div className="font-medium text-[#111A15] dark:text-[#E8F0EB] truncate">
            {state.settings.displayName}
          </div>
          <div className="text-[11px] mt-0.5">Uso pessoal · R$ · DD/MM/AAAA</div>
        </div>
      </aside>

      {/* Drawer Mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white dark:bg-[#111A16] h-full flex flex-col border-r border-[#25332C]">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5ECE7] dark:border-[#1E2B24]">
              <span className="text-lg font-bold font-display text-[#078A5B] dark:text-[#36C98A]">
                VATIRA
              </span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1.5">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {MAIN_MENU.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigate(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      active
                        ? 'bg-[#078A5B] text-white'
                        : 'text-[#455A4F] dark:text-[#93A89C]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Conteúdo principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar limpa com 3 zonas */}
        <header className="h-14 px-4 sm:px-6 border-b border-[#D4DFD8] dark:border-[#1E2B24] bg-white/85 dark:bg-[#0D1512]/90 backdrop-blur-md flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#D4DFD8] dark:border-[#25332C]"
              aria-label="Abrir menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="lg:hidden font-bold font-display text-[#078A5B] dark:text-[#36C98A]">
                VATIRA
              </span>
              <span className="text-[#93A89C] hidden sm:inline">VATIRA</span>
              <span className="text-[#93A89C] hidden sm:inline">/</span>
              <span className="font-medium truncate">{activeMenuObj.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#D4DFD8] dark:border-[#25332C] bg-[#F8FBF9] dark:bg-[#19231E] text-xs text-[#60756A] dark:text-[#93A89C] hover:border-[#078A5B] whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Buscar</span>
              <span className="font-mono-num text-[10px] opacity-75 hidden md:inline">Ctrl+K</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-xl border border-[#D4DFD8] dark:border-[#25332C] bg-[#F8FBF9] dark:bg-[#19231E] hover:border-[#078A5B]"
                aria-label="Central de notificações"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#078A5B] text-white text-[10px] font-mono-num flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] shadow-xl p-4 z-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Central de notificações</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] text-[#078A5B] dark:text-[#36C98A] hover:underline"
                    >
                      Marcar todas como lidas
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E5ECE7] dark:divide-[#24332C]">
                    {state.notifications.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[#60756A] dark:text-[#93A89C]">
                        Nenhuma notificação no momento.
                      </div>
                    ) : (
                      state.notifications.slice(0, 10).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.targetSection) navigate(n.targetSection);
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left py-2.5 space-y-0.5 ${
                            n.read ? 'opacity-65' : ''
                          }`}
                        >
                          <div className="text-xs font-medium">{n.title}</div>
                          <div className="text-[11px] text-[#60756A] dark:text-[#93A89C]">
                            {n.message}
                          </div>
                          <div className="text-[10px] font-mono-num text-[#93A89C]">
                            {formatDateTimeBR(n.date)}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('ia')}
              className="px-3.5 py-1.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium whitespace-nowrap shrink-0"
            >
              VATIRA IA
            </button>
          </div>
        </header>

        {/* Área da página ativa */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-24 max-w-[1400px] w-full mx-auto">
          {activeSection === 'inicio' && <DashboardPage />}
          {activeSection === 'financeiro' && <FinanceiroPage />}
          {activeSection === 'metas' && <MetasPage />}
          {activeSection === 'simuladores' && <SimuladoresPage />}
          {activeSection === 'relatorios' && <RelatoriosPage />}
          {activeSection === 'academia' && <AcademiaPage />}
          {activeSection === 'projetos' && <ProjetosPage />}
          {activeSection === 'organizacao' && <OrganizacaoPage />}
          {activeSection === 'conquistas' && <ConquistasPage />}
          {activeSection === 'configuracoes' && <ConfiguracoesPage />}
        </main>
      </div>

      {/* Barra de navegação inferior estilo Nubank */}
      <nav
        aria-label="Navegação rápida inferior"
        className="fixed bottom-0 left-0 right-0 lg:left-64 z-40 pointer-events-none flex justify-center sm:pb-3 px-0 sm:px-4"
      >
        <div className="pointer-events-auto w-full sm:max-w-xl h-14 sm:h-16 grid grid-cols-5 items-center bg-white/95 dark:bg-[#19231E]/95 backdrop-blur-md border-t sm:border border-[#D4DFD8] dark:border-[#26352E] sm:rounded-2xl shadow-lg">
          {(
            [
              { id: 'inicio', label: 'Início', icon: Home },
              { id: 'financeiro', label: 'Financeiro', icon: Wallet },
              { id: 'metas', label: 'Metas', icon: Target },
              { id: 'ia', label: 'VATIRA IA', icon: MessageSquareText },
            ] as Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }>
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id && !moreSheetOpen;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMoreSheetOpen(false);
                  navigate(tab.id);
                }}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors whitespace-nowrap ${
                  active
                    ? 'text-[#078A5B] dark:text-[#36C98A]'
                    : 'text-[#60756A] dark:text-[#93A89C] hover:text-[#111A15] dark:hover:text-[#E8F0EB]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight">{tab.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreSheetOpen((v) => !v)}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors whitespace-nowrap ${
              moreSheetOpen ||
              ['simuladores', 'relatorios', 'academia', 'projetos', 'organizacao', 'conquistas', 'configuracoes'].includes(
                activeSection
              )
                ? 'text-[#078A5B] dark:text-[#36C98A]'
                : 'text-[#60756A] dark:text-[#93A89C] hover:text-[#111A15] dark:hover:text-[#E8F0EB]'
            }`}
          >
            <LayoutGrid className="w-5 h-5" />
            <span className="text-[10px] font-medium tracking-tight">Mais</span>
          </button>
        </div>
      </nav>

      {/* Bottom Sheet com as demais telas organizadas */}
      {moreSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end justify-center lg:pl-64"
          onClick={() => setMoreSheetOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-t-3xl border-t border-x border-[#D4DFD8] dark:border-[#26352E] bg-white dark:bg-[#19231E] p-5 pb-8 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#D4DFD8] dark:bg-[#2F4037] mx-auto" />
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Todas as áreas do VATIRA</h2>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                className="p-1.5 rounded-lg text-[#60756A] dark:text-[#93A89C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {MAIN_MENU.filter(
                (m) => !['inicio', 'financeiro', 'metas', 'ia'].includes(m.id)
              ).map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigate(item.id);
                      setMoreSheetOpen(false);
                    }}
                    className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl border text-xs font-medium text-left transition-colors ${
                      active
                        ? 'border-[#078A5B] bg-[#078A5B]/12 text-[#078A5B] dark:text-[#36C98A]'
                        : 'border-[#E5ECE7] dark:border-[#25332C] bg-[#F8FBF9] dark:bg-[#121A16] hover:border-[#078A5B]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 text-[#078A5B] dark:text-[#36C98A]" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Busca Global */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center pt-20 p-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[#E5ECE7] dark:border-[#24332C]">
              <Search className="w-4 h-4 text-[#078A5B] dark:text-[#36C98A]" />
              <input
                autoFocus
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar metas, despesas, notas, tarefas, projetos ou áreas..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button type="button" onClick={() => setSearchOpen(false)}>
                <X className="w-4 h-4 text-[#93A89C]" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {!searchQuery.trim() ? (
                <div className="p-6 text-center text-xs text-[#60756A] dark:text-[#93A89C]">
                  Digite para pesquisar em todo o seu workspace VATIRA.
                </div>
              ) : searchResults.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#60756A] dark:text-[#93A89C]">
                  Nenhum resultado encontrado para &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                searchResults.map((res, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      navigate(res.section, res.subTab ?? null);
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-[#EAF1EC] dark:hover:bg-[#121A16] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{res.title}</div>
                      <div className="text-xs text-[#60756A] dark:text-[#93A89C]">
                        {res.area} · {res.subtitle}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <VatiraProvider>
      <VatiraShell />
    </VatiraProvider>
  );
}
