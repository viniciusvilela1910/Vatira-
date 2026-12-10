import React, { useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useVatira } from '../context/VatiraContext';
import type { LongTermMilestone, ProjectItem } from '../types/vatira';
import { formatBRL, formatDateBR, todayISO, uid } from '../utils/formatters';

export const ProjetosPage: React.FC = () => {
  const { state, updateState } = useVatira();
  const masked = state.settings.privacyBlurAmounts;

  const [tab, setTab] = useState<'projetos' | 'portfolio' | 'carreira'>('projetos');
  const [name, setName] = useState('');
  const [idea, setIdea] = useState('');
  const [objective, setObjective] = useState('');
  const [deadline, setDeadline] = useState(todayISO());
  const [estimatedCost, setEstimatedCost] = useState('0');
  const [simulatedRevenue, setSimulatedRevenue] = useState('0');
  const [skillsText, setSkillsText] = useState('');
  const [stagesText, setStagesText] = useState('Planejamento, Execução, Entrega');
  const [taskInputs, setTaskInputs] = useState<Record<string, string>>({});

  // Planejamento de longo prazo
  const [ltpHorizon, setLtpHorizon] = useState<LongTermMilestone['horizon']>('1 ano');
  const [ltpTitle, setLtpTitle] = useState('');
  const [ltpCategory, setLtpCategory] = useState('Carreira');

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const item: ProjectItem = {
      id: uid('prj'),
      name: name.trim(),
      idea: idea.trim() || 'Ideia registrada no VATIRA.',
      objective: objective.trim() || 'Entregar valor mensurável.',
      deadline,
      status: 'ideacao',
      estimatedCost: Math.max(0, Number(estimatedCost) || 0),
      simulatedRevenue: Math.max(0, Number(simulatedRevenue) || 0),
      stages: stagesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      tasks: [],
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      inPortfolio: false,
      createdAt: todayISO(),
    };
    updateState(
      (prev) => ({ ...prev, projects: [item, ...prev.projects] }),
      'Projetos',
      `Projeto criado: ${item.name}`
    );
    setName('');
    setIdea('');
    setObjective('');
    setSkillsText('');
  };

  const addTaskToProject = (projectId: string) => {
    const title = (taskInputs[projectId] ?? '').trim();
    if (!title) return;
    updateState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id !== projectId
          ? p
          : {
              ...p,
              tasks: [
                ...p.tasks,
                {
                  id: uid('pt'),
                  title,
                  stage: p.stages[0] || 'Execução',
                  deadline: p.deadline,
                  completed: false,
                },
              ],
            }
      ),
    }));
    setTaskInputs((prev) => ({ ...prev, [projectId]: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111A15] dark:text-[#E8F0EB]">Projetos</h1>
          <p className="text-sm text-[#60756A] dark:text-[#93A89C]">
            Gerencie ideias, etapas, custos, simulação de receitas, portfólio e carreira
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#E8EFEA] dark:bg-[#141D19] border border-[#D4DFD8] dark:border-[#25332C]">
          {(
            [
              ['projetos', 'Meus Projetos'],
              ['portfolio', 'Portfólio & Habilidades'],
              ['carreira', 'Carreira & Longo Prazo'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                tab === id ? 'bg-[#078A5B] text-white' : 'text-[#60756A] dark:text-[#93A89C]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {tab === 'projetos' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateProject}
            className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-semibold">Novo projeto pessoal</h2>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome do projeto"
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
            />
            <textarea
              rows={2}
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Descrição da ideia"
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
            />
            <input
              type="text"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Objetivo mensurável"
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-[#60756A] dark:text-[#93A89C] mb-1">Prazo</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#60756A] dark:text-[#93A89C] mb-1">Custo est. (R$)</label>
                <input
                  type="number"
                  value={estimatedCost}
                  onChange={(e) => setEstimatedCost(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#60756A] dark:text-[#93A89C] mb-1">Receita sim. (R$)</label>
                <input
                  type="number"
                  value={simulatedRevenue}
                  onChange={(e) => setSimulatedRevenue(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num"
                />
              </div>
            </div>
            <input
              type="text"
              value={stagesText}
              onChange={(e) => setStagesText(e.target.value)}
              placeholder="Etapas separadas por vírgula"
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
            />
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Habilidades (ex.: React, UI, Python)"
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Criar projeto
            </button>
          </form>

          <div className="xl:col-span-2 space-y-4">
            {state.projects.map((p) => {
              const doneTasks = p.tasks.filter((t) => t.completed).length;
              const progress = p.tasks.length > 0 ? Math.round((doneTasks / p.tasks.length) * 100) : 0;
              const simNet = p.simulatedRevenue - p.estimatedCost;

              return (
                <div
                  key={p.id}
                  className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#60756A] dark:text-[#93A89C]">
                        Prazo: {formatDateBR(p.deadline)} · {p.skills.join(' · ') || 'Sem habilidades listadas'}
                      </div>
                      <h3 className="text-lg font-semibold mt-0.5">{p.name}</h3>
                      <p className="text-xs text-[#455A4F] dark:text-[#C5D4CB] mt-1">{p.idea}</p>
                      <p className="text-xs text-[#60756A] dark:text-[#93A89C] mt-0.5">
                        Objetivo: {p.objective}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={p.status}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            projects: prev.projects.map((item) =>
                              item.id === p.id
                                ? { ...item, status: e.target.value as ProjectItem['status'] }
                                : item
                            ),
                          }))
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
                      >
                        <option value="ideacao">Ideação</option>
                        <option value="em_andamento">Em andamento</option>
                        <option value="pausado">Pausado</option>
                        <option value="concluido">Concluído</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            projects: prev.projects.filter((x) => x.id !== p.id),
                          }))
                        }
                        className="p-1.5 text-[#60756A] hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16]">
                      <div className="text-[#60756A] dark:text-[#93A89C]">Custo estimado</div>
                      <div className="font-mono-num font-semibold mt-0.5">
                        {formatBRL(p.estimatedCost, masked)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16]">
                      <div className="text-[#60756A] dark:text-[#93A89C]">Receita simulada</div>
                      <div className="font-mono-num font-semibold mt-0.5 text-[#078A5B] dark:text-[#36C98A]">
                        {formatBRL(p.simulatedRevenue, masked)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16]">
                      <div className="text-[#60756A] dark:text-[#93A89C]">Resultado simulado</div>
                      <div className="font-mono-num font-semibold mt-0.5">
                        {formatBRL(simNet, masked)}
                      </div>
                    </div>
                  </div>

                  {/* Progresso e tarefas */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span>Evolução das tarefas ({doneTasks}/{p.tasks.length})</span>
                      <span className="font-mono-num text-[#078A5B] dark:text-[#36C98A]">
                        {progress}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E5ECE7] dark:bg-[#101814] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#078A5B] dark:bg-[#36C98A]"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <div className="flex gap-2 pt-2">
                      <input
                        type="text"
                        value={taskInputs[p.id] ?? ''}
                        onChange={(e) =>
                          setTaskInputs((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        placeholder="Nova tarefa do projeto..."
                        className="flex-1 px-3 py-1.5 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => addTaskToProject(p.id)}
                        className="px-3 py-1.5 rounded-xl bg-[#078A5B] text-white text-xs font-medium"
                      >
                        Adicionar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            projects: prev.projects.map((item) =>
                              item.id === p.id ? { ...item, inPortfolio: !item.inPortfolio } : item
                            ),
                          }))
                        }
                        className={`px-3 py-1.5 rounded-xl border text-xs font-medium ${
                          p.inPortfolio
                            ? 'border-[#078A5B] text-[#078A5B] dark:text-[#36C98A]'
                            : 'border-[#D4DFD8] dark:border-[#2A3A32]'
                        }`}
                      >
                        {p.inPortfolio ? 'No portfólio' : 'Enviar ao portfólio'}
                      </button>
                    </div>

                    <div className="space-y-1 pt-1">
                      {p.tasks.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              projects: prev.projects.map((item) =>
                                item.id !== p.id
                                  ? item
                                  : {
                                      ...item,
                                      tasks: item.tasks.map((tk) =>
                                        tk.id === t.id ? { ...tk, completed: !tk.completed } : tk
                                      ),
                                    }
                              ),
                            }))
                          }
                          className="flex items-center gap-2 text-xs text-left w-full py-0.5"
                        >
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              t.completed ? 'text-[#078A5B] dark:text-[#36C98A]' : 'text-[#93A89C]'
                            }`}
                          />
                          <span className={t.completed ? 'line-through opacity-60' : ''}>
                            {t.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'portfolio' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {state.projects
            .filter((p) => p.inPortfolio)
            .map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6 space-y-3"
              >
                <div className="text-xs text-[#078A5B] dark:text-[#36C98A] font-medium">
                  Portfólio Pessoal · {p.status}
                </div>
                <h3 className="text-lg font-semibold">{p.name}</h3>
                <p className="text-sm text-[#455A4F] dark:text-[#C5D4CB]">{p.objective}</p>
                <div className="text-xs text-[#60756A] dark:text-[#93A89C]">
                  Habilidades demonstradas: {p.skills.join(' · ') || 'Gerais'}
                </div>
                {p.careerNote && (
                  <div className="p-3 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16] text-xs">
                    {p.careerNote}
                  </div>
                )}
              </div>
            ))}
          {state.projects.filter((p) => p.inPortfolio).length === 0 && (
            <div className="col-span-2 rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-10 text-center text-sm text-[#60756A] dark:text-[#93A89C]">
              Marque seus projetos com &ldquo;Enviar ao portfólio&rdquo; para destacá-los aqui.
            </div>
          )}
        </div>
      )}

      {tab === 'carreira' && (
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold">Planejamento de carreira e longo prazo</h2>
            <p className="text-xs text-[#60756A] dark:text-[#93A89C]">
              Marcos pessoais e profissionais em horizontes de 1, 3, 5 e 10 anos
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!ltpTitle.trim()) return;
              const m: LongTermMilestone = {
                id: uid('ltp'),
                horizon: ltpHorizon,
                title: ltpTitle.trim(),
                category: ltpCategory.trim() || 'Carreira',
                targetDate: todayISO(),
                notes: '',
                completed: false,
              };
              updateState(
                (prev) => ({ ...prev, longTermPlan: [...prev.longTermPlan, m] }),
                'Carreira',
                `Marco de longo prazo adicionado (${m.horizon}): ${m.title}`
              );
              setLtpTitle('');
            }}
            className="flex flex-wrap gap-2"
          >
            <select
              value={ltpHorizon}
              onChange={(e) => setLtpHorizon(e.target.value as LongTermMilestone['horizon'])}
              className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
            >
              <option value="1 ano">1 ano</option>
              <option value="3 anos">3 anos</option>
              <option value="5 anos">5 anos</option>
              <option value="10 anos">10 anos</option>
            </select>
            <input
              type="text"
              value={ltpCategory}
              onChange={(e) => setLtpCategory(e.target.value)}
              placeholder="Área"
              className="w-36 px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
            />
            <input
              type="text"
              value={ltpTitle}
              onChange={(e) => setLtpTitle(e.target.value)}
              placeholder="Descreva o marco de longo prazo..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
            >
              Adicionar marco
            </button>
          </form>

          <div className="divide-y divide-[#E5ECE7] dark:divide-[#223029]">
            {state.longTermPlan.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      longTermPlan: prev.longTermPlan.map((x) =>
                        x.id === m.id ? { ...x, completed: !x.completed } : x
                      ),
                    }))
                  }
                  className="flex items-center gap-3 text-left"
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      m.completed ? 'text-[#078A5B] dark:text-[#36C98A]' : 'text-[#93A89C]'
                    }`}
                  />
                  <div>
                    <div className={`text-sm font-medium ${m.completed ? 'line-through opacity-60' : ''}`}>
                      {m.title}
                    </div>
                    <div className="text-xs text-[#60756A] dark:text-[#93A89C]">
                      Horizonte: {m.horizon} · {m.category}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      longTermPlan: prev.longTermPlan.filter((x) => x.id !== m.id),
                    }))
                  }
                  className="p-1.5 text-[#60756A] hover:text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
