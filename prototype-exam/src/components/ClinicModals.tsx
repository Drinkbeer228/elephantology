import React from 'react';
import {
  CONDITIONS,
  type ReportEvaluation,
} from '../game/clinicEngine';
import { FieldClinicCrest } from './ToolIcons';

interface PauseModalProps {
  caseNumber: number;
  zonesChecked: number;
  calmness: number;
  onResume: () => void;
  onNewCase: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  caseNumber,
  zonesChecked,
  calmness,
  onResume,
  onNewCase,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/45 p-4"
    >
      <div className="w-full max-w-md bg-[#FAF8F3] border border-[#D8D1C3] rounded-xl p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <FieldClinicCrest className="w-10 h-10 shrink-0" />
          <div>
            <h2 id="pause-modal-title" className="font-serif text-2xl font-bold text-[#1E293B]">
              Пауза осмотра
            </h2>
            <p className="text-xs text-[#64748B] font-mono tabular-nums">
              Случай № {caseNumber} · Марго отдыхает в загоне
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 py-3 border-y border-[#E5DFD2] text-center">
          <div>
            <div className="text-xs text-[#64748B]">Осмотрено зон</div>
            <div className="font-mono text-xl font-semibold text-[#1E293B] tabular-nums mt-0.5">
              {zonesChecked} / 5
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Спокойствие</div>
            <div className="font-mono text-xl font-semibold text-[#3E5A46] tabular-nums mt-0.5">
              {calmness}%
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 px-4 rounded-lg bg-[#3E5A46] text-[#FAF8F3] text-sm font-semibold hover:bg-[#314A38] transition-colors cursor-pointer whitespace-nowrap"
          >
            Продолжить осмотр
          </button>
          <button
            type="button"
            onClick={onNewCase}
            className="w-full py-2.5 px-4 rounded-lg bg-[#F5F2EB] border border-[#D8D1C3] text-[#1E293B] text-sm font-semibold hover:border-[#5E7A65] transition-colors cursor-pointer whitespace-nowrap"
          >
            Начать новый случай
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2 px-4 rounded-lg text-[#475569] text-sm font-medium hover:text-[#1E293B] transition-colors cursor-pointer whitespace-nowrap"
          >
            На главный экран
          </button>
        </div>
      </div>
    </div>
  );
}

interface ReportModalProps {
  caseNumber: number;
  report: ReportEvaluation;
  onNewCase: () => void;
  onReturnTitle: () => void;
}

export function ReportModal({
  caseNumber,
  report,
  onNewCase,
  onReturnTitle,
}: ReportModalProps) {
  const actual = CONDITIONS[report.actualConditionId];
  const chosen = CONDITIONS[report.chosenConditionId];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/50 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg bg-[#FAF8F3] border border-[#D8D1C3] rounded-xl p-6 shadow-xl my-auto">
        {/* Field Report Stamp Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#D8D1C3] pb-4">
          <div className="flex items-center gap-3">
            <FieldClinicCrest className="w-11 h-11 shrink-0" />
            <div>
              <div className="text-xs font-mono text-[#64748B] tabular-nums">
                Лист осмотра · Случай № {caseNumber}
              </div>
              <h2 id="report-modal-title" className="font-serif text-2xl font-bold text-[#1E293B] mt-0.5">
                {report.isCorrect ? 'Заключение подтверждено' : 'Требуется уточнение'}
              </h2>
            </div>
          </div>

          <div
            className={`shrink-0 px-2.5 py-1 border rounded text-xs font-mono font-semibold tabular-nums ${
              report.isCorrect
                ? 'border-[#3E5A46] text-[#3E5A46] bg-[#E5ECE6]/60'
                : 'border-[#B27528] text-[#8A5616] bg-[#F5ECD9]/70'
            }`}
          >
            {report.protocolScore}/100
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-3 gap-3 py-3.5 border-b border-[#E5DFD2] text-center">
          <div>
            <div className="text-[11px] text-[#64748B]">Спокойствие</div>
            <div className="font-mono text-lg font-semibold text-[#1E293B] tabular-nums mt-0.5">
              {report.finalCalmness}%
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#64748B]">Проверено зон</div>
            <div className="font-mono text-lg font-semibold text-[#1E293B] tabular-nums mt-0.5">
              {report.zonesInspectedCount}/5
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#64748B]">Поощрений</div>
            <div className="font-mono text-lg font-semibold text-[#1E293B] tabular-nums mt-0.5">
              {report.rewardsGiven}
            </div>
          </div>
        </div>

        {/* Clinical Summary */}
        <div className="mt-4 space-y-3 text-sm">
          <div>
            <div className="text-xs text-[#64748B]">Состояние Марго по данным эколаборатории</div>
            <div className="font-semibold text-[#1E293B] mt-0.5">{actual.title}</div>
          </div>

          {!report.isCorrect && (
            <div className="text-xs text-[#8A5616] bg-[#F5ECD9]/60 border border-[#DFC79A] rounded-lg px-3 py-2">
              Ваш выбор: <span className="font-semibold">{chosen.title}</span>. Обратите внимание на ключевой признак при следующем осмотре.
            </div>
          )}

          <div>
            <div className="text-xs text-[#64748B]">Полевые данные</div>
            <p className="text-[13px] text-[#334155] leading-relaxed mt-0.5">
              {actual.clinicalExplanation}
            </p>
          </div>

          <div className="pt-2 border-t border-[#E5DFD2]">
            <div className="text-xs text-[#3E5A46] font-semibold">Рекомендации по уходу</div>
            <p className="text-[13px] text-[#334155] leading-relaxed mt-0.5">
              {actual.careRecommendation}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onNewCase}
            className="flex-1 py-2.5 px-4 rounded-lg bg-[#3E5A46] text-[#FAF8F3] text-sm font-semibold hover:bg-[#314A38] transition-colors cursor-pointer whitespace-nowrap"
          >
            Новый осмотр
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="py-2.5 px-4 rounded-lg bg-[#F5F2EB] border border-[#D8D1C3] text-[#1E293B] text-sm font-medium hover:border-[#5E7A65] transition-colors cursor-pointer whitespace-nowrap"
          >
            На главный экран
          </button>
        </div>
      </div>
    </div>
  );
}
