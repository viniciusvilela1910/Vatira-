import React, { useMemo, useState } from 'react';
import { SimpleBarChart, SimpleLineChart } from '../components/Charts';
import { useVatira } from '../context/VatiraContext';
import { formatBRL, formatNumberBR } from '../utils/formatters';

type SimGroup = 'economia' | 'compras' | 'juros' | 'patrimonio';

type SimId =
  | 'economia_mensal'
  | 'economia_semanal'
  | 'economia_diaria'
  | 'prazo_metas'
  | 'renda_extra'
  | 'orcamento'
  | 'parceladas'
  | 'descontos'
  | 'juros_compostos'
  | 'inflacao'
  | 'poder_compra'
  | 'reserva_emergencia'
  | 'crescimento_patrimonial'
  | 'comparador_cenarios'
  | 'multiplas_metas';

const SIM_CATALOG: Array<{ id: SimId; group: SimGroup; title: string }> = [
  { id: 'economia_mensal', group: 'economia', title: 'Economia mensal' },
  { id: 'economia_semanal', group: 'economia', title: 'Economia semanal' },
  { id: 'economia_diaria', group: 'economia', title: 'Economia diária' },
  { id: 'prazo_metas', group: 'economia', title: 'Prazo de metas' },
  { id: 'multiplas_metas', group: 'economia', title: 'Múltiplas metas' },
  { id: 'renda_extra', group: 'compras', title: 'Renda extra' },
  { id: 'orcamento', group: 'compras', title: 'Orçamento' },
  { id: 'parceladas', group: 'compras', title: 'Compras parceladas' },
  { id: 'descontos', group: 'compras', title: 'Descontos' },
  { id: 'juros_compostos', group: 'juros', title: 'Juros compostos' },
  { id: 'inflacao', group: 'juros', title: 'Inflação' },
  { id: 'poder_compra', group: 'juros', title: 'Poder de compra' },
  { id: 'reserva_emergencia', group: 'patrimonio', title: 'Reserva de emergência' },
  { id: 'crescimento_patrimonial', group: 'patrimonio', title: 'Crescimento patrimonial' },
  { id: 'comparador_cenarios', group: 'patrimonio', title: 'Comparador de cenários' },
];

