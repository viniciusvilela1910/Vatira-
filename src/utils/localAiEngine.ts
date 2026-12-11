import type { VatiraState } from '../types/vatira';
import { computeGoalMetrics, formatBRL, formatDateBR, todayISO } from './formatters';

export interface ComputedFinanceSnapshot {
  monthlyIncome: number;
  monthlyExpenses: number;
  totalRegisteredBalance: number;
  availableCash: number;
  reservedAmount: number;
  netPatrimony: number;
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function extractMoneyNumbers(raw: string): number[] {
  const matches = raw.match(/\d+(?:[.,]\d{1,2})?/g) ?? [];
  return matches
    .map((m) => Number(m.replace(/\./g, '').replace(',', '.')))
    .filter((n) => Number.isFinite(n) && n > 0);
}

export function generateLocalAiReply(
  userPrompt: string,
  state: VatiraState,
  computedFinance: ComputedFinanceSnapshot
): string {
  const q = normalizeText(userPrompt.trim());
  const allowData = state.settings.aiPersonality.allowDataContext;
  const tone = state.settings.aiPersonality.tone;
  const detail = state.settings.aiPersonality.detailLevel;
  const masked = state.settings.privacyBlurAmounts;
  const name = state.settings.displayName?.split(' ')[0] || 'Vinícius';
  const currentMonth = todayISO().slice(0, 7);

  const f = computedFinance;
  const savingsRate = f.monthlyIncome > 0 ? (f.availableCash / f.monthlyIncome) * 100 : 0;

  // Despesas e limites por categoria no mês atual
  const monthExpenses = state.expenses.filter((e) => e.date.startsWith(currentMonth));
  const categoryTotals = new Map<string, number>();
  for (const exp of monthExpenses) {
    categoryTotals.set(exp.category, (categoryTotals.get(exp.category) ?? 0) + exp.amount);
  }

  const budgetAnalysis = state.budgets.map((b) => {
    const spent = categoryTotals.get(b.category) ?? 0;
    const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0;
    return {
      category: b.category,
      limit: b.limit,
      spent,
      remaining: b.limit - spent,
      pct,
    };
  });

  const activeGoals = state.goals.filter((g) => g.status === 'ativa');
  const totalGoalMonthlyPlanned = activeGoals.reduce((s, g) => s + g.monthlyPlanned, 0);

  // 1. Intenção de registro rápido (vatira-action)
  if (
    /(gastei|paguei|comprei|despesa de|adicione uma despesa|registrar despesa|lancar despesa)/.test(q) &&
    extractMoneyNumbers(userPrompt).length > 0
  ) {
    const amount = extractMoneyNumbers(userPrompt)[0];
    const cleanTitle =
      userPrompt
        .replace(/r\$\s*\d+(?:[.,]\d{1,2})?/gi, '')
        .replace(/\d+(?:[.,]\d{1,2})?/g, '')
        .replace(/^(gastei|paguei|comprei|registre|adicionar|lancar)\s+/i, '')
        .trim()
        .slice(0, 48) || 'Despesa registrada';

    return `Posso registrar essa despesa de **${formatBRL(amount, masked)}** nos seus controles do VATIRA.

Antes de salvar, confira os dados abaixo e clique em **Confirmar e registrar**:

\`\`\`vatira-action
{"type":"add_expense","summary":"Registrar despesa '${cleanTitle}' de ${formatBRL(amount)}","payload":{"title":"${cleanTitle}","amount":${amount},"category":"Geral","kind":"variavel","date":"${todayISO()}"}}
\`\`\``;
  }

  if (
    /(recebi|ganhei|entrou|mesada de|renda de|adicionar renda|registrar renda)/.test(q) &&
    extractMoneyNumbers(userPrompt).length > 0
  ) {
    const amount = extractMoneyNumbers(userPrompt)[0];
    const cleanTitle =
      userPrompt
        .replace(/r\$\s*\d+(?:[.,]\d{1,2})?/gi, '')
        .replace(/\d+(?:[.,]\d{1,2})?/g, '')
        .replace(/^(recebi|ganhei|entrou|registre|adicionar)\s+/i, '')
        .trim()
        .slice(0, 48) || 'Entrada extra';

    return `Ótima notícia! Preparei o registro de entrada de **${formatBRL(amount, masked)}** no seu Financeiro.

Confirme abaixo se deseja salvar agora:

\`\`\`vatira-action
{"type":"add_income","summary":"Registrar entrada '${cleanTitle}' de ${formatBRL(amount)}","payload":{"title":"${cleanTitle}","amount":${amount},"kind":"extra","date":"${todayISO()}"}}
\`\`\``;
  }

  if (
    /(sugira uma nova meta|criar meta|nova meta|quero juntar|quero guardar para|objetivo de)/.test(q)
  ) {
    const nums = extractMoneyNumbers(userPrompt);
    const suggestedTarget = nums[0] && nums[0] >= 50 ? nums[0] : Math.max(500, Math.round((f.monthlyExpenses * 3) / 100) * 100 || 1200);
    const suggestedMonthly =
      nums[1] && nums[1] > 0
        ? nums[1]
        : Math.max(50, Math.round(Math.max(f.availableCash * 0.3, suggestedTarget / 12)));
    const monthsEst = Math.ceil(suggestedTarget / suggestedMonthly);
    const weeklyEst = suggestedMonthly / 4.33;

    return `### Sugestão de Meta de Economia

Com base no seu saldo disponível atual (**${formatBRL(f.availableCash, masked)}/mês**), você pode estruturar uma meta realista sem apertar seus gastos essenciais:

- **Valor da meta:** ${formatBRL(suggestedTarget, masked)}
- **Aporte mensal sugerido:** ${formatBRL(suggestedMonthly, masked)}/mês (**${formatBRL(weeklyEst, masked)}/semana**)
- **Prazo estimado:** cerca de **${monthsEst} ${monthsEst === 1 ? 'mês' : 'meses'}**

Se quiser adicionar essa meta agora no seu painel de **Metas**, basta confirmar abaixo:

\`\`\`vatira-action
{"type":"create_goal","summary":"Criar meta de ${formatBRL(suggestedTarget)} guardando ${formatBRL(suggestedMonthly)}/mês","payload":{"name":"Reserva / Objetivo Planejado","description":"Meta criada com base no orçamento disponível no VATIRA","targetAmount":${suggestedTarget},"currentAmount":0,"monthlyPlanned":${suggestedMonthly},"deadline":"${new Date(Date.now() + monthsEst * 30 * 86400000).toISOString().slice(0, 10)}","priority":"alta","category":"Reserva"}}
\`\`\``;
  }

  // 2. Comparação À vista vs. Parcelado
  if (/(a vista|parcelado|parcelar|cartao|prestacao)/.test(q)) {
    const nums = extractMoneyNumbers(userPrompt);
    const price = nums[0] && nums[0] >= 20 ? nums[0] : 1200;
    const discountPct = 10;
    const cashPrice = price * (1 - discountPct / 100);
    const monthlyInstallment = price / 12;

    return `### Comparação: À Vista vs. Parcelado

Para um item de referência de **${formatBRL(price, masked)}** (com exemplo de ${discountPct}% de desconto à vista):

| Critério | À Vista (${discountPct}% desc.) | Parcelado (12x sem juros) |
| :--- | :--- | :--- |
| **Valor total pago** | ${formatBRL(cashPrice, masked)} | ${formatBRL(price, masked)} |
| **Impacto no mês** | ${formatBRL(cashPrice, masked)} | ${formatBRL(monthlyInstallment, masked)}/mês |
| **Economia direta** | ${formatBRL(price - cashPrice, masked)} | R$ 0,00 |

\`\`\`vatira-chart
{"type":"bar","title":"Comparação de custo total (R$)","labels":["À vista (-10%)","Parcelado (12x)"],"values":[${Math.round(cashPrice)},${Math.round(price)}],"unit":"R$"}
\`\`\`

**Como decidir no seu momento atual:**
- Você tem **${formatBRL(f.reservedAmount, masked)}** reservado e **${formatBRL(f.availableCash, masked)}** livre neste mês.
- **Vale à vista** quando há desconto real e você **não compromete** sua reserva de segurança.
- **Só parcele** se a parcela (${formatBRL(monthlyInstallment, masked)}) couber com folga no seu disponível mensal sem somar com outras faturas futuras.`;
  }

  // 3. Renda extra segura para jovens (com ajuda dos pais)
  if (/(renda extra|ganhar dinheiro|dinheiro extra|jovem|adolescente|trabalhar|ideias|pais|responsaveis)/.test(q)) {
    const goalHint =
      allowData && activeGoals.length > 0
        ? `\n\n### Impacto nas suas metas do VATIRA\nSua meta principal **"${activeGoals[0].name}"** ainda precisa de **${formatBRL(Math.max(0, activeGoals[0].targetAmount - activeGoals[0].currentAmount), masked)}**. Se você gerar **R$ 150/mês** extras e guardar tudo, já cobre **${Math.min(100, Math.round((150 / Math.max(1, activeGoals[0].monthlyPlanned || 150)) * 100))}%** do esforço mensal planejado!`
        : '';

    return `### Ideias Seguras de Renda Extra para Jovens (com apoio dos pais)

Construir renda extra cedo ensina responsabilidade, valor do esforço e organização — sempre com **segurança e acompanhamento dos pais ou responsáveis**:

1. **Desapego organizado em casa:** separar livros, jogos, roupas em ótimo estado ou acessórios sem uso e anunciar em plataformas confiáveis **na conta e supervisão dos pais**.
2. **Apoio prático para família e vizinhos de confiança:** organizar pastas/arquivos, ensinar avós ou tios a usar o celular, passear com pets de vizinhos conhecidos ou ajudar na limpeza do quintal/garagem.
3. **Pequenos projetos digitais:** montar apresentações escolares/slides, editar vídeos curtos, criar artes simples ou organizar planilhas para conhecidos da família (sempre combinando prazos e recebimento com os pais).
4. **Produção simples em casa:** preparar doces, lanches ou itens artesanais junto com os pais para vender para familiares ou eventos da escola, anotando custos e lucro real aqui no VATIRA.

**Regra de ouro de segurança:** desconfie de qualquer site ou aplicativo que prometa "dinheiro fácil", peça pagamento antecipado ou envolva apostas. Todo ganho deve ser real, honesto e aprovado pelos seus responsáveis.${goalHint}`;
  }

  // 4. Como economizar mesada / dinheiro / gastos conscientes
  if (/(mesada|economizar|economizo|gastar menos|impulso|consumo|consciente|poupar|dica)/.test(q)) {
    const monthlySave15 = Math.max(0, f.monthlyExpenses * 0.15);
    const yearlySave15 = monthlySave15 * 12;
    const wishBlock =
      allowData && state.wishlist.length > 0
        ? `\n- **Na sua Lista de Desejos:** você tem **${state.wishlist.length} item(ns)** em avaliação (ex.: *${state.wishlist[0].name}* por ${formatBRL(state.wishlist[0].estimatedPrice, masked)}). Aplicar a espera de 7 dias evita compras por impulso.`
        : '';

    return `### Como Economizar Dinheiro e Praticar Gastos Conscientes

Aqui vai um plano direto para fazer sua mesada ou renda render mais sem deixar de aproveitar o que importa:

1. **Regra do "Pague-se Primeiro" (50 / 30 / 20 adaptada):** assim que receber sua mesada ou renda, separe **20% a 30%** na hora para suas metas antes de começar a gastar o restante.
2. **Regra das 72 horas:** antes de comprar algo não essencial, anote na sua **Lista de Desejos** do VATIRA e espere 3 dias. Na maioria das vezes, a vontade por impulso passa.
3. **Corte vazamentos invisíveis:** pequenas compras diárias (lanches, doces, microtransações em jogos e assinaturas pouco usadas) costumam somar muito no fim do mês.
4. **Calcule em "tempo de economia":** antes de pagar R$ 100 em algo, pergunte: *"Quantas semanas da minha mesada ou metas isso representa?"*${wishBlock}

${
  allowData && f.monthlyExpenses > 0
    ? `**Simulação nos seus números:** reduzir apenas **15%** das despesas atuais (**${formatBRL(f.monthlyExpenses, masked)}**) libera **${formatBRL(monthlySave15, masked)}/mês** — o equivalente a **${formatBRL(yearlySave15, masked)} em 1 ano**!`
    : ''
}`;
  }

  // 5. Plano de estudos (ex: TypeScript e IA)
  if (/(plano de estudos|estudar|typescript|programacao|4 semanas|estudos)/.test(q)) {
    return `### Plano de Estudos: TypeScript e Inteligência Aplicada (4 Semanas)

| Semana | Foco Principal | Prática Recomendada | Meta de Tempo |
| :--- | :--- | :--- | :--- |
| **Semana 1** | Tipos básicos, interfaces e funções em TypeScript | Tipar pequenos utilitários de cálculo financeiro | 30–45 min/dia |
| **Semana 2** | Generics, unions, Narrowing e manipulação de arrays | Criar filtros e relatórios tipados no VATIRA | 45 min/dia |
| **Semana 3** | React + TypeScript (props, hooks e estado seguro) | Construir um componente com formulário validado | 45–60 min/dia |
| **Semana 4** | Integração com APIs e lógica de assistentes | Estruturar prompts, respostas e gráficos dinâmicos | 60 min/dia |

Você pode acompanhar cada bloco na aba **Organização > Estudos** ou na **Academia** do VATIRA.`;
  }

  // 6. Educação financeira / Reserva de emergência / Juros compostos / Inflação
  if (/(educacao financeira|reserva de emergencia|juros compostos|inflacao|poder de compra|aprender)/.test(q)) {
    const emergency3 = f.monthlyExpenses * 3;
    const emergency6 = f.monthlyExpenses * 6;
    const missing6 = Math.max(0, emergency6 - f.reservedAmount);
    const monthsTo6 = f.availableCash > 0 ? Math.ceil(missing6 / Math.max(1, f.availableCash * 0.5)) : null;

    return `### Educação Financeira Aplicada aos Seus Dados

Quatro pilares essenciais para construir segurança financeira desde cedo (sem promessas irreais):

1. **Orçamento claro:** gastar menos do que entra. Hoje suas entradas do mês somam **${formatBRL(f.monthlyIncome, masked)}** e suas despesas **${formatBRL(f.monthlyExpenses, masked)}**, gerando um saldo disponível de **${formatBRL(f.availableCash, masked)}**.
2. **Reserva de emergência:** dinheiro guardado para imprevistos sem precisar de dívidas.
   - Meta básica (3 meses de gastos): **${formatBRL(emergency3, masked)}**
   - Meta sólida (6 meses de gastos): **${formatBRL(emergency6, masked)}**
   - Você já possui **${formatBRL(f.reservedAmount, masked)}** reservados${missing6 > 0 ? ` (faltam **${formatBRL(missing6, masked)}** para 6 meses${monthsTo6 ? `, cerca de ${monthsTo6} meses guardando metade do saldo disponível` : ''})` : ' — sua reserva de 6 meses já está coberta!'}.
3. **Poder de compra e inflação:** os preços sobem ao longo do tempo; por isso guardar dinheiro com objetivo claro preserva sua liberdade de escolha.
4. **Constância acima de tudo:** aportes pequenos e frequentes superam tentativas isoladas de guardar muito uma única vez.`;
  }

  // 7. Metas e cálculos de quanto guardar por mês/semana/dia
  if (/(meta|objetivo|quanto guardar|por mes|por semana|por dia|prazo|juntar|guardar)/.test(q)) {
    const nums = extractMoneyNumbers(userPrompt);
    // Se o usuário pediu cálculo para um valor específico no texto
    if (nums.length > 0 && !/(minhas metas|metas cadastradas|todas as metas)/.test(q)) {
      const target = nums[0];
      const months = nums[1] && nums[1] <= 120 ? Math.max(1, Math.round(nums[1])) : 6;
      const perMonth = target / months;
      const perWeek = target / (months * 4.33);
      const perDay = target / (months * 30);

      return `### Cálculo Exato para Guardar ${formatBRL(target, masked)} em ${months} ${months === 1 ? 'Mês' : 'Meses'}

| Frequência | Valor Necessário |
| :--- | :--- |
| **Por mês** | ${formatBRL(perMonth, masked)} |
| **Por semana** | ${formatBRL(perWeek, masked)} |
| **Por dia** | ${formatBRL(perDay, masked)} |

${
  allowData
    ? `**Comparação com seu orçamento atual:** seu saldo mensal disponível hoje é **${formatBRL(f.availableCash, masked)}**. ${
        f.availableCash >= perMonth
          ? `Esse valor cabe no seu mês atual e ainda sobram **${formatBRL(f.availableCash - perMonth, masked)}**!`
          : `Faltam **${formatBRL(perMonth - Math.max(0, f.availableCash), masked)}/mês** para esse ritmo — você pode estender o prazo para **${Math.ceil(target / Math.max(50, f.availableCash * 0.5))} meses** ou reforçar com renda extra.`
      }`
    : ''
}`;
    }

    if (!allowData) {
      return `O **Contexto VATIRA** está desativado no momento. Ative-o no menu de opções no topo para que eu leia suas metas cadastradas e calcule os valores exatos por mês, semana e dia.`;
    }

    if (activeGoals.length === 0) {
      return `Você ainda não tem metas ativas cadastradas no VATIRA. Seu saldo disponível neste mês é **${formatBRL(f.availableCash, masked)}** — que tal definir sua primeira meta na aba **Metas** ou me pedir: *"Sugira uma nova meta de R$ 1.200"*?`;
    }

    const goalRows = activeGoals
      .map((g) => {
        const m = computeGoalMetrics(g);
        return `| **${g.name}** | ${formatBRL(g.currentAmount, masked)} / ${formatBRL(g.targetAmount, masked)} (${m.progressPct.toFixed(0)}%) | ${formatBRL(m.remaining, masked)} | ${formatBRL(m.requiredPerMonth, masked)}/mês | ${formatBRL(m.requiredPerWeek, masked)}/sem | ${formatBRL(m.requiredPerDay, masked)}/dia |`;
      })
      .join('\n');

    return `### Suas Metas Ativas e Quanto Guardar (${name})

| Meta | Progresso | Falta | Por Mês (prazo) | Por Semana | Por Dia |
| :--- | :--- | :--- | :--- | :--- | :--- |
${goalRows}

- **Total planejado por mês nas metas:** ${formatBRL(totalGoalMonthlyPlanned, masked)}
- **Seu saldo disponível no mês:** ${formatBRL(f.availableCash, masked)}
- **Status:** ${
      f.availableCash >= totalGoalMonthlyPlanned
        ? `Você tem cobertura total para todas as metas e ainda sobra **${formatBRL(f.availableCash - totalGoalMonthlyPlanned, masked)}**!`
        : `Suas metas planejadas superam o saldo disponível atual em **${formatBRL(totalGoalMonthlyPlanned - Math.max(0, f.availableCash), masked)}**. Priorize a meta mais urgente ou ajuste os prazos.`
    }`;
  }

  // 8. Análise completa de Orçamento, Saldos, Entradas, Despesas e Limites
  if (
    /(orcamento|saldo|despesa|gasto|renda|limite|categoria|resumo|analise|prioridade|situacao|dinheiro|financeiro|mes)/.test(
      q
    ) ||
    !allowData
  ) {
    if (!allowData) {
      return `Estou operando em **modo local no navegador**, mas o **Contexto VATIRA** está desligado nas opções desta conversa. Você pode me perguntar sobre educação financeira, cálculos de economia, ideias de renda extra ou ativar o Contexto VATIRA para eu analisar seus números reais.`;
    }

    const overBudget = budgetAnalysis.filter((b) => b.spent > b.limit);
    const nearBudget = budgetAnalysis.filter((b) => b.spent <= b.limit && b.pct >= 80);

    const budgetRows = budgetAnalysis
      .map(
        (b) =>
          `| ${b.category} | ${formatBRL(b.spent, masked)} | ${formatBRL(b.limit, masked)} | ${b.pct.toFixed(0)}% |`
      )
      .join('\n');

    const chartLabels = budgetAnalysis.slice(0, 5).map((b) => `"${b.category}"`).join(',');
    const chartValues = budgetAnalysis.slice(0, 5).map((b) => Math.round(b.spent)).join(',');

    const intro =
      tone === 'direto'
        ? `Aqui está o diagnóstico exato das suas finanças atuais, ${name}:`
        : `Analisei todos os seus registros financeiros no VATIRA para este mês, ${name}:`;

    const detailsBlock =
      detail === 'conciso'
        ? ''
        : `\n### Orçamento por Categoria\n\n| Categoria | Gasto no mês | Limite | Uso |\n| :--- | :--- | :--- | :--- |\n${budgetRows || '| Sem limites definidos | - | - | - |'}\n`;

    return `### Resumo Financeiro Real — ${name}

${intro}

- **Renda mensal registrada:** ${formatBRL(f.monthlyIncome, masked)}
- **Despesas do mês:** ${formatBRL(f.monthlyExpenses, masked)}
- **Dinheiro disponível no mês:** **${formatBRL(f.availableCash, masked)}** (taxa de sobra: **${savingsRate.toFixed(1)}%**)
- **Valor reservado:** ${formatBRL(f.reservedAmount, masked)}
- **Saldo total registrado:** ${formatBRL(f.totalRegisteredBalance, masked)}
- **Patrimônio líquido estimado:** ${formatBRL(f.netPatrimony, masked)}
${detailsBlock}
${
  budgetAnalysis.length > 0
    ? `\`\`\`vatira-chart
{"type":"bar","title":"Gastos do mês por categoria (R$)","labels":[${chartLabels}],"values":[${chartValues}],"unit":"R$"}
\`\`\`\n`
    : ''
}**Prioridades práticas agora:**
1. ${
      overBudget.length > 0
        ? `Atenção imediata: você ultrapassou o limite em **${overBudget.map((b) => b.category).join(', ')}**. Segure gastos variáveis nessas categorias até virar o mês.`
        : nearBudget.length > 0
          ? `Fique atento a **${nearBudget.map((b) => b.category).join(', ')}** (já acima de 80% do limite).`
          : 'Todas as suas categorias estão dentro dos limites definidos neste mês.'
    }
2. ${
      activeGoals.length > 0
        ? `Você tem **${activeGoals.length} meta(s) ativa(s)** com aporte mensal planejado total de **${formatBRL(totalGoalMonthlyPlanned, masked)}**. ${f.availableCash >= totalGoalMonthlyPlanned ? 'Seu saldo atual cobre 100% desses aportes.' : 'Ajuste os aportes ou despesas para equilibrar.'}`
        : 'Defina pelo menos 1 meta de economia ativa para direcionar parte do seu saldo disponível.'
    }
3. Se quiser calcular exatamente quanto guardar por semana para um novo objetivo, me diga o valor e o prazo!`;
  }

  // 9. Resposta geral contextualizada (tarefas, hábitos, projetos + resumo financeiro)
  const pendingTasks = state.tasks.filter((t) => !t.completed);
  const doneHabitsToday = state.habits.filter((h) => h.history.includes(todayISO())).length;
  const activeProjects = state.projects.filter((p) => p.status === 'em_andamento');

  return `Olá, ${name}! Estou rodando **100% localmente no seu navegador** com acesso direto aos seus dados do VATIRA:

- **Finanças do mês:** entradas de **${formatBRL(f.monthlyIncome, masked)}**, despesas de **${formatBRL(f.monthlyExpenses, masked)}** e **${formatBRL(f.availableCash, masked)}** disponíveis.
- **Reserva & Metas:** **${formatBRL(f.reservedAmount, masked)}** reservados e **${activeGoals.length} meta(s) ativa(s)**.
- **Rotina hoje:** **${pendingTasks.length} tarefa(s) pendente(s)**, **${doneHabitsToday}/${state.habits.length} hábito(s)** feitos hoje e **${activeProjects.length} projeto(s) em andamento**.

**Como posso te ajudar agora?** Pergunte coisas como:
- *"Quanto devo guardar por semana e por mês para minhas metas?"*
- *"Analise meu orçamento e meus limites por categoria."*
- *"Como economizar minha mesada com gastos conscientes?"*
- *"Me dê ideias seguras de renda extra para jovens com apoio dos pais."*
- *"Gastei 35 no lanche"* (para eu preparar o registro rápido com sua confirmação!)`;
}

export function generateLocalSummary(
  scope: string,
  state: VatiraState,
  computedFinance: ComputedFinanceSnapshot
): string {
  const f = computedFinance;
  const masked = state.settings.privacyBlurAmounts;
  const activeGoals = state.goals.filter((g) => g.status === 'ativa');
  const pendingTasks = state.tasks.filter((t) => !t.completed);
  const todayStr = todayISO();
  const habitsDoneToday = state.habits.filter((h) => h.history.includes(todayStr)).length;
  const savingsRate = f.monthlyIncome > 0 ? (f.availableCash / f.monthlyIncome) * 100 : 0;

  const topGoal = activeGoals[0];
  const topGoalNote = topGoal
    ? (() => {
        const m = computeGoalMetrics(topGoal);
        return `Sua meta "${topGoal.name}" está em ${m.progressPct.toFixed(0)}% (faltam ${formatBRL(m.remaining, masked)}, prazo ${formatDateBR(topGoal.deadline)}).`;
      })()
    : 'Nenhuma meta ativa cadastrada no momento.';

  return `${scope}: você registrou ${formatBRL(f.monthlyIncome, masked)} de renda mensal, ${formatBRL(f.monthlyExpenses, masked)} de despesas e possui ${formatBRL(f.availableCash, masked)} disponíveis (${savingsRate.toFixed(1)}% de sobra) além de ${formatBRL(f.reservedAmount, masked)} reservados.\n\n${topGoalNote}\n\nNa organização pessoal, há ${pendingTasks.length} tarefa(s) pendente(s) e ${habitsDoneToday}/${state.habits.length} hábito(s) concluído(s) hoje.`;
}
