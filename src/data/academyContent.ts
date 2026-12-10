export interface AcademyQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AcademyLesson {
  id: string;
  category: AcademyCategory;
  track: string;
  title: string;
  durationMin: number;
  summary: string;
  content: string[];
  keyTakeaway: string;
  quiz: AcademyQuizQuestion;
  exercise: {
    id: string;
    prompt: string;
    checklist: string[];
  };
}

export interface GlossaryTerm {
  term: string;
  category: AcademyCategory;
  definition: string;
}

export type AcademyCategory =
  | 'Educação financeira'
  | 'Organização'
  | 'Programação'
  | 'Inteligência artificial'
  | 'Lógica'
  | 'Tecnologia'
  | 'Empreendedorismo'
  | 'Conhecimentos sobre investimentos';

export const ACADEMY_CATEGORIES: AcademyCategory[] = [
  'Educação financeira',
  'Organização',
  'Programação',
  'Inteligência artificial',
  'Lógica',
  'Tecnologia',
  'Empreendedorismo',
  'Conhecimentos sobre investimentos',
];

export const ACADEMY_LESSONS: AcademyLesson[] = [
  {
    id: 'acad_fin_01',
    category: 'Educação financeira',
    track: 'Trilha Base Financeira',
    title: 'Fluxo de Caixa Pessoal e Orçamento por Limites',
    durationMin: 8,
    summary: 'Como separar renda recorrente, despesas fixas e margem de reserva sem depender de planilhas confusas.',
    content: [
      'O ponto de partida da organização financeira pessoal é enxergar com clareza o fluxo mensal: quanto entra de forma previsível, quanto já está comprometido com custos fixos e qual parcela fica disponível para decisões variáveis e reservas.',
      'Ao definir limites por categoria antes do mês começar, você transforma o orçamento em um painel preventivo em vez de um registro tardio. Limites funcionam melhor quando refletem sua realidade e deixam uma margem para imprevistos.',
      'Separar o valor reservado logo no início do ciclo ajuda a evitar que metas de médio e longo prazo disputem espaço com gastos impulsivos do dia a dia.',
    ],
    keyTakeaway: 'Orçamento eficiente define limites claros antes do gasto acontecer e separa reservas antecipadamente.',
    quiz: {
      id: 'quiz_fin_01',
      question: 'Qual prática torna o orçamento mensal mais preventivo e eficiente?',
      options: [
        'Somar os gastos apenas no último dia do mês',
        'Definir limites por categoria e separar o valor reservado antecipadamente',
        'Misturar renda extra imprevisível nas despesas fixas obrigatórias',
      ],
      correctIndex: 1,
      explanation: 'Limites prévios e separação antecipada de reservas evitam que compromissos fixos e objetivos futuros sejam consumidos por gastos variáveis.',
    },
    exercise: {
      id: 'ex_fin_01',
      prompt: 'Revise suas categorias no módulo Financeiro > Orçamento.',
      checklist: [
        'Verifique se todas as despesas fixas do mês estão registradas.',
        'Defina um teto realista para pelo menos 3 categorias variáveis.',
        'Registre o valor reservado atual para suas metas.',
      ],
    },
  },
  {
    id: 'acad_fin_02',
    category: 'Educação financeira',
    track: 'Trilha Base Financeira',
    title: 'Reserva de Segurança e Decisão de Compra',
    durationMin: 7,
    summary: 'Critérios objetivos para montar um colchão de tranquilidade e avaliar compras à vista vs. parceladas.',
    content: [
      'A reserva de segurança cobre meses de despesas essenciais para proteger sua rotina contra imprevistos de renda ou saúde. O tamanho ideal varia conforme a estabilidade da sua fonte de renda.',
      'Antes de aprovar uma compra de maior valor, a regra da espera de 72 horas somada ao cálculo do impacto mensal no orçamento reduz decisões por impulso.',
      'Em compras parceladas, observe não só se a parcela cabe hoje, mas quantos meses futuros ela compromete simultaneamente.',
    ],
    keyTakeaway: 'Parcelas pequenas acumuladas reduzem sua flexibilidade futura; avalie sempre o comprometimento total do mês.',
    quiz: {
      id: 'quiz_fin_02',
      question: 'Ao avaliar uma compra parcelada sem juros, qual fator merece atenção principal?',
      options: [
        'Apenas o valor isolado da primeira parcela',
        'O impacto acumulado das parcelas somado às despesas fixas dos próximos meses',
        'Ignorar o preço total se houver desconto futuro incerto',
      ],
      correctIndex: 1,
      explanation: 'Parcelas simultâneas consomem a margem disponível de meses futuros e podem pressionar o orçamento quando surgem imprevistos.',
    },
    exercise: {
      id: 'ex_fin_02',
      prompt: 'Simule uma compra real na central de Simuladores.',
      checklist: [
        'Abra o Simulador de compras parceladas.',
        'Compare o custo total com a opção à vista com desconto.',
        'Registre um item desejado na Lista de Desejos com pontuação de necessidade.',
      ],
    },
  },
  {
    id: 'acad_org_01',
    category: 'Organização',
    track: 'Trilha Produtividade Sustentável',
    title: 'Captura, Priorização e Blocos de Foco',
    durationMin: 6,
    summary: 'Como manter agenda, tarefas e notas alinhadas sem transformar a organização em burocracia.',
    content: [
      'Sistemas complexos falham porque exigem manutenção excessiva. A regra básica é ter um único lugar para compromissos com hora marcada (Agenda), um único lugar para ações executáveis (Tarefas) e um repositório limpo para referências (Notas).',
      'Limitar suas prioridades de alta relevância a 1 a 3 entregas por dia evita a sensação constante de sobrecarga.',
      'Revisões semanais curtas mantêm prazos atualizados e eliminam tarefas que perderam sentido.',
    ],
    keyTakeaway: 'Menos prioridades diárias claras produzem mais consistência do que listas infinitas.',
    quiz: {
      id: 'quiz_org_01',
      question: 'Qual é o papel principal da separação entre Agenda e Tarefas?',
      options: [
        'Agenda guarda compromissos com data/hora fixa; Tarefas organizam ações executáveis por prioridade',
        'Duplicar todas as notas dentro do calendário',
        'Aumentar o número de lembretes por hora',
      ],
      correctIndex: 0,
      explanation: 'Separar compromissos de horário fixo das tarefas flexíveis evita poluição visual e facilita decidir o que fazer em cada bloco livre.',
    },
    exercise: {
      id: 'ex_org_01',
      prompt: 'Estruture sua semana no módulo Organização.',
      checklist: [
        'Defina no máximo 3 tarefas de prioridade alta para os próximos dias.',
        'Organize uma nota de referência em uma pasta específica.',
        'Marque um hábito diário concluído hoje.',
      ],
    },
  },
  {
    id: 'acad_prog_01',
    category: 'Programação',
    track: 'Trilha Engenharia de Software',
    title: 'Arquitetura Modular e Tipagem Segura com TypeScript',
    durationMin: 10,
    summary: 'Princípios para manter código limpo, previsível e fácil de evoluir em aplicações reais.',
    content: [
      'Em aplicações modernas, separar tipos de domínio, lógica de cálculo puro e componentes de interface reduz drasticamente erros silenciosos e facilita testes.',
      'TypeScript permite modelar estados válidos explicitamente com uniões discriminadas e interfaces claras, evitando verificações improvisadas espalhadas pela interface.',
      'Funções puras — que recebem entradas e devolvem saídas sem efeitos colaterais — tornam cálculos financeiros e simuladores fáceis de auditar.',
    ],
    keyTakeaway: 'Modelar bem os dados e isolar cálculos em funções puras torna o software confiável e escalável.',
    quiz: {
      id: 'quiz_prog_01',
      question: 'Por que isolar cálculos financeiros em funções puras é uma boa prática?',
      options: [
        'Para depender de variáveis globais mutáveis',
        'Porque facilita validação, reutilização e previsibilidade dos resultados',
        'Para misturar regras de negócio diretamente no HTML',
      ],
      correctIndex: 1,
      explanation: 'Funções puras são determinísticas: para a mesma entrada, retornam sempre o mesmo resultado, facilitando depuração e manutenção.',
    },
    exercise: {
      id: 'ex_prog_01',
      prompt: 'Crie uma tarefa técnica ou ideia de projeto no módulo Projetos.',
      checklist: [
        'Defina um objetivo claro para um projeto pessoal de software.',
        'Divida-o em pelo menos 3 etapas práticas.',
        'Liste 2 habilidades técnicas envolvidas.',
      ],
    },
  },
  {
    id: 'acad_ia_01',
    category: 'Inteligência artificial',
    track: 'Trilha IA Aplicada',
    title: 'Engenharia de Contexto e Uso Crítico de LLMs',
    durationMin: 9,
    summary: 'Como formular pedidos claros, fornecer contexto útil e validar respostas geradas por modelos de linguagem.',
    content: [
      'Modelos de linguagem funcionam melhor quando recebem objetivo claro, restrições explícitas, formato esperado e o contexto relevante do problema.',
      'Mesmo modelos avançados podem cometer erros de cálculo ou extrapolar quando faltam dados. Por isso, validar premissas e pedir fontes ou passos intermediários é essencial.',
      'Na VATIRA IA, você pode anexar imagens ou arquivos e autorizar o contexto dos seus registros para receber análises adaptadas à sua realidade.',
    ],
    keyTakeaway: 'Boas respostas de IA nascem de contexto estruturado, objetivos claros e verificação humana das premissas.',
    quiz: {
      id: 'quiz_ia_01',
      question: 'Qual atitude garante uso mais seguro e preciso de um assistente de IA?',
      options: [
        'Aceitar qualquer número estimado sem verificar as premissas',
        'Fornecer contexto claro e revisar premissas, cálculos e confirmações antes de alterar dados',
        'Evitar dar detalhes sobre o objetivo da pergunta',
      ],
      correctIndex: 1,
      explanation: 'Contexto bem definido melhora a precisão, e a revisão humana garante segurança ao aplicar mudanças em dados reais.',
    },
    exercise: {
      id: 'ex_ia_01',
      prompt: 'Teste a VATIRA IA com uma pergunta estruturada.',
      checklist: [
        'Inicie uma nova conversa na VATIRA IA.',
        'Peça uma tabela comparativa ou explicação sobre um tema de estudo.',
        'Ajuste a personalidade da IA conforme sua preferência.',
      ],
    },
  },
  {
    id: 'acad_log_01',
    category: 'Lógica',
    track: 'Trilha Raciocínio Estruturado',
    title: 'Decomposição de Problemas e Pensamento Condicional',
    durationMin: 7,
    summary: 'Técnicas lógicas para quebrar decisões complexas em etapas verificáveis.',
    content: [
      'Todo problema complexo pode ser decomposto em subproblemas independentes: entradas conhecidas, restrições, regras de transição e resultado desejado.',
      'A lógica proposicional ajuda a evitar falácias cotidianas, como confundir correlação com causalidade ao analisar gastos ou hábitos.',
      'Usar tabelas de decisão torna escolhas financeiras e profissionais muito mais transparentes.',
    ],
    keyTakeaway: 'Dividir um problema grande em condições pequenas elimina ambiguidades na tomada de decisão.',
    quiz: {
      id: 'quiz_log_01',
      question: 'O que significa decompor um problema logicamente?',
      options: [
        'Dividi-lo em partes menores, ordenadas e verificáveis',
        'Ignorar restrições para responder mais rápido',
        'Substituir dados por suposições aleatórias',
      ],
      correctIndex: 0,
      explanation: 'A decomposição transforma um desafio amplo em blocos menores e fáceis de validar passo a passo.',
    },
    exercise: {
      id: 'ex_log_01',
      prompt: 'Divida uma meta grande em etapas menores no módulo Metas.',
      checklist: [
        'Escolha uma meta ativa ou crie uma nova.',
        'Adicione ao menos 2 etapas intermediárias com valores parciais.',
      ],
    },
  },
  {
    id: 'acad_tec_01',
    category: 'Tecnologia',
    track: 'Trilha Fundamentos Digitais',
    title: 'APIs, Segurança de Chaves e Arquitetura Cliente-Servidor',
    durationMin: 8,
    summary: 'Por que serviços sensíveis rodam no servidor e como dados trafegam de forma segura.',
    content: [
      'Em aplicações web modernas, a interface no navegador cuida da experiência visual e interação rápida, enquanto o servidor protege credenciais, valida entradas e conversa com APIs externas.',
      'Nunca expor segredos ou chaves privadas no código do navegador é uma regra fundamental de segurança digital.',
      'Backups periódicos em formato aberto (JSON ou CSV) garantem autonomia e portabilidade sobre seus próprios dados.',
    ],
    keyTakeaway: 'Segredos ficam protegidos no servidor e dados pessoais devem sempre permitir backup e exportação.',
    quiz: {
      id: 'quiz_tec_01',
      question: 'Onde chaves privadas de APIs externas devem ser mantidas em uma aplicação web?',
      options: [
        'Expostas diretamente no código JavaScript do navegador',
        'Em variáveis de ambiente seguras no servidor',
        'Em comentários públicos no HTML',
      ],
      correctIndex: 1,
      explanation: 'Variáveis no servidor nunca são enviadas ao navegador do usuário, mantendo credenciais protegidas.',
    },
    exercise: {
      id: 'ex_tec_01',
      prompt: 'Confira as ferramentas de dados em Configurações.',
      checklist: [
        'Acesse Configurações > Dados e Backup.',
        'Teste a exportação de backup JSON para conhecer o formato dos seus dados.',
      ],
    },
  },
  {
    id: 'acad_emp_01',
    category: 'Empreendedorismo',
    track: 'Trilha Construção de Projetos',
    title: 'Validação de Ideias, Custos e Margem de Contribuição',
    durationMin: 9,
    summary: 'Como tirar projetos pessoais do papel estimando custos reais, tempo e receita potencial.',
    content: [
      'Antes de investir muito tempo ou dinheiro em um projeto, valide se ele resolve um problema concreto para alguém específico.',
      'Diferencie custo fixo, custo variável e o valor do seu tempo. Simular cenários conservadores, realistas e otimistas evita surpresas.',
      'Documentar entregas concluídas em um portfólio pessoal fortalece sua trajetória profissional e abre novas oportunidades.',
    ],
    keyTakeaway: 'Projetos sustentáveis começam pequenos, medem custos com realismo e geram aprendizado rápido.',
    quiz: {
      id: 'quiz_emp_01',
      question: 'Qual é o objetivo de simular receitas e custos antes de escalar um projeto?',
      options: [
        'Garantir lucro automático sem execução',
        'Compreender premissas, riscos e ponto de equilíbrio antes de comprometer recursos',
        'Evitar registrar tarefas e prazos',
      ],
      correctIndex: 1,
      explanation: 'Simular cenários revela o esforço necessário para o projeto se sustentar e reduz riscos de execução.',
    },
    exercise: {
      id: 'ex_emp_01',
      prompt: 'Modele uma ideia no módulo Projetos.',
      checklist: [
        'Registre o custo estimado e a receita simulada de um projeto.',
        'Marque o projeto para compor seu portfólio pessoal quando estiver estruturado.',
      ],
    },
  },
  {
    id: 'acad_inv_01',
    category: 'Conhecimentos sobre investimentos',
    track: 'Trilha Conceitos de Investimentos',
    title: 'Juros Compostos, Inflação e Poder de Compra',
    durationMin: 9,
    summary: 'Conceitos fundamentais sobre taxa nominal, taxa real, liquidez e riscos, sem promessas irreais.',
    content: [
      'Juros compostos representam o efeito cumulativo de rendimentos ou custos aplicados sobre o saldo acumulado ao longo do tempo. Pequenas diferenças de prazo e constância geram impactos relevantes.',
      'A inflação corrói o poder de compra do dinheiro ao longo dos anos: um valor nominal parado perde capacidade de compra se os preços sobem.',
      'Todo investimento envolve equilíbrio entre três pilares: liquidez (rapidez para resgatar), segurança (risco de oscilação ou perda) e potencial de retorno. Desconfie sempre de promessas de ganho garantido ou rápido demais.',
    ],
    keyTakeaway: 'Avaliar poder de compra real exige comparar taxas nominais contra a inflação e respeitar seu horizonte de prazo.',
    quiz: {
      id: 'quiz_inv_01',
      question: 'O que mede o ganho real (aproximado) em relação à inflação?',
      options: [
        'Apenas o valor bruto nominal ignorando a alta dos preços',
        'A variação descontada da inflação no período, refletindo o poder de compra',
        'O número de transações feitas no mês',
      ],
      correctIndex: 1,
      explanation: 'Somente descontando a inflação é possível saber se o poder de compra aumentou ou diminuiu no período.',
    },
    exercise: {
      id: 'ex_inv_01',
      prompt: 'Compare inflação e juros compostos na central de Simuladores.',
      checklist: [
        'Execute uma simulação de Juros Compostos definindo premissas conservadoras.',
        'Teste o Simulador de Poder de Compra para visualizar o efeito de 5 a 10 anos de inflação.',
      ],
    },
  },
];

