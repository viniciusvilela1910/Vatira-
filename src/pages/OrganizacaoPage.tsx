import React, { useMemo, useState } from 'react';
import { CheckCircle2, Flame, Plus, Star, Trash2 } from 'lucide-react';
import { useVatira } from '../context/VatiraContext';
import { computeHabitStreak } from '../data/gamification';
import type { AgendaEvent, Priority } from '../types/vatira';
import { formatDateBR, todayISO, uid } from '../utils/formatters';

type OrgTab = 'agenda' | 'tarefas' | 'notas' | 'habitos' | 'estudos' | 'linha_tempo';

export const OrganizacaoPage: React.FC = () => {
  const { state, updateState } = useVatira();
  const [tab, setTab] = useState<OrgTab>('agenda');
  const todayStr = todayISO();

  // Agenda
  const [agTitle, setAgTitle] = useState('');
  const [agDate, setAgDate] = useState(todayStr);
  const [agTime, setAgTime] = useState('09:00');
  const [agKind, setAgKind] = useState<AgendaEvent['kind']>('compromisso');

  // Tarefas
  const [tskTitle, setTskTitle] = useState('');
  const [tskPriority, setTskPriority] = useState<Priority>('media');
  const [tskDue, setTskDue] = useState(todayStr);
  const [tskCat, setTskCat] = useState('Pessoal');

  // Notas
  const [noteTitle, setNoteTitle] = useState('');
  const [noteFolder, setNoteFolder] = useState('Geral');
  const [noteContent, setNoteContent] = useState('');
  const [noteIsIdea, setNoteIsIdea] = useState(false);
  const [noteFilterFolder, setNoteFilterFolder] = useState('Todas');

  // Hábitos
  const [habName, setHabName] = useState('');
  const [habCat, setHabCat] = useState('Rotina');
  const [habFreq, setHabFreq] = useState<'diario' | 'semanal'>('diario');

  // Estudos
  const [stdSubject, setStdSubject] = useState('');
  const [stdTopic, setStdTopic] = useState('');
  const [stdSchedule, setStdSchedule] = useState('Seg e Qua · 19:30');
  const [stdTarget, setStdTarget] = useState('120');

  // Mini calendário do mês atual
  const calendarDays = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ day: null, iso: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, []);

  const last7Days = useMemo(() => {
    const arr: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      arr.push(d.toISOString().slice(0, 10));
    }
    return arr;
  }, []);

  const timelineItems = useMemo(() => {
    const items: Array<{ date: string; area: string; title: string; done?: boolean }> = [
      ...state.agenda.map((a) => ({
        date: a.date,
        area: 'Agenda',
        title: `${a.time} · ${a.title}`,
        done: a.done,
      })),
      ...state.tasks.map((t) => ({
        date: t.dueDate,
        area: 'Tarefa',
        title: t.title,
        done: t.completed,
      })),
      ...state.goals.map((g) => ({
        date: g.deadline,
        area: 'Meta',
        title: g.name,
        done: g.status === 'concluida',
      })),
      ...state.projects.map((p) => ({
        date: p.deadline,
        area: 'Projeto',
        title: p.name,
        done: p.status === 'concluido',
      })),
    ];
    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [state.agenda, state.tasks, state.goals, state.projects]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111A15] dark:text-[#E8F0EB]">Organização</h1>
          <p className="text-sm text-[#60756A] dark:text-[#93A89C]">
            Central integrada de agenda, tarefas, notas, hábitos, estudos e linha do tempo pessoal
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#E8EFEA] dark:bg-[#141D19] border border-[#D4DFD8] dark:border-[#25332C] overflow-x-auto">
          {(
            [
              ['agenda', 'Agenda'],
              ['tarefas', 'Tarefas'],
              ['notas', 'Notas'],
              ['habitos', 'Hábitos'],
              ['estudos', 'Estudos'],
              ['linha_tempo', 'Linha do Tempo'],
            ] as Array<[OrgTab, string]>
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                tab === id ? 'bg-[#078A5B] text-white' : 'text-[#60756A] dark:text-[#93A89C]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* AGENDA */}
      {tab === 'agenda' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-4">
            <h2 className="text-base font-semibold">Calendário do mês</h2>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[#60756A] dark:text-[#93A89C]">
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                <div key={i} className="py-1 font-medium">
                  {d}
                </div>
              ))}
              {calendarDays.map((cell, idx) => {
                if (!cell.day || !cell.iso) return <div key={idx} />;
                const hasEvent = state.agenda.some((a) => a.date === cell.iso);
                const isToday = cell.iso === todayStr;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setAgDate(cell.iso!)}
                    className={`py-1.5 rounded-lg font-mono-num text-xs transition-colors ${
                      isToday
                        ? 'bg-[#078A5B] text-white font-semibold'
                        : agDate === cell.iso
                        ? 'border border-[#36C98A] text-[#078A5B] dark:text-[#36C98A]'
                        : hasEvent
                        ? 'bg-[#078A5B]/15 text-[#111A15] dark:text-[#E8F0EB]'
                        : 'hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!agTitle.trim()) return;
                const ev: AgendaEvent = {
                  id: uid('ag'),
                  title: agTitle.trim(),
                  date: agDate,
                  time: agTime,
                  kind: agKind,
                  done: false,
                };
                updateState(
                  (prev) => ({ ...prev, agenda: [ev, ...prev.agenda] }),
                  'Organização · Agenda',
                  `Compromisso agendado: ${ev.title} (${formatDateBR(ev.date)})`
                );
                setAgTitle('');
              }}
              className="space-y-2.5 pt-3 border-t border-[#E5ECE7] dark:border-[#24332C]"
            >
              <input
                type="text"
                required
                value={agTitle}
                onChange={(e) => setAgTitle(e.target.value)}
                placeholder="Compromisso, evento ou lembrete"
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="date"
                  value={agDate}
                  onChange={(e) => setAgDate(e.target.value)}
                  className="px-2 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
                />
                <input
                  type="time"
                  value={agTime}
                  onChange={(e) => setAgTime(e.target.value)}
                  className="px-2 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
                />
                <select
                  value={agKind}
                  onChange={(e) => setAgKind(e.target.value as AgendaEvent['kind'])}
                  className="px-2 py-1.5 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
                >
                  <option value="compromisso">Compromisso</option>
                  <option value="evento">Evento</option>
                  <option value="lembrete">Lembrete</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
              >
                Adicionar à agenda
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5">
            <h2 className="text-base font-semibold mb-4">Compromissos, eventos e lembretes</h2>
            <div className="divide-y divide-[#E5ECE7] dark:divide-[#223029]">
              {state.agenda
                .slice()
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((ev) => (
                  <div key={ev.id} className="py-3 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          agenda: prev.agenda.map((x) =>
                            x.id === ev.id ? { ...x, done: !x.done } : x
                          ),
                        }))
                      }
                      className="flex items-center gap-3 text-left"
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          ev.done ? 'text-[#078A5B] dark:text-[#36C98A]' : 'text-[#93A89C]'
                        }`}
                      />
                      <div>
                        <div className={`text-sm font-medium ${ev.done ? 'line-through opacity-60' : ''}`}>
                          {ev.title}
                        </div>
                        <div className="text-xs text-[#60756A] dark:text-[#93A89C] font-mono-num">
                          {formatDateBR(ev.date)} às {ev.time} · {ev.kind}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          agenda: prev.agenda.filter((x) => x.id !== ev.id),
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
        </div>
      )}

      {/* TAREFAS */}
      {tab === 'tarefas' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!tskTitle.trim()) return;
              updateState(
                (prev) => ({
                  ...prev,
                  tasks: [
                    {
                      id: uid('tsk'),
                      title: tskTitle.trim(),
                      priority: tskPriority,
                      dueDate: tskDue,
                      category: tskCat.trim() || 'Geral',
                      completed: false,
                    },
                    ...prev.tasks,
                  ],
                }),
                'Organização · Tarefas',
                `Tarefa adicionada: ${tskTitle.trim()}`
              );
              setTskTitle('');
            }}
            className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-semibold">Nova tarefa</h2>
            <input
              type="text"
              required
              value={tskTitle}
              onChange={(e) => setTskTitle(e.target.value)}
              placeholder="O que precisa ser feito?"
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={tskPriority}
                onChange={(e) => setTskPriority(e.target.value as Priority)}
                className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
              >
                <option value="alta">Prioridade alta</option>
                <option value="media">Prioridade média</option>
                <option value="baixa">Prioridade baixa</option>
              </select>
              <input
                type="date"
                value={tskDue}
                onChange={(e) => setTskDue(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
              />
            </div>
            <input
              type="text"
              value={tskCat}
              onChange={(e) => setTskCat(e.target.value)}
              placeholder="Categoria"
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
            >
              <Plus className="w-4 h-4" />
              Adicionar tarefa
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-4">
            <h2 className="text-base font-semibold">Lista de tarefas e concluídas</h2>
            <div className="divide-y divide-[#E5ECE7] dark:divide-[#223029]">
              {state.tasks.map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      updateState(
                        (prev) => ({
                          ...prev,
                          tasks: prev.tasks.map((x) =>
                            x.id === t.id
                              ? {
                                  ...x,
                                  completed: !x.completed,
                                  completedAt: !x.completed ? todayStr : undefined,
                                }
                              : x
                          ),
                        }),
                        'Organização · Tarefas',
                        `Tarefa ${!t.completed ? 'concluída' : 'reaberta'}: ${t.title}`
                      )
                    }
                    className="flex items-center gap-3 text-left"
                  >
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        t.completed ? 'text-[#078A5B] dark:text-[#36C98A]' : 'text-[#93A89C]'
                      }`}
                    />
                    <div>
                      <div className={`text-sm font-medium ${t.completed ? 'line-through opacity-60' : ''}`}>
                        {t.title}
                      </div>
                      <div className="text-xs text-[#60756A] dark:text-[#93A89C]">
                        Prioridade {t.priority} · {t.category} · Prazo {formatDateBR(t.dueDate)}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        tasks: prev.tasks.filter((x) => x.id !== t.id),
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
        </div>
      )}

      {/* NOTAS */}
      {tab === 'notas' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!noteTitle.trim()) return;
              updateState(
                (prev) => ({
                  ...prev,
                  notes: [
                    {
                      id: uid('not'),
                      title: noteTitle.trim(),
                      folder: noteFolder.trim() || 'Geral',
                      content: noteContent.trim(),
                      isIdea: noteIsIdea,
                      favorite: false,
                      updatedAt: new Date().toISOString(),
                    },
                    ...prev.notes,
                  ],
                }),
                'Organização · Notas',
                `Anotação salva: ${noteTitle.trim()}`
              );
              setNoteTitle('');
              setNoteContent('');
            }}
            className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-semibold">Nova anotação ou ideia</h2>
            <input
              type="text"
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Título da nota"
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
            />
            <input
              type="text"
              value={noteFolder}
              onChange={(e) => setNoteFolder(e.target.value)}
              placeholder="Pasta (ex.: Estratégia, Ideias)"
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
            />
            <textarea
              rows={4}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Escreva suas ideias ou referências..."
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
            />
            <label className="inline-flex items-center gap-2 text-xs text-[#60756A] dark:text-[#93A89C]">
              <input
                type="checkbox"
                checked={noteIsIdea}
                onChange={(e) => setNoteIsIdea(e.target.checked)}
                className="accent-[#078A5B]"
              />
              Marcar como Ideia
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
            >
              Salvar anotação
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {['Todas', ...Array.from(new Set(state.notes.map((n) => n.folder)))].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setNoteFilterFolder(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    noteFilterFolder === f
                      ? 'bg-[#078A5B] text-white'
                      : 'bg-white dark:bg-[#19231E] border border-[#D4DFD8] dark:border-[#25332C]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.notes
                .filter((n) => noteFilterFolder === 'Todas' || n.folder === noteFilterFolder)
                .map((n) => (
                  <div
                    key={n.id}
                    className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#078A5B] dark:text-[#36C98A]">
                        {n.folder}
                        {n.isIdea ? ' · Ideia' : ''}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              notes: prev.notes.map((x) =>
                                x.id === n.id ? { ...x, favorite: !x.favorite } : x
                              ),
                            }))
                          }
                          className={`p-1 ${n.favorite ? 'text-amber-400' : 'text-[#93A89C]'}`}
                        >
                          <Star className="w-3.5 h-3.5 fill-current" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              notes: prev.notes.filter((x) => x.id !== n.id),
                            }))
                          }
                          className="p-1 text-[#93A89C] hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <h3 className="text-sm font-semibold">{n.title}</h3>
                    <p className="text-xs text-[#455A4F] dark:text-[#C5D4CB] whitespace-pre-line">
                      {n.content}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* HÁBITOS */}
      {tab === 'habitos' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!habName.trim()) return;
              updateState(
                (prev) => ({
                  ...prev,
                  habits: [
                    {
                      id: uid('hab'),
                      name: habName.trim(),
                      category: habCat.trim() || 'Rotina',
                      frequency: habFreq,
                      history: [],
                      createdAt: todayStr,
                    },
                    ...prev.habits,
                  ],
                }),
                'Organização · Hábitos',
                `Hábito registrado: ${habName.trim()}`
              );
              setHabName('');
            }}
            className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-semibold">Novo hábito</h2>
            <input
              type="text"
              required
              value={habName}
              onChange={(e) => setHabName(e.target.value)}
              placeholder="Ex.: Ler 20 minutos, Exercício"
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={habCat}
                onChange={(e) => setHabCat(e.target.value)}
                placeholder="Categoria"
                className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
              />
              <select
                value={habFreq}
                onChange={(e) => setHabFreq(e.target.value as 'diario' | 'semanal')}
                className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
              >
                <option value="diario">Diário</option>
                <option value="semanal">Semanal</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
            >
              Cadastrar hábito
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {state.habits.map((h) => {
              const streak = computeHabitStreak(h.history);
              const doneToday = h.history.includes(todayStr);
              return (
                <div
                  key={h.id}
                  className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-xs text-[#60756A] dark:text-[#93A89C]">
                      {h.category} · {h.frequency} · {h.history.length} registros totais
                    </div>
                    <h3 className="text-base font-semibold mt-0.5">{h.name}</h3>
                    <div className="flex items-center gap-1.5 mt-2">
                      {last7Days.map((d) => {
                        const checked = h.history.includes(d);
                        return (
                          <button
                            key={d}
                            type="button"
                            title={formatDateBR(d)}
                            onClick={() =>
                              updateState((prev) => ({
                                ...prev,
                                habits: prev.habits.map((item) =>
                                  item.id !== h.id
                                    ? item
                                    : {
                                        ...item,
                                        history: checked
                                          ? item.history.filter((x) => x !== d)
                                          : [...item.history, d],
                                      }
                                ),
                              }))
                            }
                            className={`w-6 h-6 rounded-md text-[10px] font-mono-num transition-colors ${
                              checked
                                ? 'bg-[#078A5B] text-white'
                                : 'bg-[#F0F5F2] dark:bg-[#111915] text-[#60756A]'
                            }`}
                          >
                            {d.slice(8, 10)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-1 text-xs font-mono-num text-[#078A5B] dark:text-[#36C98A]">
                      <Flame className="w-4 h-4" />
                      <span>{streak} dias</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateState(
                          (prev) => ({
                            ...prev,
                            habits: prev.habits.map((item) =>
                              item.id !== h.id
                                ? item
                                : {
                                    ...item,
                                    history: doneToday
                                      ? item.history.filter((x) => x !== todayStr)
                                      : [...item.history, todayStr],
                                  }
                            ),
                          }),
                          'Organização · Hábitos',
                          `Check-in de hoje ${doneToday ? 'desmarcado' : 'registrado'} em: ${h.name}`
                        )
                      }
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap ${
                        doneToday
                          ? 'bg-[#078A5B]/15 text-[#078A5B] dark:text-[#36C98A] border border-[#078A5B]'
                          : 'bg-[#078A5B] text-white'
                      }`}
                    >
                      {doneToday ? 'Feito hoje' : 'Marcar hoje'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ESTUDOS */}
      {tab === 'estudos' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!stdSubject.trim()) return;
              updateState(
                (prev) => ({
                  ...prev,
                  studies: [
                    {
                      id: uid('std'),
                      subject: stdSubject.trim(),
                      topic: stdTopic.trim() || 'Estudo dirigido',
                      schedule: stdSchedule,
                      targetMinutes: Math.max(15, Number(stdTarget) || 120),
                      completedMinutes: 0,
                      status: 'em_andamento',
                    },
                    ...prev.studies,
                  ],
                }),
                'Organização · Estudos',
                `Matéria cadastrada: ${stdSubject.trim()}`
              );
              setStdSubject('');
              setStdTopic('');
            }}
            className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-semibold">Novo planejamento de estudo</h2>
            <input
              type="text"
              required
              value={stdSubject}
              onChange={(e) => setStdSubject(e.target.value)}
              placeholder="Matéria (ex.: Programação, Finanças)"
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
            />
            <input
              type="text"
              value={stdTopic}
              onChange={(e) => setStdTopic(e.target.value)}
              placeholder="Atividade / Tópico"
              className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={stdSchedule}
                onChange={(e) => setStdSchedule(e.target.value)}
                placeholder="Horário"
                className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs"
              />
              <input
                type="number"
                value={stdTarget}
                onChange={(e) => setStdTarget(e.target.value)}
                placeholder="Meta min"
                className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
            >
              Adicionar matéria
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            {state.studies.map((st) => {
              const pct = Math.min(100, Math.round((st.completedMinutes / Math.max(1, st.targetMinutes)) * 100));
              return (
                <div
                  key={st.id}
                  className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#60756A] dark:text-[#93A89C]">
                        {st.schedule} · {pct}% concluído
                      </div>
                      <h3 className="text-base font-semibold mt-0.5">{st.subject}</h3>
                      <p className="text-xs text-[#60756A] dark:text-[#93A89C]">{st.topic}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateState(
                            (prev) => ({
                              ...prev,
                              studies: prev.studies.map((item) =>
                                item.id === st.id
                                  ? {
                                      ...item,
                                      completedMinutes: item.completedMinutes + 30,
                                      status:
                                        item.completedMinutes + 30 >= item.targetMinutes
                                          ? 'concluido'
                                          : 'em_andamento',
                                    }
                                  : item
                              ),
                            }),
                            'Organização · Estudos',
                            `+30 min registrados em ${st.subject}`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#078A5B] text-white text-xs font-medium whitespace-nowrap"
                      >
                        +30 min
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            studies: prev.studies.filter((x) => x.id !== st.id),
                          }))
                        }
                        className="p-1.5 text-[#60756A] hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-[#E5ECE7] dark:bg-[#101814] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#078A5B] dark:bg-[#36C98A]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-xs font-mono-num text-[#60756A] dark:text-[#93A89C]">
                    {st.completedMinutes} / {st.targetMinutes} minutos estudados
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* LINHA DO TEMPO PESSOAL */}
      {tab === 'linha_tempo' && (
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6">
          <h2 className="text-base font-semibold mb-4">Linha do tempo pessoal</h2>
          <div className="divide-y divide-[#E5ECE7] dark:divide-[#223029]">
            {timelineItems.map((item, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div>
                  <span className="text-xs font-medium text-[#078A5B] dark:text-[#36C98A]">
                    {item.area}
                  </span>
                  <span className="mx-2 text-[#93A89C]">·</span>
                  <span className={item.done ? 'line-through opacity-60' : ''}>{item.title}</span>
                </div>
                <span className="font-mono-num text-xs text-[#60756A] dark:text-[#93A89C] shrink-0">
                  {formatDateBR(item.date)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
