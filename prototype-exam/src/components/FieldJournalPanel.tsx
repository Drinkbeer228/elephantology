import React from 'react';
import {
  CONDITIONS,
  getProtocolReadiness,
  getToolMeta,
  getZoneMeta,
  type ClinicSessionState,
  type ConditionId,
} from '../game/clinicEngine';

interface FieldJournalPanelProps {
  session: ClinicSessionState;
  onSelectConclusion: (conditionId: ConditionId) => void;
  onSubmitReport: () => void;
}

export function FieldJournalPanel({
  session,
  onSelectConclusion,
  onSubmitReport,
}: FieldJournalPanelProps) {
  const readiness = getProtocolReadiness(session);
  const latest = session.inspections[0] ?? null;

  return (
    <aside
      aria-label="Полевой журнал осмотра"
      className="flex flex-col bg-[#FAF8F3] border border-[#D8D1C3] rounded-xl overflow-hidden h-full"
    >
      {/* Journal Header */}
      <div className="px-5 pt-4 pb-3 border-b border-[#D8D1C3]">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-serif text-xl font-bold text-[#1E293B] tracking-tight">
            Полевой журнал
          </h2>
          <span className="font-mono text-xs text-[#64748B] tabular-nums">
            Записей: {session.inspections.length}
          </span>
        </div>

        {/* Quiet inline protocol checklist */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-[#475569]">
          <span className={readiness.contactEstablished ? 'text-[#3E5A46] font-medium' : ''}>
            {readiness.contactEstablished ? '✓' : '1.'} Контакт
          </span>
          <span aria-hidden="true" className="text-[#B7AFA0]">·</span>
          <span className={readiness.diagnosticCheckDone ? 'text-[#3E5A46] font-medium' : ''}>
            {readiness.diagnosticCheckDone ? '✓' : '2.'} Замеры
          </span>
          <span aria-hidden="true" className="text-[#B7AFA0]">·</span>
          <span className={readiness.readyForConclusion ? 'text-[#3E5A46] font-medium' : ''}>
            {readiness.readyForConclusion ? '✓' : '3.'} Лист осмотра
          </span>
        </div>
      </div>

      {/* Latest Finding / Guidance */}
      <div className="px-5 py-3.5 border-b border-[#D8D1C3] bg-[#F5F2EB]/60">
        {latest ? (
          <div>
            <div className="flex items-baseline justify-between gap-2 text-xs text-[#64748B]">
              <span className="font-medium text-[#1E293B]">
                {getZoneMeta(latest.zoneId).name}
              </span>
              <span className="font-mono tabular-nums text-[11px]">
                {getToolMeta(latest.toolId).shortName}
              </span>
            </div>

            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span
                className={`font-mono text-sm font-semibold tabular-nums ${
                  latest.severity === 'notable'
                    ? 'text-[#B27528]'
                    : latest.severity === 'unsuitable'
                      ? 'text-[#B64F3E]'
                      : 'text-[#3E5A46]'
                }`}
              >
                {latest.measurement}
              </span>
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                {latest.calmnessDelta >= 0 ? `+${latest.calmnessDelta}%` : `${latest.calmnessDelta}%`} спокойствия
              </span>
            </div>

            <p className="mt-1.5 text-[13px] leading-relaxed text-[#334155]">
              {latest.note}
            </p>

            {latest.wasRushed && (
              <p className="mt-1.5 text-xs text-[#B64F3E]">
                Слишком быстрый темп осмотра насторожил Марго — делайте короткую паузу между действиями.
              </p>
            )}
          </div>
        ) : (
          <div className="py-1">
            <p className="text-[13px] leading-relaxed text-[#475569]">
              Выберите инструмент на нижней панели и нажмите на любую из пяти анатомических зон Марго. Начните с мягкого осмотра глазами и руками, чтобы укрепить доверие.
            </p>
          </div>
        )}
      </div>

      {/* Scrollable Observation Log */}
      <div className="px-5 py-3 border-b border-[#D8D1C3] flex-1 min-h-[96px] max-h-[180px] lg:max-h-none overflow-y-auto">
        <div className="text-xs font-semibold text-[#475569] mb-2">
          Наблюдения эколаборатории
        </div>

        {session.inspections.length === 0 ? (
          <p className="text-xs text-[#64748B] italic">
            Записей пока нет. Результаты замеров появятся здесь по мере осмотра.
          </p>
        ) : (
          <ul className="divide-y divide-[#E7E1D5]">
            {session.inspections.map((entry) => (
              <li key={entry.id} className="py-2 first:pt-0 last:pb-0">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[#1E293B] truncate">
                    <span className="font-mono text-[10px] text-[#94A3B8] mr-1.5 tabular-nums">
                      №{entry.stepNumber}
                    </span>
                    {getZoneMeta(entry.zoneId).name}
                    <span className="text-[#64748B] font-normal">
                      {' · '}
                      {getToolMeta(entry.toolId).shortName}
                    </span>
                  </span>
                  <span
                    className={`font-mono text-[11px] font-medium tabular-nums shrink-0 ${
                      entry.severity === 'notable'
                        ? 'text-[#B27528]'
                        : entry.severity === 'unsuitable'
                          ? 'text-[#B64F3E]'
                          : 'text-[#3E5A46]'
                    }`}
                  >
                    {entry.measurement}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Clinical Conclusion Cards & Submit */}
      <div className="px-5 py-3.5 bg-[#FAF8F3]">
        <div className="flex items-baseline justify-between gap-2 mb-1.5">
          <h3 className="font-serif text-lg font-bold text-[#1E293B]">
            Лист осмотра
          </h3>
          <span
            className={`text-xs font-medium ${
              readiness.readyForConclusion ? 'text-[#3E5A46]' : 'text-[#64748B]'
            }`}
          >
            {readiness.readyForConclusion ? 'Готов к заполнению' : 'Сбор данных'}
          </span>
        </div>

        <p className="text-xs text-[#475569] mb-2.5 leading-snug">
          {readiness.hintText}
        </p>

        <div
          role="radiogroup"
          aria-label="Варианты клинического заключения"
          className="space-y-2"
        >
          {session.conclusionOptions.map((optionId) => {
            const cond = CONDITIONS[optionId];
            const isSelected = session.selectedConclusion === optionId;
            return (
              <button
                key={optionId}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={!readiness.readyForConclusion}
                onClick={() => onSelectConclusion(optionId)}
                className={`w-full text-left px-3 py-2 rounded-lg border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5A46] ${
                  !readiness.readyForConclusion
                    ? 'bg-[#F5F2EB]/60 border-[#E4DDD0] text-[#94A3B8] cursor-not-allowed'
                    : isSelected
                      ? 'bg-[#E5ECE6] border-[#3E5A46] text-[#1E293B] cursor-pointer'
                      : 'bg-[#F5F2EB] border-[#D8D1C3] text-[#1E293B] hover:border-[#5E7A65] cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-1 w-3.5 h-3.5 rounded-full border shrink-0 flex items-center justify-center ${
                      isSelected
                        ? 'border-[#3E5A46] bg-[#3E5A46]'
                        : 'border-[#94A3B8] bg-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#FAF8F3]" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold leading-snug">
                      {cond.title}
                    </div>
                    <div className="text-[11px] text-[#475569] leading-snug mt-0.5">
                      {cond.shortSummary}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={!readiness.readyForConclusion || !session.selectedConclusion}
          onClick={onSubmitReport}
          className={`mt-3 w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5A46] ${
            readiness.readyForConclusion && session.selectedConclusion
              ? 'bg-[#3E5A46] text-[#FAF8F3] hover:bg-[#314A38] cursor-pointer shadow-xs'
              : 'bg-[#E3DDD0] text-[#7D8590] cursor-not-allowed'
          }`}
        >
          Сдать лист осмотра
        </button>
      </div>
    </aside>
  );
}