export const SimuladoresPage: React.FC = () => {
  const { state, computedFinance } = useVatira();
  const [group, setGroup] = useState<SimGroup>('economia');
  const [simId, setSimId] = useState<SimId>('economia_mensal');

  // Parâmetros compartilhados e editáveis
  const [valorAporte, setValorAporte] = useState(500);
  const [meses, setMeses] = useState(24);
  const [valorInicial, setValorInicial] = useState(1000);
  const [valorAlvo, setValorAlvo] = useState(12000);
  const [taxaAnual, setTaxaAnual] = useState(8);
  const [inflacaoAnual, setInflacaoAnual] = useState(4.5);

  // Compras & Orçamento
  const [precoProduto, setPrecoProduto] = useState(2400);
  const [descontoPct, setDescontoPct] = useState(10);
  const [parcelas, setParcelas] = useState(12);
  const [jurosParcelaMensal, setJurosParcelaMensal] = useState(0);
  const [rendaBase, setRendaBase] = useState(() => Math.max(3000, computedFinance.monthlyIncome || 5800));
  const [pctEssenciais, setPctEssenciais] = useState(50);
  const [pctLivres, setPctLivres] = useState(30);
  const [pctReserva, setPctReserva] = useState(20);
  const [horasExtraSemana, setHorasExtraSemana] = useState(6);
  const [valorHora, setValorHora] = useState(65);

  // Reserva & Cenários
  const [gastoEssencialMes, setGastoEssencialMes] = useState(3000);
  const [mesesCobertura, setMesesCobertura] = useState(6);
  const [cenarioA_aporte, setCenarioA_aporte] = useState(500);
  const [cenarioA_taxa, setCenarioA_taxa] = useState(6);
  const [cenarioB_aporte, setCenarioB_aporte] = useState(850);
  const [cenarioB_taxa, setCenarioB_taxa] = useState(8);

  const selectGroup = (g: SimGroup) => {
    setGroup(g);
    const first = SIM_CATALOG.find((s) => s.group === g);
    if (first) setSimId(first.id);
  };

  const result = useMemo(() => {
    const labels: string[] = [];
    const values: number[] = [];
    const secondaryValues: number[] = [];

    if (simId === 'economia_mensal' || simId === 'economia_semanal' || simId === 'economia_diaria') {
      const mult = simId === 'economia_mensal' ? 1 : simId === 'economia_semanal' ? 4.33 : 30;
      const periodName = simId === 'economia_mensal' ? 'mês' : simId === 'economia_semanal' ? 'semana' : 'dia';
      const mensalEquiv = valorAporte * mult;
      for (let m = 1; m <= Math.min(60, Math.max(2, meses)); m++) {
        labels.push(`M${m}`);
        values.push(valorInicial + mensalEquiv * m);
      }
      const total = valorInicial + mensalEquiv * meses;
      return {
        headline: formatBRL(total),
        subtitle: `Total acumulado estimado após ${meses} meses guardando ${formatBRL(valorAporte)} por ${periodName}`,
        chartType: 'line' as const,
        labels,
        values,
        primaryLabel: 'Acumulado nominal',
        explanation: `Mantendo constância de ${formatBRL(valorAporte)} por ${periodName} (~${formatBRL(mensalEquiv)}/mês), você acumula ${formatBRL(mensalEquiv * 12)} em 12 meses, sem considerar rendimentos.`,
        assumptions: [
          `Valor inicial considerado: ${formatBRL(valorInicial)}`,
          `Constância: ${formatBRL(valorAporte)} por ${periodName} (equivalente a ${formatBRL(mensalEquiv)}/mês)`,
          'Estimativa linear sem rendimento financeiro embutido.',
        ],
      };
    }

    if (simId === 'prazo_metas') {
      const remaining = Math.max(0, valorAlvo - valorInicial);
      const monthsNeeded = valorAporte > 0 ? Math.ceil(remaining / valorAporte) : 0;
      const steps = Math.min(36, Math.max(2, monthsNeeded || 6));
      for (let m = 1; m <= steps; m++) {
        labels.push(`M${m}`);
        values.push(Math.min(valorAlvo, valorInicial + valorAporte * m));
      }
      return {
        headline: monthsNeeded > 0 ? `${monthsNeeded} meses` : 'Objetivo atingido',
        subtitle: `Restam ${formatBRL(remaining)} para atingir ${formatBRL(valorAlvo)}`,
        chartType: 'line' as const,
        labels,
        values,
        primaryLabel: 'Progresso estimado',
        explanation: `Com economia mensal de ${formatBRL(valorAporte)}, o objetivo de ${formatBRL(valorAlvo)} é alcançado em aproximadamente ${monthsNeeded} meses (${formatNumberBR(monthsNeeded / 12, 1)} anos).`,
        assumptions: [
          `Valor desejado: ${formatBRL(valorAlvo)} · Valor atual: ${formatBRL(valorInicial)}`,
          `Economia mensal informada: ${formatBRL(valorAporte)}`,
          'Estimativa linear sem considerar correção de preço ou juros.',
        ],
      };
    }

    if (simId === 'multiplas_metas') {
      const metasAtivas = state.goals.filter((g) => g.status === 'ativa');
      const totalPlanned = metasAtivas.reduce((s, g) => s + Math.max(1, g.monthlyPlanned), 0) || 1;
      const distribuicao = metasAtivas.map((g) => {
        const share = (Math.max(1, g.monthlyPlanned) / totalPlanned) * valorAporte;
        const rem = Math.max(0, g.targetAmount - g.currentAmount);
        const estMonths = share > 0 ? Math.ceil(rem / share) : 0;
        return { name: g.name, share, estMonths };
      });
      return {
        headline: `${metasAtivas.length} metas simuladas`,
        subtitle: `Distribuição proporcional de ${formatBRL(valorAporte)}/mês entre suas metas ativas`,
        chartType: 'bar' as const,
        labels: distribuicao.map((d) => d.name.slice(0, 14)),
        values: distribuicao.map((d) => Math.round(d.share)),
        primaryLabel: 'Aporte mensal alocado',
        explanation:
          distribuicao.length > 0
            ? distribuicao
                .map((d) => `${d.name}: ${formatBRL(d.share)}/mês (~${d.estMonths} meses restantes)`)
                .join(' | ')
            : 'Cadastre metas ativas no módulo Metas para simular a distribuição simultânea.',
        assumptions: [
          `Orçamento mensal para metas: ${formatBRL(valorAporte)}`,
          'Rateio proporcional ao planejamento mensal atual de cada meta ativa.',
        ],
      };
    }

    if (simId === 'renda_extra') {
      const mensalExtra = horasExtraSemana * 4.33 * valorHora;
      const anualExtra = mensalExtra * 12;
      for (let m = 1; m <= 12; m++) {
        labels.push(`M${m}`);
        values.push(mensalExtra * m);
      }
      return {
        headline: `${formatBRL(mensalExtra)}/mês`,
        subtitle: `Potencial bruto estimado de ${formatBRL(anualExtra)} em 12 meses`,
        chartType: 'bar' as const,
        labels,
        values,
        primaryLabel: 'Renda extra acumulada',
        explanation: `Dedicando ${horasExtraSemana}h por semana a ${formatBRL(valorHora)}/hora, o incremento bruto mensal estimado é de ${formatBRL(mensalExtra)}.`,
        assumptions: [
          `${horasExtraSemana}h semanais × 4,33 semanas/mês`,
          `Valor por hora informado: ${formatBRL(valorHora)} (antes de eventuais impostos ou custos operacionais).`,
        ],
      };
    }

    if (simId === 'orcamento') {
      const ess = (rendaBase * pctEssenciais) / 100;
      const liv = (rendaBase * pctLivres) / 100;
      const resv = (rendaBase * pctReserva) / 100;
      return {
        headline: formatBRL(resv),
        subtitle: `Reserva mensal sugerida (${pctReserva}% de ${formatBRL(rendaBase)})`,
        chartType: 'bar' as const,
        labels: ['Essenciais', 'Livres / Estilo', 'Reserva / Metas'],
        values: [ess, liv, resv],
        primaryLabel: 'Alocação mensal',
        explanation: `Com renda de ${formatBRL(rendaBase)}, a divisão ${pctEssenciais}/${pctLivres}/${pctReserva} destina ${formatBRL(ess)} para essenciais, ${formatBRL(liv)} para livres e ${formatBRL(resv)} para metas.`,
        assumptions: [
          `Renda mensal de referência: ${formatBRL(rendaBase)}`,
          `Soma dos percentuais informados: ${pctEssenciais + pctLivres + pctReserva}%`,
        ],
      };
    }

    if (simId === 'parceladas') {
      const aVista = precoProduto * (1 - descontoPct / 100);
      const i = jurosParcelaMensal / 100;
      const parcelaValor =
        i > 0
          ? (precoProduto * (i * Math.pow(1 + i, parcelas))) / (Math.pow(1 + i, parcelas) - 1)
          : precoProduto / Math.max(1, parcelas);
      const totalParcelado = parcelaValor * parcelas;
      return {
        headline: `${parcelas}x de ${formatBRL(parcelaValor)}`,
        subtitle: `Total parcelado: ${formatBRL(totalParcelado)} · À vista c/ desconto: ${formatBRL(aVista)}`,
        chartType: 'bar' as const,
        labels: ['À vista c/ desconto', 'Total parcelado'],
        values: [aVista, totalParcelado],
        primaryLabel: 'Custo total',
        explanation: `Diferença nominal entre parcelar e pagar à vista é de ${formatBRL(totalParcelado - aVista)}. Avalie o impacto da parcela de ${formatBRL(parcelaValor)} no seu orçamento dos próximos ${parcelas} meses.`,
        assumptions: [
          `Preço cheio: ${formatBRL(precoProduto)} · Desconto à vista: ${descontoPct}%`,
          `Parcelamento em ${parcelas}x com juros compostos mensais de ${jurosParcelaMensal}%`,
        ],
      };
    }

    if (simId === 'descontos') {
      const economia = precoProduto * (descontoPct / 100);
      const finalPrice = precoProduto - economia;
      return {
        headline: formatBRL(finalPrice),
        subtitle: `Economia imediata de ${formatBRL(economia)} (${descontoPct}% de desconto)`,
        chartType: 'bar' as const,
        labels: ['Valor original', 'Economia', 'Valor final'],
        values: [precoProduto, economia, finalPrice],
        primaryLabel: 'Comparativo em R$',
        explanation: `Um desconto de ${descontoPct}% sobre ${formatBRL(precoProduto)} reduz o preço final para ${formatBRL(finalPrice)}.`,
        assumptions: [`Preço original: ${formatBRL(precoProduto)}`, `Desconto aplicado: ${descontoPct}%`],
      };
    }

    if (simId === 'juros_compostos' || simId === 'crescimento_patrimonial') {
      const taxaEfetivaAnual =
        simId === 'crescimento_patrimonial' ? Math.max(0, taxaAnual - inflacaoAnual) : taxaAnual;
      const rMes = Math.pow(1 + taxaEfetivaAnual / 100, 1 / 12) - 1;
      let saldo = valorInicial;
      let investido = valorInicial;
      for (let m = 1; m <= meses; m++) {
        saldo = saldo * (1 + rMes) + valorAporte;
        investido += valorAporte;
        if (m % Math.max(1, Math.floor(meses / 12)) === 0 || m === meses) {
          labels.push(`M${m}`);
          values.push(Math.round(saldo));
          secondaryValues.push(Math.round(investido));
        }
      }
      return {
        headline: formatBRL(saldo),
        subtitle: `Estimativa após ${meses} meses (Total aportado: ${formatBRL(investido)})`,
        chartType: 'line' as const,
        labels,
        values,
        secondaryValues,
        primaryLabel:
          simId === 'crescimento_patrimonial' ? 'Patrimônio real estimado' : 'Montante estimado',
        secondaryLabel: 'Total desembolsado',
        explanation: `Com aporte inicial de ${formatBRL(valorInicial)}, aportes mensais de ${formatBRL(valorAporte)} e premissa hipotética de ${formatNumberBR(taxaEfetivaAnual, 2)}% ao ano, o valor estimado ao final de ${meses} meses é ${formatBRL(saldo)}. Este cálculo é apenas uma simulação matemática e não garante retorno financeiro.`,
        assumptions: [
          `Premissa de taxa hipotética: ${formatNumberBR(taxaEfetivaAnual, 2)}% a.a.${simId === 'crescimento_patrimonial' ? ` (descontada inflação de ${inflacaoAnual}% a.a.)` : ''}`,
          'Não considera tributos, taxas administrativas ou oscilações de mercado.',
          'Estimativa ilustrativa sem promessa de rentabilidade.',
        ],
      };
    }

    if (simId === 'inflacao' || simId === 'poder_compra') {
      const anos = Math.max(1, Math.round(meses / 12));
      const inf = inflacaoAnual / 100;
      for (let y = 0; y <= anos; y++) {
        labels.push(`Ano ${y}`);
        if (simId === 'inflacao') {
          values.push(Math.round(valorInicial * Math.pow(1 + inf, y)));
        } else {
          values.push(Math.round(valorInicial / Math.pow(1 + inf, y)));
        }
      }
      const finalVal = values[values.length - 1] ?? valorInicial;
      return {
        headline: formatBRL(finalVal),
        subtitle:
          simId === 'inflacao'
            ? `Valor equivalente necessário em ${anos} anos para manter ${formatBRL(valorInicial)} de hoje`
            : `Poder de compra real de ${formatBRL(valorInicial)} após ${anos} anos`,
        chartType: 'line' as const,
        labels,
        values,
        primaryLabel: simId === 'inflacao' ? 'Custo corrigido' : 'Poder de compra equivalente',
        explanation:
          simId === 'inflacao'
            ? `Sob uma inflação hipotética de ${inflacaoAnual}% ao ano, algo que hoje custa ${formatBRL(valorInicial)} passaria a custar cerca de ${formatBRL(finalVal)} em ${anos} anos.`
            : `Mantendo ${formatBRL(valorInicial)} parado sem correção com inflação de ${inflacaoAnual}% ao ano, o poder de compra cai para o equivalente a ${formatBRL(finalVal)} em valores de hoje.`,
        assumptions: [
          `Valor base: ${formatBRL(valorInicial)} · Horizonte: ${anos} anos`,
          `Inflação hipotética constante: ${inflacaoAnual}% ao ano`,
        ],
      };
    }

    if (simId === 'reserva_emergencia') {
      const target = gastoEssencialMes * mesesCobertura;
      const falta = Math.max(0, target - state.reservedAmount);
      const mesesParaCompletar = valorAporte > 0 ? Math.ceil(falta / valorAporte) : 0;
      for (let m = 1; m <= Math.min(24, Math.max(3, mesesParaCompletar || 6)); m++) {
        labels.push(`M${m}`);
        values.push(Math.min(target, state.reservedAmount + valorAporte * m));
      }
      return {
        headline: formatBRL(target),
        subtitle: `Reserva recomendada para ${mesesCobertura} meses · Falta ${formatBRL(falta)} (${mesesParaCompletar} meses estimados)`,
        chartType: 'line' as const,
        labels,
        values,
        primaryLabel: 'Evolução da reserva',
        explanation: `Considerando despesas essenciais de ${formatBRL(gastoEssencialMes)}/mês, sua meta de reserva é ${formatBRL(target)}. Como você já possui ${formatBRL(state.reservedAmount)} reservados no VATIRA, faltam ${formatBRL(falta)}.`,
        assumptions: [
          `Gasto essencial mensal: ${formatBRL(gastoEssencialMes)} × ${mesesCobertura} meses`,
          `Reserva já registrada no VATIRA: ${formatBRL(state.reservedAmount)}`,
          `Aporte mensal simulado: ${formatBRL(valorAporte)}`,
        ],
      };
    }

    // comparador_cenarios
    const calcFinal = (aporte: number, taxa: number) => {
      const rMes = Math.pow(1 + taxa / 100, 1 / 12) - 1;
      let s = valorInicial;
      for (let m = 0; m < meses; m++) s = s * (1 + rMes) + aporte;
      return s;
    };
    const resA = calcFinal(cenarioA_aporte, cenarioA_taxa);
    const resB = calcFinal(cenarioB_aporte, cenarioB_taxa);
    return {
      headline: `Diferença: ${formatBRL(Math.abs(resB - resA))}`,
      subtitle: `Cenário A: ${formatBRL(resA)} vs. Cenário B: ${formatBRL(resB)} em ${meses} meses`,
      chartType: 'bar' as const,
      labels: ['Cenário A', 'Cenário B'],
      values: [Math.round(resA), Math.round(resB)],
      primaryLabel: 'Resultado estimado',
      explanation: `Comparando os dois cenários no mesmo horizonte de ${meses} meses, o Cenário B resulta em ${formatBRL(resB)} contra ${formatBRL(resA)} do Cenário A.`,
      assumptions: [
        `Cenário A: ${formatBRL(cenarioA_aporte)}/mês a ${cenarioA_taxa}% a.a.`,
        `Cenário B: ${formatBRL(cenarioB_aporte)}/mês a ${cenarioB_taxa}% a.a.`,
        `Base inicial: ${formatBRL(valorInicial)} · Resultados meramente estimativos.`,
      ],
    };
  }, [
    simId,
    valorAporte,
    meses,
    valorInicial,
    valorAlvo,
    taxaAnual,
    inflacaoAnual,
    precoProduto,
    descontoPct,
    parcelas,
    jurosParcelaMensal,
    rendaBase,
    pctEssenciais,
    pctLivres,
    pctReserva,
    horasExtraSemana,
    valorHora,
    gastoEssencialMes,
    mesesCobertura,
    cenarioA_aporte,
    cenarioA_taxa,
    cenarioB_aporte,
    cenarioB_taxa,
    state.goals,
    state.reservedAmount,
  ]);

  const currentSimMeta = SIM_CATALOG.find((s) => s.id === simId)!;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111A15] dark:text-[#E8F0EB]">Simuladores</h1>
          <p className="text-sm text-[#60756A] dark:text-[#93A89C]">
            Central organizada com 15 simuladores matemáticos e premissas transparentes
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#E8EFEA] dark:bg-[#141D19] border border-[#D4DFD8] dark:border-[#25332C] overflow-x-auto">
          {(
            [
              ['economia', 'Economia & Metas'],
              ['compras', 'Renda & Compras'],
              ['juros', 'Juros & Inflação'],
              ['patrimonio', 'Reserva & Cenários'],
            ] as Array<[SimGroup, string]>
          ).map(([g, label]) => (
            <button
              key={g}
              type="button"
              onClick={() => selectGroup(g)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                group === g ? 'bg-[#078A5B] text-white' : 'text-[#60756A] dark:text-[#93A89C]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-seleção do simulador dentro do grupo */}
      <div className="flex flex-wrap gap-2">
        {SIM_CATALOG.filter((s) => s.group === group).map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSimId(s.id)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              simId === s.id
                ? 'border-[#078A5B] bg-[#078A5B]/12 text-[#078A5B] dark:text-[#36C98A]'
                : 'border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] text-[#4D6156] dark:text-[#93A89C]'
            }`}
          >
            {s.title}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Parâmetros */}
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-4 h-fit">
          <h2 className="text-base font-semibold">Parâmetros · {currentSimMeta.title}</h2>

          {(simId === 'economia_mensal' ||
            simId === 'economia_semanal' ||
            simId === 'economia_diaria' ||
            simId === 'prazo_metas' ||
            simId === 'juros_compostos' ||
            simId === 'crescimento_patrimonial' ||
            simId === 'reserva_emergencia' ||
            simId === 'multiplas_metas') && (
            <div>
              <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                {simId === 'economia_semanal'
                  ? 'Economia por semana (R$)'
                  : simId === 'economia_diaria'
                  ? 'Economia por dia (R$)'
                  : 'Aporte / Economia mensal (R$)'}
              </label>
              <input
                type="number"
                value={valorAporte}
                onChange={(e) => setValorAporte(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
              />
            </div>
          )}

          {(simId === 'economia_mensal' ||
            simId === 'economia_semanal' ||
            simId === 'economia_diaria' ||
            simId === 'prazo_metas' ||
            simId === 'juros_compostos' ||
            simId === 'inflacao' ||
            simId === 'poder_compra' ||
            simId === 'crescimento_patrimonial' ||
            simId === 'comparador_cenarios') && (
            <div>
              <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                Valor inicial / Base (R$)
              </label>
              <input
                type="number"
                value={valorInicial}
                onChange={(e) => setValorInicial(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
              />
            </div>
          )}

          {simId === 'prazo_metas' && (
            <div>
              <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                Valor desejado da meta (R$)
              </label>
              <input
                type="number"
                value={valorAlvo}
                onChange={(e) => setValorAlvo(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
              />
            </div>
          )}

          {(simId === 'economia_mensal' ||
            simId === 'economia_semanal' ||
            simId === 'economia_diaria' ||
            simId === 'juros_compostos' ||
            simId === 'inflacao' ||
            simId === 'poder_compra' ||
            simId === 'crescimento_patrimonial' ||
            simId === 'comparador_cenarios') && (
            <div>
              <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                Horizonte (meses)
              </label>
              <input
                type="number"
                min={1}
                max={360}
                value={meses}
                onChange={(e) => setMeses(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
              />
            </div>
          )}

          {(simId === 'juros_compostos' || simId === 'crescimento_patrimonial') && (
            <div>
              <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                Taxa hipotética anual (% a.a.)
              </label>
              <input
                type="number"
                step="0.1"
                value={taxaAnual}
                onChange={(e) => setTaxaAnual(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
              />
            </div>
          )}

          {(simId === 'inflacao' || simId === 'poder_compra' || simId === 'crescimento_patrimonial') && (
            <div>
              <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                Inflação estimada anual (% a.a.)
              </label>
              <input
                type="number"
                step="0.1"
                value={inflacaoAnual}
                onChange={(e) => setInflacaoAnual(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
              />
            </div>
          )}

          {simId === 'renda_extra' && (
            <>
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                  Horas extras por semana
                </label>
                <input
                  type="number"
                  value={horasExtraSemana}
                  onChange={(e) => setHorasExtraSemana(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                  Valor estimado por hora (R$)
                </label>
                <input
                  type="number"
                  value={valorHora}
                  onChange={(e) => setValorHora(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
              </div>
            </>
          )}

          {simId === 'orcamento' && (
            <>
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                  Renda mensal base (R$)
                </label>
                <input
                  type="number"
                  value={rendaBase}
                  onChange={(e) => setRendaBase(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-[#60756A] dark:text-[#93A89C] mb-1">Essenciais %</label>
                  <input
                    type="number"
                    value={pctEssenciais}
                    onChange={(e) => setPctEssenciais(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#60756A] dark:text-[#93A89C] mb-1">Livres %</label>
                  <input
                    type="number"
                    value={pctLivres}
                    onChange={(e) => setPctLivres(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#60756A] dark:text-[#93A89C] mb-1">Reserva %</label>
                  <input
                    type="number"
                    value={pctReserva}
                    onChange={(e) => setPctReserva(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num"
                  />
                </div>
              </div>
            </>
          )}

          {(simId === 'parceladas' || simId === 'descontos') && (
            <>
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                  Preço do produto (R$)
                </label>
                <input
                  type="number"
                  value={precoProduto}
                  onChange={(e) => setPrecoProduto(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                  Desconto à vista (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={descontoPct}
                  onChange={(e) => setDescontoPct(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
              </div>
              {simId === 'parceladas' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Parcelas</label>
                    <input
                      type="number"
                      min={1}
                      value={parcelas}
                      onChange={(e) => setParcelas(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">Juros %/mês</label>
                    <input
                      type="number"
                      step="0.1"
                      value={jurosParcelaMensal}
                      onChange={(e) => setJurosParcelaMensal(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {simId === 'reserva_emergencia' && (
            <>
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                  Gasto essencial mensal (R$)
                </label>
                <input
                  type="number"
                  value={gastoEssencialMes}
                  onChange={(e) => setGastoEssencialMes(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                  Meses de cobertura desejados
                </label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={mesesCobertura}
                  onChange={(e) => setMesesCobertura(Math.max(1, Number(e.target.value) || 6))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num"
                />
              </div>
            </>
          )}

          {simId === 'comparador_cenarios' && (
            <div className="space-y-3 pt-2 border-t border-[#E5ECE7] dark:border-[#223029]">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-[#60756A] dark:text-[#93A89C] mb-1">Aporte A (R$)</label>
                  <input
                    type="number"
                    value={cenarioA_aporte}
                    onChange={(e) => setCenarioA_aporte(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#60756A] dark:text-[#93A89C] mb-1">Taxa A (% a.a.)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={cenarioA_taxa}
                    onChange={(e) => setCenarioA_taxa(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-[#60756A] dark:text-[#93A89C] mb-1">Aporte B (R$)</label>
                  <input
                    type="number"
                    value={cenarioB_aporte}
                    onChange={(e) => setCenarioB_aporte(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#60756A] dark:text-[#93A89C] mb-1">Taxa B (% a.a.)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={cenarioB_taxa}
                    onChange={(e) => setCenarioB_taxa(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Resultado, gráfico e premissas */}
        <div className="lg:col-span-2 space-y-5">
          <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6">
            <div className="text-xs text-[#078A5B] dark:text-[#36C98A] font-medium">
              Resultado estimado · {currentSimMeta.title}
            </div>
            <div className="text-3xl font-bold font-mono-num mt-1 text-[#111A15] dark:text-[#E8F0EB]">
              {result.headline}
            </div>
            <p className="text-xs text-[#60756A] dark:text-[#93A89C] mt-1">{result.subtitle}</p>

            <div className="mt-5">
              {result.chartType === 'line' ? (
                <SimpleLineChart
                  labels={result.labels}
                  values={result.values}
                  secondaryValues={result.secondaryValues}
                  primaryLabel={result.primaryLabel}
                  secondaryLabel={result.secondaryLabel}
                  height={210}
                />
              ) : (
                <SimpleBarChart
                  labels={result.labels}
                  values={result.values}
                  primaryLabel={result.primaryLabel}
                  height={210}
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5">
              <h3 className="text-sm font-semibold mb-2">Explicação do cálculo</h3>
              <p className="text-sm leading-relaxed text-[#455A4F] dark:text-[#C5D4CB]">
                {result.explanation}
              </p>
            </div>
            <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5">
              <h3 className="text-sm font-semibold mb-2">Premissas utilizadas (Estimativa)</h3>
              <ul className="list-disc pl-4 space-y-1 text-xs text-[#60756A] dark:text-[#93A89C]">
                {result.assumptions.map((a, idx) => (
                  <li key={idx}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
