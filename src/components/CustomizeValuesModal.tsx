import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { useVatira } from '../context/VatiraContext';
import type { FinanceOverrides } from '../types/vatira';
import { formatBRL } from '../utils/formatters';

interface CustomizeValuesModalProps {
  open: boolean;
  onClose: () => void;
}

type FieldKey = keyof FinanceOverrides;

function formatInputNumber(value: number): string {
  return value.toFixed(2).replace('.', ',');
}

function parseInputNumber(raw: string, allowNegative = false): number | null {
  const cleaned = raw.replace(/[R$\s]/g, '').trim();
  if (!cleaned) return null;
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else {
    normalized = cleaned.replace(',', '.');
  }
  const num = Number(normalized);
  if (!Number.isFinite(num)) return null;
  if (!allowNegative && num < 0) return null;
  return Math.round(num * 100) / 100;
}

export const CustomizeValuesModal: React.FC<CustomizeValuesModalProps> = ({ open, onClose }) => {
  const { state, updateState, computedFinance, autoComputedFinance } = useVatira();

  const [values, setValues] = useState<Record<FieldKey, string>>({
    totalRegisteredBalance: '',
    monthlyIncome: '',
    monthlyExpenses: '',
    reservedAmount: '',
    availableCash: '',
  });
  const [incomeGoal, setIncomeGoal] = useState('');
  const [manualFlags, setManualFlags] = useState<Record<FieldKey, boolean>>({
    totalRegisteredBalance: false,
    monthlyIncome: false,
    monthlyExpenses: false,
    reservedAmount: false,
    availableCash: false,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const ov = state.financeOverrides ?? {};
    setValues({
      totalRegisteredBalance: formatInputNumber(computedFinance.totalRegisteredBalance),
      monthlyIncome: formatInputNumber(computedFinance.monthlyIncome),
      monthlyExpenses: formatInputNumber(computedFinance.monthlyExpenses),
      reservedAmount: formatInputNumber(computedFinance.reservedAmount),
      availableCash: formatInputNumber(computedFinance.availableCash),
    });
    setIncomeGoal(formatInputNumber(state.incomeGoalMonthly));
    setManualFlags({
      totalRegisteredBalance: ov.totalRegisteredBalance !== undefined,
      monthlyIncome: ov.monthlyIncome !== undefined,
      monthlyExpenses: ov.monthlyExpenses !== undefined,
      reservedAmount: ov.reservedAmount !== undefined,
      availableCash: ov.availableCash !== undefined,
    });
    setErrorMsg(null);
  }, [open, state.financeOverrides, state.incomeGoalMonthly, computedFinance]);

  if (!open) return null;

  const fields: Array<{
    key: FieldKey;
    label: string;
    autoValue: number;
    allowNegative?: boolean;
  }> = [
    {
      key: 'totalRegisteredBalance',
      label: 'Valor total registrado (R$)',
      autoValue: autoComputedFinance.totalRegisteredBalance,
    },
    {
      key: 'monthlyIncome',
      label: 'Renda mensal registrada (R$)',
      autoValue: autoComputedFinance.monthlyIncome,
    },
    {
      key: 'monthlyExpenses',
      label: 'Despesas do mês (R$)',
      autoValue: autoComputedFinance.monthlyExpenses,
    },
    {
      key: 'reservedAmount',
      label: 'Valor reservado (R$)',
      autoValue: autoComputedFinance.reservedAmount,
    },
    {
      key: 'availableCash',
      label: 'Dinheiro disponível (R$)',
      autoValue: autoComputedFinance.availableCash,
      allowNegative: true,
    },
  ];

  const handleFieldChange = (key: FieldKey, nextRaw: string) => {
    setValues((prev) => ({ ...prev, [key]: nextRaw }));
    setManualFlags((prev) => ({ ...prev, [key]: true }));
    setErrorMsg(null);
  };

  const resetSingleField = (key: FieldKey, autoVal: number) => {
    setValues((prev) => ({ ...prev, [key]: formatInputNumber(autoVal) }));
    setManualFlags((prev) => ({ ...prev, [key]: false }));
  };

  const handleResetAllAuto = () => {
    updateState(
      (prev) => ({
        ...prev,
        financeOverrides: {},
      }),
      'Início · Valores',
      'Valores do painel restaurados para o cálculo automático.'
    );
    onClose();
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    const nextOverrides: FinanceOverrides = {};
    let nextReservedAmount = state.reservedAmount;

    for (const f of fields) {
      if (manualFlags[f.key]) {
        const parsed = parseInputNumber(values[f.key], f.allowNegative);
        if (parsed === null) {
          setErrorMsg(`Informe um valor numérico válido para "${f.label}".`);
          return;
        }
        if (f.key === 'reservedAmount') {
          nextReservedAmount = parsed;
        } else {
          nextOverrides[f.key] = parsed;
        }
      }
    }

    const parsedGoal = parseInputNumber(incomeGoal, false);
    if (parsedGoal === null) {
      setErrorMsg('Informe um valor válido para a meta de renda mensal.');
      return;
    }

    updateState(
      (prev) => ({
        ...prev,
        reservedAmount: nextReservedAmount,
        incomeGoalMonthly: parsedGoal,
        financeOverrides: nextOverrides,
      }),
      'Início · Valores',
      'Valores personalizados atualizados manualmente pelo usuário.'
    );
    onClose();
  };

  const hasAnyOverride =
    manualFlags.totalRegisteredBalance ||
    manualFlags.monthlyIncome ||
    manualFlags.monthlyExpenses ||
    manualFlags.availableCash;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E5ECE7] dark:border-[#24332C] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#111A15] dark:text-[#E8F0EB]">
              Personalizar valores
            </h2>
            <p className="text-xs text-[#60756A] dark:text-[#93A89C] mt-0.5">
              Edite diretamente os valores exibidos no painel ou mantenha o cálculo automático
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#60756A] dark:text-[#93A89C] hover:bg-black/5 dark:hover:bg-white/5"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-500">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.map((f) => {
              const isManual = manualFlags[f.key];
              return (
                <div key={f.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-medium text-[#111A15] dark:text-[#E8F0EB]">
                      {f.label}
                    </label>
                    {isManual && f.key !== 'reservedAmount' && (
                      <button
                        type="button"
                        onClick={() => resetSingleField(f.key, f.autoValue)}
                        className="text-[11px] text-[#078A5B] dark:text-[#36C98A] hover:underline whitespace-nowrap"
                      >
                        Usar automático
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={values[f.key]}
                    onChange={(e) => handleFieldChange(f.key, e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num text-[#111A15] dark:text-[#E8F0EB] focus:outline-none focus:border-[#078A5B]"
                  />
                  <div className="text-[11px] text-[#60756A] dark:text-[#93A89C]">
                    {f.key === 'reservedAmount'
                      ? 'Sincronizado com sua reserva em Orçamento'
                      : isManual
                        ? `Personalizado · Automático: ${formatBRL(f.autoValue)}`
                        : `Automático: ${formatBRL(f.autoValue)}`}
                  </div>
                </div>
              );
            })}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#111A15] dark:text-[#E8F0EB]">
                Meta de renda mensal (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={incomeGoal}
                onChange={(e) => {
                  setIncomeGoal(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-sm font-mono-num text-[#111A15] dark:text-[#E8F0EB] focus:outline-none focus:border-[#078A5B]"
              />
              <div className="text-[11px] text-[#60756A] dark:text-[#93A89C]">
                Referência exibida em Financeiro e Relatórios
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5ECE7] dark:border-[#24332C] flex flex-wrap items-center justify-between gap-3">
            {hasAnyOverride ? (
              <button
                type="button"
                onClick={handleResetAllAuto}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium text-[#455A4F] dark:text-[#C5D4CB] hover:bg-black/5 dark:hover:bg-white/5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar automático
              </button>
            ) : (
              <span className="text-xs text-[#60756A] dark:text-[#93A89C]">
                Valores em modo automático
              </span>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium text-[#455A4F] dark:text-[#C5D4CB] hover:bg-black/5 dark:hover:bg-white/5"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
              >
                Salvar valores
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
