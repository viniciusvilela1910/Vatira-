import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { SimpleBarChart, SimpleLineChart } from '../components/Charts';
import { CustomizeValuesModal } from '../components/CustomizeValuesModal';
import { useVatira } from '../context/VatiraContext';
import type { AssetItem, ExpenseEntry, IncomeEntry, Priority, WishlistItem } from '../types/vatira';
import {
  currentMonthISO,
  exportCSV,
  formatBRL,
  formatDateBR,
  parseCSVRows,
  todayISO,
  uid,
} from '../utils/formatters';

type FinanceTab = 'renda' | 'despesas' | 'orcamento' | 'patrimonio';

export const FinanceiroPage: React.FC = () => {
  const { state, activeSubTab, updateState, computedFinance } = useVatira();
  const [tab, setTab] = useState<FinanceTab>('renda');
  const [customizeValuesOpen, setCustomizeValuesOpen] = useState(false);
  const masked = state.settings.privacyBlurAmounts;

  useEffect(() => {
    if (
      activeSubTab === 'renda' ||
      activeSubTab === 'despesas' ||
      activeSubTab === 'orcamento' ||
      activeSubTab === 'patrimonio'
    ) {
      setTab(activeSubTab);
    }
  }, [activeSubTab]);

  // Form states
  const [incTitle, setIncTitle] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incKind, setIncKind] = useState<'mensal' | 'extra'>('mensal');
  const [incDate, setIncDate] = useState(todayISO());
  const [incCategory, setIncCategory] = useState('Salário / Pró-labore');

  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expKind, setExpKind] = useState<ExpenseEntry['kind']>('variavel');
  const [expCategory, setExpCategory] = useState('Alimentação');
  const [expDate, setExpDate] = useState(todayISO());
  const [expFilter, setExpFilter] = useState<'todas' | ExpenseEntry['kind']>('todas');
  const [expSearch, setExpSearch] = useState('');

  const [budCat, setBudCat] = useState('');
  const [budLimit, setBudLimit] = useState('');
  const [reservedInput, setReservedInput] = useState(String(state.reservedAmount));
  const [incomeGoalInput, setIncomeGoalInput] = useState(String(state.incomeGoalMonthly));

  useEffect(() => {
    setReservedInput(String(state.reservedAmount));
  }, [state.reservedAmount]);

  useEffect(() => {
    setIncomeGoalInput(String(state.incomeGoalMonthly));
  }, [state.incomeGoalMonthly]);

  const [assetName, setAssetName] = useState('');
  const [assetKind, setAssetKind] = useState<AssetItem['kind']>('bem');
  const [assetAmount, setAssetAmount] = useState('');
  const [assetNotes, setAssetNotes] = useState('');

  const [wishName, setWishName] = useState('');
  const [wishPrice, setWishPrice] = useState('');
  const [wishPriority, setWishPriority] = useState<Priority>('media');
  const [wishNeed, setWishNeed] = useState('4');

  const currentMonth = currentMonthISO();

  const monthlyComparison = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const i of state.incomes) {
      const m = i.date.slice(0, 7);
      const cur = map.get(m) ?? { income: 0, expense: 0 };
      cur.income += i.amount;
      map.set(m, cur);
    }
    for (const e of state.expenses) {
      const m = e.date.slice(0, 7);
      const cur = map.get(m) ?? { income: 0, expense: 0 };
      cur.expense += e.amount;
      map.set(m, cur);
    }
    const keys = Array.from(map.keys()).sort().slice(-6);
    return {
      labels: keys.map((k) => `${k.slice(5, 7)}/${k.slice(0, 4)}`),
      incomes: keys.map((k) => map.get(k)?.income ?? 0),
      expenses: keys.map((k) => map.get(k)?.expense ?? 0),
    };
  }, [state.incomes, state.expenses]);

  const expenseCategoriesSummary = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of state.expenses.filter((x) => x.date.startsWith(currentMonth))) {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
    }
    return {
      labels: Array.from(map.keys()),
      values: Array.from(map.values()),
    };
  }, [state.expenses, currentMonth]);

  const handleAddIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(incAmount.replace(',', '.'));
    if (!incTitle.trim() || !Number.isFinite(amount) || amount <= 0) return;
    const entry: IncomeEntry = {
      id: uid('inc'),
      title: incTitle.trim(),
      amount,
      kind: incKind,
      category: incCategory.trim() || 'Geral',
      date: incDate || todayISO(),
      recurring: incKind === 'mensal',
    };
    updateState(
      (prev) => ({ ...prev, incomes: [entry, ...prev.incomes] }),
      'Financeiro · Renda',
      `Renda registrada: ${entry.title} (${formatBRL(entry.amount)})`
    );
    setIncTitle('');
    setIncAmount('');
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(expAmount.replace(',', '.'));
    if (!expTitle.trim() || !Number.isFinite(amount) || amount <= 0) return;
    const entry: ExpenseEntry = {
      id: uid('exp'),
      title: expTitle.trim(),
      amount,
      kind: expKind,
      category: expCategory.trim() || 'Outros',
      date: expDate || todayISO(),
      paid: expKind !== 'planejada',
    };
    updateState(
      (prev) => ({ ...prev, expenses: [entry, ...prev.expenses] }),
      'Financeiro · Despesas',
      `Despesa registrada: ${entry.title} (${formatBRL(entry.amount)})`
    );
    setExpTitle('');
    setExpAmount('');
  };

  const handleImportCSVExpenses = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCSVRows(String(reader.result || ''));
      const imported: ExpenseEntry[] = [];
      for (let i = 1; i < rows.length; i++) {
        const [title, amountStr, category, kind, date] = rows[i];
        const amt = Number((amountStr || '').replace(',', '.'));
        if (title && Number.isFinite(amt) && amt > 0) {
          imported.push({
            id: uid('exp'),
            title,
            amount: amt,
            category: category || 'Importado',
            kind: (['fixa', 'variavel', 'assinatura', 'planejada'].includes(kind)
              ? kind
              : 'variavel') as ExpenseEntry['kind'],
            date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayISO(),
            paid: true,
          });
        }
      }
      if (imported.length > 0) {
        updateState(
          (prev) => ({ ...prev, expenses: [...imported, ...prev.expenses] }),
          'Financeiro · Importação',
          `${imported.length} despesas importadas via planilha CSV.`
        );
      }
    };
    reader.readAsText(file);
    ev.target.value = '';
  };

  const filteredExpenses = state.expenses.filter((e) => {
    if (expFilter !== 'todas' && e.kind !== expFilter) return false;
    if (
      expSearch.trim() &&
      !e.title.toLowerCase().includes(expSearch.toLowerCase()) &&
      !e.category.toLowerCase().includes(expSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const recurringIncomeForecast = state.incomes
    .filter((i) => i.recurring || i.kind === 'mensal')
    .reduce((s, i) => s + i.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111A15] dark:text-[#E8F0EB]">Financeiro</h1>
          <p className="text-sm text-[#60756A] dark:text-[#93A89C]">
            Controle manual de renda, despesas, orçamento e patrimônio em R$
          </p>
        </div>

        {/* Subcategorias obrigatórias + Personalizar valores */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCustomizeValuesOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#26352E] bg-white dark:bg-[#19231E] text-xs font-medium hover:border-[#078A5B] hover:text-[#078A5B] dark:hover:text-[#36C98A] transition-colors whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
            Personalizar valores
          </button>

          <div className="inline-flex items-center p-1 rounded-xl bg-[#E8EFEA] dark:bg-[#141D19] border border-[#D4DFD8] dark:border-[#25332C] overflow-x-auto">
            {(
              [
                ['renda', 'Minha Renda'],
                ['despesas', 'Despesas'],
                ['orcamento', 'Orçamento'],
                ['patrimonio', 'Patrimônio'],
              ] as Array<[FinanceTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  tab === id
                    ? 'bg-[#078A5B] text-white'
                    : 'text-[#4D6156] dark:text-[#93A89C] hover:text-[#111A15] dark:hover:text-[#E8F0EB]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <CustomizeValuesModal
        open={customizeValuesOpen}
        onClose={() => setCustomizeValuesOpen(false)}
      />

      {/* 5.1 MINHA RENDA */}
      {tab === 'renda' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Renda do mês</div>
              <div className="text-xl font-semibold font-mono-num mt-1 text-[#078A5B] dark:text-[#36C98A]">
                {formatBRL(computedFinance.monthlyIncome, masked)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Rendas extras (mês)</div>
              <div className="text-xl font-semibold font-mono-num mt-1">
                {formatBRL(
                  state.incomes
                    .filter((i) => i.kind === 'extra' && i.date.startsWith(currentMonth))
                    .reduce((s, i) => s + i.amount, 0),
                  masked
                )}
              </div>
            </div>
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Previsão recorrente</div>
              <div className="text-xl font-semibold font-mono-num mt-1">
                {formatBRL(recurringIncomeForecast, masked)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Meta mensal de renda</div>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="number"
                  value={incomeGoalInput}
                  onChange={(e) => setIncomeGoalInput(e.target.value)}
                  onBlur={() => {
                    const val = Math.max(0, Number(incomeGoalInput) || 0);
                    updateState(
                      (prev) => ({ ...prev, incomeGoalMonthly: val }),
                      'Financeiro · Renda',
                      `Meta de renda mensal atualizada para ${formatBRL(val)}`
                    );
                  }}
                  className="w-28 px-2 py-1 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-transparent font-mono-num text-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleAddIncome}
              className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-3"
            >
              <h2 className="text-base font-semibold">Registrar recebimento</h2>
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Descrição</label>
                <input
                  type="text"
                  required
                  value={incTitle}
                  onChange={(e) => setIncTitle(e.target.value)}
                  placeholder="Ex.: Salário, Freelance, Dividendos"
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Valor (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={incAmount}
                    onChange={(e) => setIncAmount(e.target.value)}
                    placeholder="0,00"
                    className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Tipo</label>
                  <select
                    value={incKind}
                    onChange={(e) => setIncKind(e.target.value as 'mensal' | 'extra')}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                  >
                    <option value="mensal">Renda mensal</option>
                    <option value="extra">Renda extra</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Categoria</label>
                  <input
                    type="text"
                    value={incCategory}
                    onChange={(e) => setIncCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Data</label>
                  <input
                    type="date"
                    value={incDate}
                    onChange={(e) => setIncDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-sm font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                Adicionar renda
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold">Comparação entre meses</h2>
                <span className="text-xs text-[#60756A] dark:text-[#93A89C]">
                  Meta mensal: {formatBRL(state.incomeGoalMonthly, masked)}
                </span>
              </div>
              <SimpleBarChart
                labels={monthlyComparison.labels}
                values={monthlyComparison.incomes}
                secondaryValues={monthlyComparison.expenses}
                primaryLabel="Renda"
                secondaryLabel="Despesas"
                height={185}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5">
            <h2 className="text-base font-semibold mb-3">Histórico de recebimentos</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-[#60756A] dark:text-[#93A89C] border-b border-[#D4DFD8] dark:border-[#25332C]">
                  <tr>
                    <th className="py-2.5 pr-4">Descrição</th>
                    <th className="py-2.5 pr-4">Tipo · Categoria</th>
                    <th className="py-2.5 pr-4">Data</th>
                    <th className="py-2.5 pr-4 text-right">Valor</th>
                    <th className="py-2.5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {state.incomes.map((inc) => (
                    <tr
                      key={inc.id}
                      className="border-b last:border-0 border-[#E5ECE7] dark:border-[#223029]"
                    >
                      <td className="py-2.5 pr-4 font-medium">{inc.title}</td>
                      <td className="py-2.5 pr-4 text-xs text-[#60756A] dark:text-[#93A89C]">
                        {inc.kind === 'mensal' ? 'Mensal' : 'Extra'} · {inc.category}
                      </td>
                      <td className="py-2.5 pr-4 font-mono-num text-xs">{formatDateBR(inc.date)}</td>
                      <td className="py-2.5 pr-4 font-mono-num text-right text-[#078A5B] dark:text-[#36C98A]">
                        {formatBRL(inc.amount, masked)}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            updateState(
                              (prev) => ({
                                ...prev,
                                incomes: prev.incomes.filter((x) => x.id !== inc.id),
                              }),
                              'Financeiro · Renda',
                              `Recebimento removido: ${inc.title}`
                            )
                          }
                          className="p-1.5 rounded-lg text-[#60756A] hover:text-red-500 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {state.incomes.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-sm text-[#60756A] dark:text-[#93A89C]">
                        Nenhum recebimento registrado manualmente.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5.2 DESPESAS */}
      {tab === 'despesas' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleAddExpense}
              className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-3"
            >
              <h2 className="text-base font-semibold">Registrar despesa</h2>
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Descrição</label>
                <input
                  type="text"
                  required
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="Ex.: Aluguel, Mercado, Streaming"
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Valor (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="0,00"
                    className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Classificação</label>
                  <select
                    value={expKind}
                    onChange={(e) => setExpKind(e.target.value as ExpenseEntry['kind'])}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                  >
                    <option value="fixa">Despesa fixa</option>
                    <option value="variavel">Despesa variável</option>
                    <option value="assinatura">Assinatura</option>
                    <option value="planejada">Compra planejada</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Categoria</label>
                  <input
                    type="text"
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Data</label>
                  <input
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-sm font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                Adicionar despesa
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold">Gastos por categoria (mês atual)</h2>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5">
                    <Upload className="w-3.5 h-3.5" />
                    Importar CSV
                    <input type="file" accept=".csv,.txt" onChange={handleImportCSVExpenses} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      exportCSV(
                        'vatira_despesas',
                        ['Descrição', 'Valor', 'Categoria', 'Tipo', 'Data'],
                        state.expenses.map((e) => [e.title, e.amount, e.category, e.kind, e.date])
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    Exportar CSV
                  </button>
                </div>
              </div>
              <SimpleBarChart
                labels={expenseCategoriesSummary.labels}
                values={expenseCategoriesSummary.values}
                primaryLabel="Gasto"
                height={185}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['todas', 'Todas'],
                    ['fixa', 'Fixas'],
                    ['variavel', 'Variáveis'],
                    ['assinatura', 'Assinaturas'],
                    ['planejada', 'Planejadas'],
                  ] as Array<['todas' | ExpenseEntry['kind'], string]>
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setExpFilter(k)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      expFilter === k
                        ? 'bg-[#078A5B] text-white'
                        : 'bg-[#F4F7F5] dark:bg-[#121A16] text-[#60756A] dark:text-[#93A89C]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={expSearch}
                onChange={(e) => setExpSearch(e.target.value)}
                placeholder="Filtrar despesas..."
                className="px-3 py-1.5 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs w-full sm:w-56"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-[#60756A] dark:text-[#93A89C] border-b border-[#D4DFD8] dark:border-[#25332C]">
                  <tr>
                    <th className="py-2.5 pr-4">Descrição</th>
                    <th className="py-2.5 pr-4">Classificação · Categoria</th>
                    <th className="py-2.5 pr-4">Data</th>
                    <th className="py-2.5 pr-4 text-right">Valor</th>
                    <th className="py-2.5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.map((exp) => (
                    <tr
                      key={exp.id}
                      className="border-b last:border-0 border-[#E5ECE7] dark:border-[#223029]"
                    >
                      <td className="py-2.5 pr-4 font-medium">{exp.title}</td>
                      <td className="py-2.5 pr-4 text-xs text-[#60756A] dark:text-[#93A89C]">
                        {exp.kind} · {exp.category}
                      </td>
                      <td className="py-2.5 pr-4 font-mono-num text-xs">{formatDateBR(exp.date)}</td>
                      <td className="py-2.5 pr-4 font-mono-num text-right">
                        {formatBRL(exp.amount, masked)}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            updateState(
                              (prev) => ({
                                ...prev,
                                expenses: prev.expenses.filter((x) => x.id !== exp.id),
                              }),
                              'Financeiro · Despesas',
                              `Despesa removida: ${exp.title}`
                            )
                          }
                          className="p-1.5 rounded-lg text-[#60756A] hover:text-red-500 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredExpenses.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-sm text-[#60756A] dark:text-[#93A89C]">
                        Nenhuma despesa encontrada para este filtro.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5.3 ORÇAMENTO + ANÁLISE DE COMPRAS / LISTA DE DESEJOS */}
      {tab === 'orcamento' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Orçamento planejado total</div>
              <div className="text-xl font-semibold font-mono-num mt-1">
                {formatBRL(state.budgets.reduce((s, b) => s + b.limit, 0), masked)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Realizado no mês</div>
              <div className="text-xl font-semibold font-mono-num mt-1">
                {formatBRL(computedFinance.monthlyExpenses, masked)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Previsão de saldo mensal</div>
              <div className="text-xl font-semibold font-mono-num mt-1 text-[#078A5B] dark:text-[#36C98A]">
                {formatBRL(computedFinance.availableCash, masked)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Dinheiro reservado (manual)</div>
              <input
                type="number"
                value={reservedInput}
                onChange={(e) => setReservedInput(e.target.value)}
                onBlur={() => {
                  const val = Math.max(0, Number(reservedInput) || 0);
                  updateState(
                    (prev) => ({ ...prev, reservedAmount: val }),
                    'Financeiro · Orçamento',
                    `Valor reservado ajustado para ${formatBRL(val)}`
                  );
                }}
                className="mt-1 w-32 px-2 py-1 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-transparent font-mono-num text-base font-semibold text-[#078A5B] dark:text-[#36C98A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-4">
              <h2 className="text-base font-semibold">Limites por categoria</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const limit = Number(budLimit.replace(',', '.'));
                  if (!budCat.trim() || !Number.isFinite(limit) || limit <= 0) return;
                  updateState(
                    (prev) => ({
                      ...prev,
                      budgets: [
                        ...prev.budgets.filter(
                          (b) => b.category.toLowerCase() !== budCat.trim().toLowerCase()
                        ),
                        { id: uid('bud'), category: budCat.trim(), limit },
                      ],
                    }),
                    'Financeiro · Orçamento',
                    `Limite definido: ${budCat.trim()} (${formatBRL(limit)})`
                  );
                  setBudCat('');
                  setBudLimit('');
                }}
                className="flex flex-wrap gap-2"
              >
                <input
                  type="text"
                  value={budCat}
                  onChange={(e) => setBudCat(e.target.value)}
                  placeholder="Categoria"
                  className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                />
                <input
                  type="number"
                  value={budLimit}
                  onChange={(e) => setBudLimit(e.target.value)}
                  placeholder="Limite R$"
                  className="w-32 px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
                >
                  Salvar limite
                </button>
              </form>

              <div className="space-y-3 pt-2">
                {state.budgets.map((b) => {
                  const spent = state.expenses
                    .filter((e) => e.category === b.category && e.date.startsWith(currentMonth))
                    .reduce((s, e) => s + e.amount, 0);
                  const pct = b.limit > 0 ? Math.min(100, (spent / b.limit) * 100) : 0;
                  const over = spent > b.limit;
                  return (
                    <div key={b.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#111A15] dark:text-[#E8F0EB]">
                          {b.category}
                        </span>
                        <span className="font-mono-num text-[#60756A] dark:text-[#93A89C]">
                          {formatBRL(spent, masked)} / {formatBRL(b.limit, masked)}
                          {over ? ' · Acima do limite' : ''}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E5ECE7] dark:bg-[#101814] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            over ? 'bg-red-500' : 'bg-[#078A5B] dark:bg-[#36C98A]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Análise de compras & Lista de desejos */}
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold">Análise de compras & Lista de desejos</h2>
                <p className="text-xs text-[#60756A] dark:text-[#93A89C]">
                  Avalie necessidade e impacto no saldo disponível antes de comprar
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const price = Number(wishPrice.replace(',', '.'));
                  if (!wishName.trim() || !Number.isFinite(price) || price <= 0) return;
                  const item: WishlistItem = {
                    id: uid('wish'),
                    name: wishName.trim(),
                    estimatedPrice: price,
                    priority: wishPriority,
                    necessityScore: Number(wishNeed) || 3,
                    status: 'avaliando',
                  };
                  updateState(
                    (prev) => ({ ...prev, wishlist: [item, ...prev.wishlist] }),
                    'Financeiro · Lista de Desejos',
                    `Item adicionado à análise de compras: ${item.name}`
                  );
                  setWishName('');
                  setWishPrice('');
                }}
                className="grid grid-cols-2 sm:grid-cols-4 gap-2"
              >
                <input
                  type="text"
                  value={wishName}
                  onChange={(e) => setWishName(e.target.value)}
                  placeholder="Item desejado"
                  className="col-span-2 px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                />
                <input
                  type="number"
                  value={wishPrice}
                  onChange={(e) => setWishPrice(e.target.value)}
                  placeholder="Preço R$"
                  className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
                <select
                  value={wishNeed}
                  onChange={(e) => setWishNeed(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
                >
                  <option value="5">Necessidade 5/5</option>
                  <option value="4">Necessidade 4/5</option>
                  <option value="3">Necessidade 3/5</option>
                  <option value="2">Necessidade 2/5</option>
                  <option value="1">Necessidade 1/5</option>
                </select>
                <select
                  value={wishPriority}
                  onChange={(e) => setWishPriority(e.target.value as Priority)}
                  className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
                >
                  <option value="alta">Prioridade alta</option>
                  <option value="media">Prioridade média</option>
                  <option value="baixa">Prioridade baixa</option>
                </select>
                <button
                  type="submit"
                  className="col-span-2 sm:col-span-3 px-4 py-2 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
                >
                  Analisar e adicionar à lista
                </button>
              </form>

              <div className="space-y-2.5">
                {state.wishlist.map((w) => {
                  const pctSaldo =
                    computedFinance.availableCash > 0
                      ? (w.estimatedPrice / computedFinance.availableCash) * 100
                      : 100;
                  return (
                    <div
                      key={w.id}
                      className="p-3 rounded-xl border border-[#E5ECE7] dark:border-[#24332C] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{w.name}</div>
                        <div className="text-xs text-[#60756A] dark:text-[#93A89C] font-mono-num">
                          {formatBRL(w.estimatedPrice, masked)} · Necessidade {w.necessityScore}/5 ·{' '}
                          {pctSaldo <= 40
                            ? 'Baixo impacto no saldo'
                            : 'Impacto relevante no saldo mensal'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            wishlist: prev.wishlist.filter((x) => x.id !== w.id),
                          }))
                        }
                        className="p-1.5 text-[#60756A] hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5.4 PATRIMÔNIO */}
      {tab === 'patrimonio' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Bens registrados</div>
              <div className="text-xl font-semibold font-mono-num mt-1">
                {formatBRL(
                  state.assets.filter((a) => a.kind === 'bem').reduce((s, a) => s + a.amount, 0),
                  masked
                )}
              </div>
            </div>
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Valores a receber</div>
              <div className="text-xl font-semibold font-mono-num mt-1 text-[#078A5B] dark:text-[#36C98A]">
                {formatBRL(
                  state.assets
                    .filter((a) => a.kind === 'receber')
                    .reduce((s, a) => s + a.amount, 0),
                  masked
                )}
              </div>
            </div>
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Empréstimos registrados</div>
              <div className="text-xl font-semibold font-mono-num mt-1 text-amber-500">
                {formatBRL(
                  state.assets
                    .filter((a) => a.kind === 'emprestimo')
                    .reduce((s, a) => s + a.amount, 0),
                  masked
                )}
              </div>
            </div>
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4">
              <div className="text-xs text-[#60756A] dark:text-[#93A89C]">Patrimônio líquido estimado</div>
              <div className="text-xl font-semibold font-mono-num mt-1 text-[#078A5B] dark:text-[#36C98A]">
                {formatBRL(computedFinance.netPatrimony, masked)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amount = Number(assetAmount.replace(',', '.'));
                if (!assetName.trim() || !Number.isFinite(amount) || amount <= 0) return;
                const item: AssetItem = {
                  id: uid('ast'),
                  name: assetName.trim(),
                  kind: assetKind,
                  amount,
                  date: todayISO(),
                  notes: assetNotes.trim() || undefined,
                };
                updateState(
                  (prev) => ({
                    ...prev,
                    assets: [item, ...prev.assets],
                  }),
                  'Financeiro · Patrimônio',
                  `Item patrimonial registrado: ${item.name} (${formatBRL(item.amount)})`
                );
                setAssetName('');
                setAssetAmount('');
                setAssetNotes('');
              }}
              className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-3"
            >
              <h2 className="text-base font-semibold">Registrar item patrimonial</h2>
              <input
                type="text"
                required
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
                placeholder="Nome do bem, recebível ou empréstimo"
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={assetKind}
                  onChange={(e) => setAssetKind(e.target.value as AssetItem['kind'])}
                  className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                >
                  <option value="bem">Bem registrado</option>
                  <option value="receber">Valor a receber</option>
                  <option value="emprestimo">Empréstimo / Passivo</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={assetAmount}
                  onChange={(e) => setAssetAmount(e.target.value)}
                  placeholder="Valor R$"
                  className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
              </div>
              <input
                type="text"
                value={assetNotes}
                onChange={(e) => setAssetNotes(e.target.value)}
                placeholder="Observação opcional"
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
              />
              <button
                type="submit"
                className="w-full px-4 py-2.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-sm font-medium"
              >
                Salvar registro patrimonial
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold">Evolução patrimonial estimada</h2>
                <button
                  type="button"
                  onClick={() => {
                    const label = new Date().toLocaleDateString('pt-BR', { month: 'short' });
                    updateState(
                      (prev) => ({
                        ...prev,
                        patrimonyHistory: [
                          ...prev.patrimonyHistory,
                          { month: label, value: computedFinance.netPatrimony },
                        ].slice(-12),
                      }),
                      'Financeiro · Patrimônio',
                      'Snapshot mensal de patrimônio registrado.'
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Registrar marco atual
                </button>
              </div>
              <SimpleLineChart
                labels={state.patrimonyHistory.map((p) => p.month)}
                values={state.patrimonyHistory.map((p) => p.value)}
                primaryLabel="Patrimônio estimado"
                height={185}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5">
            <h2 className="text-base font-semibold mb-3">Itens patrimoniais registrados</h2>
            <div className="divide-y divide-[#E5ECE7] dark:divide-[#223029]">
              {state.assets.map((ast) => (
                <div key={ast.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium">{ast.name}</div>
                    <div className="text-xs text-[#60756A] dark:text-[#93A89C]">
                      {ast.kind === 'bem'
                        ? 'Bem registrado'
                        : ast.kind === 'receber'
                        ? 'Valor a receber'
                        : 'Empréstimo registrado'}
                      {ast.notes ? ` · ${ast.notes}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono-num text-sm font-semibold ${
                        ast.kind === 'emprestimo'
                          ? 'text-amber-500'
                          : 'text-[#078A5B] dark:text-[#36C98A]'
                      }`}
                    >
                      {ast.kind === 'emprestimo' ? '-' : ''}
                      {formatBRL(ast.amount, masked)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          assets: prev.assets.filter((x) => x.id !== ast.id),
                        }))
                      }
                      className="p-1.5 text-[#60756A] hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
