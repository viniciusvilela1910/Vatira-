import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Sparkles } from 'lucide-react';
import { SimpleBarChart, SimpleLineChart } from '../components/Charts';
import { useVatira } from '../context/VatiraContext';
import { checkServerHasGeminiKey } from '../utils/aiRouter';
import { generateSummaryWithOptionalKey, getOptionalGeminiKey } from '../utils/clientGemini';
import { generateLocalSummary } from '../utils/localAiEngine';
import {
  computeGoalMetrics,
  exportCSV,
  exportReportPDF,
  formatBRL,
  todayISO,
} from '../utils/formatters';

type PeriodFilter = 'diario' | 'semanal' | 'mensal' | 'anual';
type DomainFilter = 'financeiro' | 'metas' | 'produtividade' | 'habitos';

export const RelatoriosPage: React.FC = () => {
  const { state, computedFinance } = useVatira();
  const masked = state.settings.privacyBlurAmounts;

  const [period, setPeriod] = useState<PeriodFilter>('mensal');
  const [domain, setDomain] = useState<DomainFilter>('financeiro');
  const [aiSummary, setAiSummary] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const periodCutoff = useMemo(() => {
    const dt = new Date();
    if (period === 'diario') dt.setDate(dt.getDate() - 1);
    else if (period === 'semanal') dt.setDate(dt.getDate() - 7);
    else if (period === 'mensal') dt.setMonth(dt.getMonth() - 1);
    else dt.setFullYear(dt.getFullYear() - 1);
    return dt.toISOString().slice(0, 10);
  }, [period]);

  const reportData = useMemo(() => {
    if (domain === 'financeiro') {
      const inc = state.incomes.filter((i) => i.date >= periodCutoff);
      const exp = state.expenses.filter((e) => e.date >= periodCutoff);
      const sumInc = inc.reduce((s, x) => s + x.amount, 0);
      const sumExp = exp.reduce((s, x) => s + x.amount, 0);
      return {
        title: `Relatório Financeiro (${period})`,
        metrics: [
          ['Entradas no período', formatBRL(sumInc, masked)],
          ['Saídas no período', formatBRL(sumExp, masked)],
          ['Saldo do período', formatBRL(sumInc - sumExp, masked)],
          ['Patrimônio estimado atual', formatBRL(computedFinance.netPatrimony, masked)],
        ] as Array<[string, string]>,
        chartLabels: ['Entradas', 'Saídas', 'Reservado', 'Patrimônio'],
        chartValues: [sumInc, sumExp, computedFinance.reservedAmount, Math.max(0, computedFinance.netPatrimony)],
        csvHeaders: ['Indicador', 'Valor'],
        csvRows: [
          ['Entradas no período', sumInc],
          ['Saídas no período', sumExp],
          ['Saldo do período', sumInc - sumExp],
          ['Patrimônio estimado', computedFinance.netPatrimony],
        ],
      };
    }

    if (domain === 'metas') {
      const rows = state.goals.map((g) => {
        const m = computeGoalMetrics(g);
        return [
          g.name,
          `${m.progressPct.toFixed(1)}% (${formatBRL(g.currentAmount, masked)} / ${formatBRL(g.targetAmount, masked)})`,
        ] as [string, string];
      });
      return {
        title: `Relatório de Metas (${period})`,
        metrics: (rows.length ? rows : [['Metas', 'Nenhuma meta cadastrada']]) as Array<[string, string]>,
        chartLabels: state.goals.map((g) => g.name.slice(0, 14)),
        chartValues: state.goals.map((g) => Math.round(computeGoalMetrics(g).progressPct)),
        csvHeaders: ['Meta', 'Atual', 'Desejado', 'Progresso %'],
        csvRows: state.goals.map((g) => [
          g.name,
          g.currentAmount,
          g.targetAmount,
          Number(computeGoalMetrics(g).progressPct.toFixed(1)),
        ]),
      };
    }

    if (domain === 'produtividade') {
      const total = state.tasks.length;
      const done = state.tasks.filter((t) => t.completed).length;
      const studyMins = state.studies.reduce((s, st) => s + st.completedMinutes, 0);
      return {
        title: `Relatório de Produtividade (${period})`,
        metrics: [
          ['Tarefas concluídas', `${done} de ${total}`],
          ['Projetos registrados', `${state.projects.length}`],
          ['Minutos de estudo acumulados', `${studyMins} min`],
          ['Notas e ideias salvas', `${state.notes.length}`],
        ] as Array<[string, string]>,
        chartLabels: ['Concluídas', 'Pendentes', 'Projetos', 'Notas'],
        chartValues: [done, total - done, state.projects.length, state.notes.length],
        csvHeaders: ['Indicador', 'Quantidade'],
        csvRows: [
          ['Tarefas concluídas', done],
          ['Tarefas pendentes', total - done],
          ['Projetos', state.projects.length],
          ['Minutos de estudo', studyMins],
        ],
      };
    }

    // habitos
    const habitRows = state.habits.map((h) => [
      h.name,
      `${h.history.filter((d) => d >= periodCutoff).length} registros no período`,
    ]) as Array<[string, string]>;
    return {
      title: `Relatório de Hábitos (${period})`,
      metrics: (habitRows.length ? habitRows : [['Hábitos', 'Nenhum hábito cadastrado']]) as Array<[string, string]>,
      chartLabels: state.habits.map((h) => h.name.slice(0, 14)),
      chartValues: state.habits.map((h) => h.history.filter((d) => d >= periodCutoff).length),
      csvHeaders: ['Hábito', 'Check-ins no período', 'Total histórico'],
      csvRows: state.habits.map((h) => [
        h.name,
        h.history.filter((d) => d >= periodCutoff).length,
        h.history.length,
      ]),
    };
  }, [domain, period, periodCutoff, state, computedFinance, masked]);

  const generateReportAi = async () => {
    setAiLoading(true);
    setAiError(null);
    const contextSnapshot = {
      periodo: period,
      dominio: domain,
      indicadores: reportData.metrics,
    };

    try {
      const optionalKey = getOptionalGeminiKey();
      if (optionalKey) {
        const text = await generateSummaryWithOptionalKey(
          optionalKey,
          reportData.title,
          contextSnapshot
        );
        if (text.trim()) {
          setAiSummary(text);
          return;
        }
      }

      if (await checkServerHasGeminiKey()) {
        const res = await fetch('/api/ai/summary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            scope: reportData.title,
            contextSnapshot,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.summary) {
            setAiSummary(data.summary);
            return;
          }
        }
      }

      setAiSummary(generateLocalSummary(reportData.title, state, computedFinance));
    } catch {
      setAiSummary(generateLocalSummary(reportData.title, state, computedFinance));
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111A15] dark:text-[#E8F0EB]">Relatórios</h1>
          <p className="text-sm text-[#60756A] dark:text-[#93A89C]">
            Comparação entre períodos, histórico, exportação em PDF/CSV e síntese pela VATIRA IA
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportReportPDF(
                reportData.title,
                `Período: ${period} · Domínio: ${domain}`,
                [{ heading: 'Indicadores Consolidados', rows: reportData.metrics }],
                aiSummary
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar PDF
          </button>
          <button
            type="button"
            onClick={() =>
              exportCSV(`vatira_relatorio_${domain}_${todayISO()}`, reportData.csvHeaders, reportData.csvRows)
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#26352E] text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Filtros de período e tipo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#E8EFEA] dark:bg-[#141D19] border border-[#D4DFD8] dark:border-[#25332C]">
          {(
            [
              ['diario', 'Diário'],
              ['semanal', 'Semanal'],
              ['mensal', 'Mensal'],
              ['anual', 'Anual'],
            ] as Array<[PeriodFilter, string]>
          ).map(([p, lbl]) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                period === p ? 'bg-[#078A5B] text-white' : 'text-[#60756A] dark:text-[#93A89C]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#E8EFEA] dark:bg-[#141D19] border border-[#D4DFD8] dark:border-[#25332C]">
          {(
            [
              ['financeiro', 'Financeiro'],
              ['metas', 'Metas'],
              ['produtividade', 'Produtividade'],
              ['habitos', 'Hábitos'],
            ] as Array<[DomainFilter, string]>
          ).map(([d, lbl]) => (
            <button
              key={d}
              type="button"
              onClick={() => setDomain(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                domain === d ? 'bg-[#078A5B] text-white' : 'text-[#60756A] dark:text-[#93A89C]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6">
          <h2 className="text-base font-semibold mb-4">{reportData.title}</h2>
          <SimpleBarChart
            labels={reportData.chartLabels}
            values={reportData.chartValues}
            primaryLabel="Valor"
            unit={domain === 'financeiro' ? 'R$' : domain === 'metas' ? '%' : 'un'}
            height={210}
          />
          {domain === 'financeiro' && state.patrimonyHistory.length > 0 && (
            <div className="mt-6 pt-5 border-t border-[#E5ECE7] dark:border-[#223029]">
              <h3 className="text-sm font-semibold mb-3">Evolução histórica patrimonial</h3>
              <SimpleLineChart
                labels={state.patrimonyHistory.map((p) => p.month)}
                values={state.patrimonyHistory.map((p) => p.value)}
                primaryLabel="Evolução"
                height={150}
              />
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5">
            <h2 className="text-base font-semibold mb-3">Indicadores do período</h2>
            <div className="divide-y divide-[#E5ECE7] dark:divide-[#223029]">
              {reportData.metrics.map(([lbl, val], idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#60756A] dark:text-[#93A89C]">{lbl}</span>
                  <span className="font-mono-num font-semibold text-right">{val}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Resumo produzido pela IA</h2>
              <button
                type="button"
                onClick={generateReportAi}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading ? 'Gerando...' : 'Analisar'}
              </button>
            </div>
            {aiError && (
              <div className="p-2.5 rounded-xl bg-red-500/10 text-xs text-red-500">{aiError}</div>
            )}
            <p className="text-sm leading-relaxed text-[#455A4F] dark:text-[#C5D4CB] whitespace-pre-line">
              {aiSummary ||
                'Clique em "Analisar" para gerar uma interpretação automática deste relatório com a VATIRA IA e incluí-la na exportação em PDF.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
