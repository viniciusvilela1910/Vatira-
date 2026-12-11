import React, { useState } from 'react';
import { Download, Pencil, RotateCcw, Shield, Trash2, Upload } from 'lucide-react';
import { CustomizeValuesModal } from '../components/CustomizeValuesModal';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useVatira } from '../context/VatiraContext';
import { createInitialVatiraState } from '../data/defaultData';
import type { AiPersonality, UserSettings } from '../types/vatira';
import { exportCSV, formatDateTimeBR, todayISO } from '../utils/formatters';

export const ConfiguracoesPage: React.FC = () => {
  const { state, updateState, resetToEmpty, restoreFromBackup } = useVatira();

  const [displayName, setDisplayName] = useState(state.settings.displayName);
  const [pinDraft, setPinDraft] = useState(state.settings.pinCode);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [customizeValuesOpen, setCustomizeValuesOpen] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateState(
      (prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          displayName: displayName.trim() || 'Vinícius Vilela',
        },
      }),
      'Configurações',
      `Nome exibido atualizado para "${displayName.trim() || 'Vinícius Vilela'}"`
    );
    setStatusMessage('Perfil atualizado com sucesso.');
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vatira_backup_${todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusMessage('Backup JSON exportado.');
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = restoreFromBackup(String(reader.result || ''));
      setStatusMessage(res.ok ? 'Backup restaurado com sucesso.' : res.error || 'Erro ao restaurar.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111A15] dark:text-[#E8F0EB]">Configurações</h1>
        <p className="text-sm text-[#60756A] dark:text-[#93A89C]">
          Perfil pessoal, aparência, preferências da VATIRA IA, privacidade, backup e histórico de alterações
        </p>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-xl border border-[#078A5B]/40 bg-[#078A5B]/10 text-xs font-medium text-[#078A5B] dark:text-[#36C98A]">
          {statusMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Perfil e Aparência */}
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6 space-y-5">
          <h2 className="text-base font-semibold">Perfil pessoal e personalização visual</h2>
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label className="block text-xs text-[#60756A] dark:text-[#93A89C] mb-1">
                Nome exibido
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
                >
                  Salvar
                </button>
              </div>
            </div>
          </form>

          <div className="space-y-3 pt-3 border-t border-[#E5ECE7] dark:border-[#24332C]">
            <div>
              <div className="text-xs text-[#60756A] dark:text-[#93A89C] mb-2">Tema da interface</div>
              <div className="inline-flex p-1 rounded-xl bg-[#E8EFEA] dark:bg-[#121A16]">
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (prev) => ({ ...prev, settings: { ...prev.settings, theme: 'dark' } }),
                      'Configurações',
                      'Tema escuro ativado.'
                    )
                  }
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium ${
                    state.settings.theme === 'dark' ? 'bg-[#078A5B] text-white' : ''
                  }`}
                >
                  Tema escuro (Padrão)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (prev) => ({ ...prev, settings: { ...prev.settings, theme: 'light' } }),
                      'Configurações',
                      'Tema claro ativado.'
                    )
                  }
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium ${
                    state.settings.theme === 'light' ? 'bg-[#078A5B] text-white' : ''
                  }`}
                >
                  Tema claro
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs text-[#60756A] dark:text-[#93A89C] mb-2">
                Destaque de cor
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['emerald', 'Esmeralda (#078A5B)'],
                    ['jade', 'Jade Profundo'],
                    ['teal', 'Verde Oceânico'],
                    ['mint', 'Verde Luminoso'],
                  ] as Array<[UserSettings['accentColor'], string]>
                ).map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        settings: { ...prev.settings, accentColor: id },
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg border text-xs ${
                      state.settings.accentColor === id
                        ? 'border-[#078A5B] bg-[#078A5B]/12 text-[#078A5B] dark:text-[#36C98A]'
                        : 'border-[#D4DFD8] dark:border-[#2A3A32]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E5ECE7] dark:border-[#24332C] flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium">Valores do painel inicial</div>
                <div className="text-[11px] text-[#60756A] dark:text-[#93A89C]">
                  Edite manualmente os valores financeiros exibidos no início
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={() => setCustomizeValuesOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium hover:border-[#078A5B] hover:text-[#078A5B] dark:hover:text-[#36C98A] whitespace-nowrap shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Personalizar valores
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Preferências da IA e Notificações */}
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6 space-y-4">
          <h2 className="text-base font-semibold">Preferências da VATIRA IA e notificações</h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[#60756A] dark:text-[#93A89C] mb-1">Tom padrão</label>
              <select
                value={state.settings.aiPersonality.tone}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      aiPersonality: {
                        ...prev.settings.aiPersonality,
                        tone: e.target.value as AiPersonality['tone'],
                      },
                    },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915]"
              >
                <option value="equilibrado">Equilibrado</option>
                <option value="direto">Direto</option>
                <option value="didatico">Didático</option>
                <option value="analitico">Analítico</option>
              </select>
            </div>
            <div>
              <label className="block text-[#60756A] dark:text-[#93A89C] mb-1">Detalhamento</label>
              <select
                value={state.settings.aiPersonality.detailLevel}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      aiPersonality: {
                        ...prev.settings.aiPersonality,
                        detailLevel: e.target.value as AiPersonality['detailLevel'],
                      },
                    },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915]"
              >
                <option value="conciso">Conciso</option>
                <option value="padrao">Padrão</option>
                <option value="aprofundado">Aprofundado</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 text-xs">
            <label className="flex items-center justify-between cursor-pointer">
              <span>Permitir que a VATIRA IA consulte seus dados quando autorizado</span>
              <input
                type="checkbox"
                checked={state.settings.aiPersonality.allowDataContext}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      aiPersonality: {
                        ...prev.settings.aiPersonality,
                        allowDataContext: e.target.checked,
                      },
                    },
                  }))
                }
                className="accent-[#078A5B]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Notificações na central interna</span>
              <input
                type="checkbox"
                checked={state.settings.notificationsEnabled}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, notificationsEnabled: e.target.checked },
                  }))
                }
                className="accent-[#078A5B]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Alertas de ritmo e prazo nas metas</span>
              <input
                type="checkbox"
                checked={state.settings.goalAlertsEnabled}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, goalAlertsEnabled: e.target.checked },
                  }))
                }
                className="accent-[#078A5B]"
              />
            </label>
          </div>
        </div>

        {/* Privacidade & Segurança */}
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#078A5B] dark:text-[#36C98A]" />
            <h2 className="text-base font-semibold">Privacidade e segurança</h2>
          </div>

          <label className="flex items-center justify-between text-xs cursor-pointer">
            <span>Ocultar valores em R$ na tela (modo privacidade)</span>
            <input
              type="checkbox"
              checked={state.settings.privacyBlurAmounts}
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, privacyBlurAmounts: e.target.checked },
                }))
              }
              className="accent-[#078A5B]"
            />
          </label>

          <div className="pt-3 border-t border-[#E5ECE7] dark:border-[#24332C] space-y-2.5">
            <div className="text-xs text-[#60756A] dark:text-[#93A89C]">
              Bloqueio opcional por PIN ao abrir o aplicativo
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                maxLength={8}
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value)}
                placeholder="Digite um PIN numérico"
                className="flex-1 px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num"
              />
              <button
                type="button"
                onClick={() => {
                  const enabled = pinDraft.trim().length >= 4;
                  updateState(
                    (prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        pinLockEnabled: enabled,
                        pinCode: enabled ? pinDraft.trim() : '',
                      },
                    }),
                    'Segurança',
                    enabled ? 'Bloqueio por PIN ativado.' : 'Bloqueio por PIN desativado.'
                  );
                  setStatusMessage(
                    enabled
                      ? 'PIN configurado! Será solicitado nas próximas aberturas.'
                      : 'PIN removido (use ao menos 4 dígitos para ativar).'
                  );
                }}
                className="px-4 py-2 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
              >
                {state.settings.pinLockEnabled ? 'Atualizar PIN' : 'Ativar PIN'}
              </button>
            </div>
          </div>
        </div>

        {/* Backup, Restauração, Exportação e Exclusão */}
        <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6 space-y-4">
          <h2 className="text-base font-semibold">Backup, restauração e dados</h2>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar backup (JSON)
            </button>

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5">
              <Upload className="w-3.5 h-3.5" />
              Restaurar backup
              <input type="file" accept=".json" onChange={handleRestoreBackup} className="hidden" />
            </label>

            <button
              type="button"
              onClick={() =>
                exportCSV(
                  'vatira_dados_financeiros',
                  ['Tipo', 'Descrição', 'Valor', 'Categoria', 'Data'],
                  [
                    ...state.incomes.map((i) => ['Renda', i.title, i.amount, i.category, i.date]),
                    ...state.expenses.map((e) => ['Despesa', e.title, e.amount, e.category, e.date]),
                  ]
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
            >
              Exportar planilha (CSV)
            </button>

            <button
              type="button"
              onClick={() => {
                const fresh = createInitialVatiraState();
                restoreFromBackup(JSON.stringify(fresh));
                setStatusMessage('Dados iniciais de exemplo restaurados.');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restaurar exemplo padrão
            </button>
          </div>

          <div className="pt-3 border-t border-[#E5ECE7] dark:border-[#24332C]">
            {!confirmWipe ? (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-500/40 text-red-500 text-xs font-medium hover:bg-red-500/10"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Excluir todos os registros
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs">
                <span className="text-red-500 font-medium">
                  Tem certeza? Todos os lançamentos, metas, notas e tarefas serão apagados.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    resetToEmpty();
                    setConfirmWipe(false);
                    setStatusMessage('Todos os registros foram excluídos.');
                  }}
                  className="px-3 py-1 rounded-lg bg-red-600 text-white font-medium"
                >
                  Confirmar exclusão
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  className="px-3 py-1 rounded-lg border border-[#D4DFD8] dark:border-[#2A3A32]"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Histórico de alterações */}
      <div className="rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] p-6">
        <h2 className="text-base font-semibold mb-3">Histórico de alterações</h2>
        <div className="max-h-64 overflow-y-auto divide-y divide-[#E5ECE7] dark:divide-[#223029]">
          {state.auditLogs.map((log) => (
            <div key={log.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
              <div>
                <span className="font-medium text-[#078A5B] dark:text-[#36C98A]">{log.area}</span>
                <span className="mx-2 text-[#93A89C]">·</span>
                <span>{log.description}</span>
              </div>
              <span className="font-mono-num text-[#60756A] dark:text-[#93A89C] shrink-0">
                {formatDateTimeBR(log.timestamp)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <CustomizeValuesModal
        open={customizeValuesOpen}
        onClose={() => setCustomizeValuesOpen(false)}
      />
    </div>
  );
};