export const ACADEMY_GLOSSARY: GlossaryTerm[] = [
  { term: 'Fluxo de Caixa', category: 'Educação financeira', definition: 'Registro cronológico de todas as entradas e saídas de recursos em determinado período.' },
  { term: 'Reserva de Emergência', category: 'Educação financeira', definition: 'Valor separado com alta disponibilidade para cobrir imprevistos sem comprometer o orçamento.' },
  { term: 'Patrimônio Líquido Estimado', category: 'Educação financeira', definition: 'Soma de bens e valores a receber menos dívidas ou empréstimos registrados.' },
  { term: 'Timeboxing', category: 'Organização', definition: 'Técnica de reservar blocos fixos de tempo na agenda para executar tarefas específicas.' },
  { term: 'Função Pura', category: 'Programação', definition: 'Função que produz sempre o mesmo resultado para as mesmas entradas sem alterar estado externo.' },
  { term: 'API REST / SSE', category: 'Tecnologia', definition: 'Interfaces de comunicação entre cliente e servidor; SSE permite envio contínuo de texto em tempo real.' },
  { term: 'Janela de Contexto', category: 'Inteligência artificial', definition: 'Quantidade máxima de informações e histórico que um modelo de linguagem processa em uma requisição.' },
  { term: 'Tabela Verdade', category: 'Lógica', definition: 'Representação sistemática de todas as combinações possíveis de condições lógicas e seus resultados.' },
  { term: 'Ponto de Equilíbrio', category: 'Empreendedorismo', definition: 'Momento em que as receitas simuladas igualam os custos totais de um projeto.' },
  { term: 'Taxa Real vs. Nominal', category: 'Conhecimentos sobre investimentos', definition: 'A taxa nominal é o percentual aparente; a taxa real desconta o efeito da inflação sobre o poder de compra.' },
  { term: 'Liquidez', category: 'Conhecimentos sobre investimentos', definition: 'Facilidade e velocidade com que um ativo pode ser convertido em dinheiro disponível sem perda relevante.' },
];
