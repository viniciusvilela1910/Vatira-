import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, GraduationCap } from 'lucide-react';
import {
  ACADEMY_CATEGORIES,
  ACADEMY_GLOSSARY,
  ACADEMY_LESSONS,
  type AcademyCategory,
} from '../data/academyContent';
import { useVatira } from '../context/VatiraContext';
import { formatDateBR, todayISO } from '../utils/formatters';

export const AcademiaPage: React.FC = () => {
  const { state, updateState } = useVatira();
  const [subTab, setSubTab] = useState<'aulas' | 'glossario' | 'historico'>('aulas');
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | AcademyCategory>('Todas');
  const [activeLessonId, setActiveLessonId] = useState<string>(ACADEMY_LESSONS[0].id);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [glossaryQuery, setGlossaryQuery] = useState('');

  const filteredLessons = useMemo(
    () =>
      selectedCategory === 'Todas'
        ? ACADEMY_LESSONS
        : ACADEMY_LESSONS.filter((l) => l.category === selectedCategory),
    [selectedCategory]
  );

  const activeLesson =
    ACADEMY_LESSONS.find((l) => l.id === activeLessonId) ?? filteredLessons[0] ?? ACADEMY_LESSONS[0];

  const progressPct = Math.round(
    (state.academy.completedLessonIds.length / ACADEMY_LESSONS.length) * 100
  );

  const completeLesson = (lessonId: string, title: string) => {
    updateState(
      (prev) => {
        if (prev.academy.completedLessonIds.includes(lessonId)) return prev;
        return {
          ...prev,
          academy: {
            ...prev.academy,
            completedLessonIds: [...prev.academy.completedLessonIds, lessonId],
            history: [
              { id: lessonId, title, kind: 'aula', date: todayISO() },
              ...prev.academy.history,
            ],
          },
        };
      },
      'VATIRA Academia',
      `Aula concluída: ${title}`
    );
  };

  const submitQuiz = () => {
    if (selectedOption === null) return;
    const isCorrect = selectedOption === activeLesson.quiz.correctIndex;
    const score = isCorrect ? 100 : 50;
    setQuizFeedback(
      isCorrect
        ? `Correto! ${activeLesson.quiz.explanation}`
        : `Quase lá. ${activeLesson.quiz.explanation}`
    );
    updateState(
      (prev) => ({
        ...prev,
        academy: {
          ...prev.academy,
          quizScores: { ...prev.academy.quizScores, [activeLesson.id]: score },
          completedLessonIds: prev.academy.completedLessonIds.includes(activeLesson.id)
            ? prev.academy.completedLessonIds
            : [...prev.academy.completedLessonIds, activeLesson.id],
          history: [
            {
              id: `${activeLesson.id}_q`,
              title: `Questionário: ${activeLesson.title} (${score}%)`,
              kind: 'quiz',
              date: todayISO(),
            },
            ...prev.academy.history,
          ],
        },
      }),
      'VATIRA Academia',
      `Questionário respondido: ${activeLesson.title}`
    );
  };

  const toggleExercise = (exerciseId: string, lessonTitle: string) => {
    updateState(
      (prev) => {
        const done = prev.academy.completedExerciseIds.includes(exerciseId);
        return {
          ...prev,
          academy: {
            ...prev.academy,
            completedExerciseIds: done
              ? prev.academy.completedExerciseIds.filter((x) => x !== exerciseId)
              : [...prev.academy.completedExerciseIds, exerciseId],
            history: done
              ? prev.academy.history
              : [
                  {
                    id: exerciseId,
                    title: `Exercício: ${lessonTitle}`,
                    kind: 'exercicio',
                    date: todayISO(),
                  },
                  ...prev.academy.history,
                ],
          },
        };
      },
      'VATIRA Academia',
      `Exercício atualizado: ${lessonTitle}`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111A15] dark:text-[#E8F0EB]">
            VATIRA Academia
          </h1>
          <p className="text-sm text-[#60756A] dark:text-[#93A89C]">
            Trilhas, lições curtas, questionários, exercícios práticos e glossário ({progressPct}% concluído)
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#E8EFEA] dark:bg-[#141D19] border border-[#D4DFD8] dark:border-[#25332C]">
          {(
            [
              ['aulas', 'Trilhas & Aulas'],
              ['glossario', 'Glossário'],
              ['historico', 'Progresso & Histórico'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                subTab === id ? 'bg-[#078A5B] text-white' : 'text-[#60756A] dark:text-[#93A89C]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'aulas' && (
        <div className="space-y-5">
          {/* Filtro por 8 categorias */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('Todas')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                selectedCategory === 'Todas'
                  ? 'bg-[#078A5B] text-white'
                  : 'bg-white dark:bg-[#19231E] border border-[#D4DFD8] dark:border-[#25332C] text-[#60756A] dark:text-[#93A89C]'
              }`}
            >
              Todas ({ACADEMY_LESSONS.length})
            </button>
            {ACADEMY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#078A5B] text-white'
                    : 'bg-white dark:bg-[#19231E] border border-[#D4DFD8] dark:border-[#25332C] text-[#60756A] dark:text-[#93A89C]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Lista de aulas */}
            <div className="lg:col-span-4 space-y-2.5">
              {filteredLessons.map((lesson) => {
                const done = state.academy.completedLessonIds.includes(lesson.id);
                const active = lesson.id === activeLesson.id;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => {
                      setActiveLessonId(lesson.id);
                      setSelectedOption(null);
                      setQuizFeedback(null);
                    }}
                    className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                      active
                        ? 'border-[#078A5B] bg-[#078A5B]/10'
                        : 'border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] hover:border-[#078A5B]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#60756A] dark:text-[#93A89C]">
                      <span>{lesson.category} · {lesson.durationMin} min</span>
                      {done && <CheckCircle2 className="w-4 h-4 text-[#078A5B] dark:text-[#36C98A]" />}
                    </div>
                    <div className="text-sm font-semibold mt-1 text-[#111A15] dark:text-[#E8F0EB]">
                      {lesson.title}
                    </div>
                    <div className="text-xs text-[#60756A] dark:text-[#93A89C] mt-1 line-clamp-2">
                      {lesson.summary}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Conteúdo da aula selecionada */}
            <div className="lg:col-span-8 rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6 space-y-6">
              <div>
                <div className="text-xs text-[#078A5B] dark:text-[#36C98A] font-medium">
                  {activeLesson.track} · {activeLesson.category} · {activeLesson.durationMin} min
                </div>
                <h2 className="text-xl font-bold mt-1">{activeLesson.title}</h2>
              </div>

              <div className="space-y-3 text-sm leading-relaxed text-[#33463B] dark:text-[#C5D4CB]">
                {activeLesson.content.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-[#F4F7F5] dark:bg-[#121A16] border border-[#E1EAE4] dark:border-[#24332C]">
                <div className="text-xs font-semibold text-[#078A5B] dark:text-[#36C98A] mb-1">
                  Ideia principal
                </div>
                <div className="text-sm font-medium">{activeLesson.keyTakeaway}</div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => completeLesson(activeLesson.id, activeLesson.title)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
                >
                  <GraduationCap className="w-4 h-4" />
                  {state.academy.completedLessonIds.includes(activeLesson.id)
                    ? 'Aula concluída'
                    : 'Marcar aula como concluída'}
                </button>
              </div>

              {/* Questionário */}
              <div className="pt-5 border-t border-[#E5ECE7] dark:border-[#24332C] space-y-3">
                <h3 className="text-sm font-semibold">Questionário de fixação</h3>
                <p className="text-sm">{activeLesson.quiz.question}</p>
                <div className="space-y-2">
                  {activeLesson.quiz.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedOption(idx)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${
                        selectedOption === idx
                          ? 'border-[#078A5B] bg-[#078A5B]/12 text-[#078A5B] dark:text-[#36C98A]'
                          : 'border-[#D4DFD8] dark:border-[#2A3A32] hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={submitQuiz}
                  disabled={selectedOption === null}
                  className="px-4 py-2 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium disabled:opacity-40"
                >
                  Verificar resposta
                </button>
                {quizFeedback && (
                  <div className="p-3 rounded-xl bg-[#078A5B]/10 text-xs text-[#111A15] dark:text-[#E8F0EB]">
                    {quizFeedback}
                  </div>
                )}
              </div>

              {/* Exercício prático */}
              <div className="pt-5 border-t border-[#E5ECE7] dark:border-[#24332C] space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Exercício prático</h3>
                  <button
                    type="button"
                    onClick={() =>
                      toggleExercise(activeLesson.exercise.id, activeLesson.title)
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-medium border ${
                      state.academy.completedExerciseIds.includes(activeLesson.exercise.id)
                        ? 'border-[#078A5B] bg-[#078A5B] text-white'
                        : 'border-[#D4DFD8] dark:border-[#2A3A32]'
                    }`}
                  >
                    {state.academy.completedExerciseIds.includes(activeLesson.exercise.id)
                      ? 'Exercício concluído'
                      : 'Concluir exercício'}
                  </button>
                </div>
                <p className="text-xs text-[#60756A] dark:text-[#93A89C]">
                  {activeLesson.exercise.prompt}
                </p>
                <ul className="list-disc pl-5 text-xs space-y-1 text-[#455A4F] dark:text-[#C5D4CB]">
                  {activeLesson.exercise.checklist.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'glossario' && (
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Glossário essencial</h2>
            <input
              type="search"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="Buscar termo ou categoria..."
              className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs w-full sm:w-64"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ACADEMY_GLOSSARY.filter(
              (g) =>
                g.term.toLowerCase().includes(glossaryQuery.toLowerCase()) ||
                g.category.toLowerCase().includes(glossaryQuery.toLowerCase()) ||
                g.definition.toLowerCase().includes(glossaryQuery.toLowerCase())
            ).map((g) => (
              <div
                key={g.term}
                className="p-4 rounded-xl border border-[#E5ECE7] dark:border-[#24332C] bg-[#F8FBF9] dark:bg-[#121A16]"
              >
                <div className="text-[11px] text-[#078A5B] dark:text-[#36C98A]">{g.category}</div>
                <div className="text-sm font-semibold mt-0.5">{g.term}</div>
                <p className="text-xs text-[#60756A] dark:text-[#93A89C] mt-1 leading-relaxed">
                  {g.definition}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'historico' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5 space-y-3">
            <h2 className="text-base font-semibold">Progresso por categoria</h2>
            {ACADEMY_CATEGORIES.map((cat) => {
              const total = ACADEMY_LESSONS.filter((l) => l.category === cat).length;
              const done = ACADEMY_LESSONS.filter(
                (l) => l.category === cat && state.academy.completedLessonIds.includes(l.id)
              ).length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>{cat}</span>
                    <span className="font-mono-num">
                      {done}/{total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E5ECE7] dark:bg-[#101814] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#078A5B] dark:bg-[#36C98A]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-5">
            <h2 className="text-base font-semibold mb-3">Histórico de aprendizado</h2>
            {state.academy.history.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#60756A] dark:text-[#93A89C]">
                Conclua sua primeira aula para iniciar o histórico.
              </div>
            ) : (
              <div className="divide-y divide-[#E5ECE7] dark:divide-[#223029]">
                {state.academy.history.map((h, i) => (
                  <div key={`${h.id}_${i}`} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-3.5 h-3.5 text-[#078A5B] dark:text-[#36C98A]" />
                      <span>{h.title}</span>
                    </div>
                    <span className="font-mono-num text-[#60756A] dark:text-[#93A89C]">
                      {formatDateBR(h.date)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
