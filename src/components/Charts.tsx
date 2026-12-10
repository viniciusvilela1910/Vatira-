import React, { useState } from 'react';
import { formatBRL, formatNumberBR } from '../utils/formatters';

interface ChartSeriesProps {
  labels: string[];
  values: number[];
  secondaryValues?: number[];
  primaryLabel?: string;
  secondaryLabel?: string;
  unit?: 'R$' | '%' | 'un';
  height?: number;
}

function formatUnit(val: number, unit: 'R$' | '%' | 'un' = 'R$'): string {
  if (unit === 'R$') return formatBRL(val);
  if (unit === '%') return `${formatNumberBR(val, 1)}%`;
  return formatNumberBR(val, 0);
}

export const SimpleBarChart: React.FC<ChartSeriesProps> = ({
  labels,
  values,
  secondaryValues,
  primaryLabel = 'Principal',
  secondaryLabel = 'Comparativo',
  unit = 'R$',
  height = 200,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    1,
    ...values.map((v) => Math.abs(v)),
    ...(secondaryValues ? secondaryValues.map((v) => Math.abs(v)) : [0])
  );

  if (labels.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-xs text-[#60756A] dark:text-[#93A89C]">
        Sem dados suficientes para exibir o gráfico.
      </div>
    );
  }

  return (
    <div className="w-full">
      {secondaryValues && (
        <div className="flex items-center gap-4 mb-3 text-xs text-[#60756A] dark:text-[#93A89C]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#078A5B] dark:bg-[#36C98A]" />
            {primaryLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#93A89C]/50" />
            {secondaryLabel}
          </span>
        </div>
      )}
      <div
        className="relative flex items-end gap-2 pt-6 pb-2 border-b border-[#D9E2DC] dark:border-[#24332C]"
        style={{ height }}
      >
        {labels.map((label, idx) => {
          const v1 = Math.max(0, values[idx] ?? 0);
          const v2 = secondaryValues ? Math.max(0, secondaryValues[idx] ?? 0) : null;
          const h1 = Math.max(4, (v1 / maxVal) * (height - 44));
          const h2 = v2 !== null ? Math.max(4, (v2 / maxVal) * (height - 44)) : null;

          return (
            <div
              key={`${label}_${idx}`}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="flex-1 flex flex-col items-center justify-end h-full relative group min-w-0"
            >
              {hoverIdx === idx && (
                <div className="absolute -top-2 z-10 px-2.5 py-1.5 rounded-lg bg-[#19231E] text-[#E8F0EB] border border-[#2C3E35] text-[11px] whitespace-nowrap shadow-lg pointer-events-none">
                  <div className="font-medium">{label}</div>
                  <div className="font-mono-num text-[#36C98A]">
                    {primaryLabel}: {formatUnit(v1, unit)}
                  </div>
                  {v2 !== null && (
                    <div className="font-mono-num text-[#93A89C]">
                      {secondaryLabel}: {formatUnit(v2, unit)}
                    </div>
                  )}
                </div>
              )}
              <div className="flex items-end justify-center gap-1 w-full px-1">
                <div
                  className="w-full max-w-[26px] rounded-t-md bg-[#078A5B] dark:bg-[#36C98A] transition-opacity group-hover:opacity-90"
                  style={{ height: h1 }}
                />
                {h2 !== null && (
                  <div
                    className="w-full max-w-[26px] rounded-t-md bg-[#93A89C]/45 dark:bg-[#4E6459] transition-opacity group-hover:opacity-90"
                    style={{ height: h2 }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2 pt-2">
        {labels.map((label, idx) => (
          <div
            key={`lbl_${label}_${idx}`}
            className="flex-1 text-center text-[11px] text-[#60756A] dark:text-[#93A89C] truncate"
            title={label}
          >
            {label}
          </div>
        ))}
      </div>
    </div>
  );
};

export const SimpleLineChart: React.FC<{
  labels: string[];
  values: number[];
  secondaryValues?: number[];
  primaryLabel?: string;
  secondaryLabel?: string;
  unit?: 'R$' | '%' | 'un';
  height?: number;
}> = ({
  labels,
  values,
  secondaryValues,
  primaryLabel = 'Projeção',
  secondaryLabel = 'Comparativo',
  unit = 'R$',
  height = 190,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 600;
  const h = height;
  const padX = 18;
  const padY = 20;

  const allVals = [...values, ...(secondaryValues ?? [])];
  const minVal = Math.min(...allVals, 0);
  const maxVal = Math.max(...allVals, 1);
  const span = Math.max(1, maxVal - minVal);

  const getCoords = (arr: number[]) =>
    arr.map((v, i) => {
      const x =
        arr.length === 1
          ? w / 2
          : padX + (i / (arr.length - 1)) * (w - padX * 2);
      const y = h - padY - ((v - minVal) / span) * (h - padY * 2);
      return { x, y, v };
    });

  if (values.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-xs text-[#60756A] dark:text-[#93A89C]">
        Sem dados para traçar a linha.
      </div>
    );
  }

  const pts1 = getCoords(values);
  const path1 = pts1.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area1 = `${path1} L ${pts1[pts1.length - 1].x.toFixed(1)} ${h - padY} L ${pts1[0].x.toFixed(1)} ${h - padY} Z`;

  const pts2 = secondaryValues ? getCoords(secondaryValues) : null;
  const path2 = pts2
    ? pts2.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    : null;

  return (
    <div className="w-full relative">
      {secondaryValues && (
        <div className="flex items-center gap-4 mb-2 text-xs text-[#60756A] dark:text-[#93A89C]">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#36C98A]" />
            {primaryLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#93A89C]" />
            {secondaryLabel}
          </span>
        </div>
      )}
      <div className="relative">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible" style={{ height }}>
          <defs>
            <linearGradient id="vatiraAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#36C98A" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#36C98A" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75].map((ratio) => (
            <line
              key={ratio}
              x1={padX}
              y1={padY + ratio * (h - padY * 2)}
              x2={w - padX}
              y2={padY + ratio * (h - padY * 2)}
              stroke="currentColor"
              className="text-[#D9E2DC] dark:text-[#24332C]"
              strokeDasharray="3 4"
            />
          ))}

          <path d={area1} fill="url(#vatiraAreaGrad)" />
          <path
            d={path1}
            fill="none"
            stroke="#36C98A"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {path2 && (
            <path
              d={path2}
              fill="none"
              stroke="#93A89C"
              strokeWidth="2"
              strokeDasharray="5 4"
              strokeLinecap="round"
            />
          )}

          {pts1.map((p, idx) => (
            <g key={idx}>
              <circle
                cx={p.x}
                cy={p.y}
                r={hoverIdx === idx ? 5 : 3}
                fill="#078A5B"
                stroke="#36C98A"
                strokeWidth="2"
              />
              <rect
                x={p.x - 16}
                y={0}
                width={32}
                height={h}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            </g>
          ))}
        </svg>

        {hoverIdx !== null && pts1[hoverIdx] && (
          <div className="mt-1 flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-[#19231E] text-[#E8F0EB] border border-[#2C3E35]">
            <span className="text-[#93A89C]">{labels[hoverIdx] ?? `Ponto ${hoverIdx + 1}`}</span>
            <div className="flex items-center gap-4 font-mono-num">
              <span className="text-[#36C98A]">
                {primaryLabel}: {formatUnit(pts1[hoverIdx].v, unit)}
              </span>
              {pts2?.[hoverIdx] && (
                <span className="text-[#93A89C]">
                  {secondaryLabel}: {formatUnit(pts2[hoverIdx].v, unit)}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-1.5 text-[11px] text-[#60756A] dark:text-[#93A89C]">
        <span>{labels[0]}</span>
        {labels.length > 2 && <span>{labels[Math.floor(labels.length / 2)]}</span>}
        <span>{labels[labels.length - 1]}</span>
      </div>
    </div>
  );
};
