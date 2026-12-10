import { jsPDF } from 'jspdf';
import type { Goal } from '../types/vatira';

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatBRL(value: number, masked = false): string {
  if (masked) return 'R$ •••••';
  const safe = Number.isFinite(value) ? value : 0;
  return brlFormatter.format(safe);
}

export function formatNumberBR(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatDateBR(dateStr: string | Date): string {
  if (!dateStr) return '—';
  if (dateStr instanceof Date) {
    if (Number.isNaN(dateStr.getTime())) return '—';
    const d = String(dateStr.getDate()).padStart(2, '0');
    const m = String(dateStr.getMonth() + 1).padStart(2, '0');
    const y = dateStr.getFullYear();
    return `${d}/${m}/${y}`;
  }
  const isoPart = dateStr.split('T')[0];
  const parts = isoPart.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

export function formatDateTimeBR(isoStr: string): string {
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return isoStr;
  const d = formatDateBR(date);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${d} ${hh}:${mm}`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentMonthISO(): string {
  return todayISO().slice(0, 7);
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export interface GoalMetrics {
  remaining: number;
  progressPct: number;
  estimatedMonthsByPlanned: number | null;
  estimatedCompletionDate: string | null;
  daysUntilDeadline: number;
  requiredPerMonth: number;
  requiredPerWeek: number;
  requiredPerDay: number;
  isOnTrack: boolean;
}

export function computeGoalMetrics(goal: Goal): GoalMetrics {
  const target = Math.max(0, goal.targetAmount);
  const current = Math.max(0, goal.currentAmount);
  const remaining = Math.max(0, target - current);
  const progressPct = target > 0 ? Math.min(100, (current / target) * 100) : 0;

  const estimatedMonthsByPlanned =
    remaining === 0
      ? 0
      : goal.monthlyPlanned > 0
      ? Math.ceil(remaining / goal.monthlyPlanned)
      : null;

  let estimatedCompletionDate: string | null = null;
  if (estimatedMonthsByPlanned !== null) {
    const dt = new Date();
    dt.setMonth(dt.getMonth() + estimatedMonthsByPlanned);
    estimatedCompletionDate = formatDateBR(dt);
  }

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const deadlineDate = new Date(`${goal.deadline}T00:00:00`);
  const diffMs = deadlineDate.getTime() - now.getTime();
  const daysUntilDeadline = Number.isNaN(diffMs) ? 30 : Math.max(1, Math.ceil(diffMs / 86400000));

  const monthsUntilDeadline = Math.max(1, daysUntilDeadline / 30);
  const weeksUntilDeadline = Math.max(1, daysUntilDeadline / 7);

  const requiredPerMonth = remaining / monthsUntilDeadline;
  const requiredPerWeek = remaining / weeksUntilDeadline;
  const requiredPerDay = remaining / daysUntilDeadline;

  const isOnTrack =
    remaining === 0 || (goal.monthlyPlanned > 0 && goal.monthlyPlanned >= requiredPerMonth * 0.98);

  return {
    remaining,
    progressPct,
    estimatedMonthsByPlanned,
    estimatedCompletionDate,
    daysUntilDeadline,
    requiredPerMonth,
    requiredPerWeek,
    requiredPerDay,
    isOnTrack,
  };
}

export function exportCSV(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(';'), ...rows.map((r) => r.map(escapeCell).join(';'))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseCSVRows(text: string): string[][] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];
  const delimiter = lines[0].includes(';') ? ';' : ',';
  return lines.map((line) => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  });
}

export function exportReportPDF(
  title: string,
  subtitle: string,
  sections: Array<{ heading: string; rows: Array<[string, string]> }>,
  aiSummary?: string
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  doc.setFillColor(13, 21, 18);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(54, 201, 138);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('VATIRA', 40, 38);
  doc.setTextColor(232, 240, 235);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`${title} — Vinícius Vilela`, 40, 58);
  doc.setFontSize(9);
  doc.setTextColor(147, 168, 156);
  doc.text(`${subtitle} · Gerado em ${formatDateTimeBR(new Date().toISOString())}`, 40, 74);

  y = 115;
  doc.setTextColor(25, 35, 30);

  if (aiSummary && aiSummary.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Resumo Inteligente (VATIRA IA)', 40, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const wrapped = doc.splitTextToSize(aiSummary.replace(/[#*`]/g, ''), pageWidth - 80);
    doc.text(wrapped, 40, y);
    y += wrapped.length * 13 + 16;
  }

  for (const sec of sections) {
    if (y > 740) {
      doc.addPage();
      y = 48;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(7, 138, 91);
    doc.text(sec.heading, 40, y);
    y += 8;
    doc.setDrawColor(210, 222, 215);
    doc.line(40, y, pageWidth - 40, y);
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(25, 35, 30);
    for (const [label, val] of sec.rows) {
      if (y > 770) {
        doc.addPage();
        y = 48;
      }
      doc.text(label.slice(0, 58), 40, y);
      doc.setFont('helvetica', 'bold');
      doc.text(val, pageWidth - 40, y, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      y += 16;
    }
    y += 12;
  }

  doc.setFontSize(8);
  doc.setTextColor(120, 135, 127);
  doc.text(
    'VATIRA organiza informações inseridas manualmente por Vinícius Vilela. Não é instituição financeira.',
    40,
    812
  );

  doc.save(`vatira_${title.toLowerCase().replace(/\s+/g, '_')}_${todayISO()}.pdf`);
}
