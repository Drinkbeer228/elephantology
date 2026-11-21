import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyInspection,
  applyReward,
  CALMNESS_STEP_AWAY_THRESHOLD,
  CONDITION_ORDER,
  createClinicSession,
  getCalmnessStatus,
  submitClinicReport,
  type ClinicSessionState,
  type ConditionId,
  type GamePhase,
  type ToolId,
  type ZoneId,
} from './game/clinicEngine';
import { soundEngine } from './game/soundEffects';
import { TitleScreen } from './components/TitleScreen';
import {
  ElephantPaddockCanvas,
  type ActiveTreatEffect,
  type ActiveZonePulse,
} from './components/ElephantPaddockCanvas';
import { DiagnosticToolbelt } from './components/DiagnosticToolbelt';
import { FieldJournalPanel } from './components/FieldJournalPanel';
import { PauseModal, ReportModal } from './components/ClinicModals';
import { FieldClinicCrest, TreatIcon, UtilityIcon } from './components/ToolIcons';

function getInitialQueryOptions(): {
  autostart: boolean;
  pinnedCondition?: ConditionId;
} {
  if (typeof window === 'undefined') return { autostart: false };
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const caseParam = params.get('case');
  let pinnedCondition: ConditionId | undefined;
  if (caseParam !== null) {
    const parsedIdx = Number(caseParam);
    if (!Number.isNaN(parsedIdx) && parsedIdx >= 0 && parsedIdx < CONDITION_ORDER.length) {
      pinnedCondition = CONDITION_ORDER[parsedIdx];
    } else if (CONDITION_ORDER.includes(caseParam as ConditionId)) {
      pinnedCondition = caseParam as ConditionId;
    }
  }
  return { autostart, pinnedCondition };
}

export default function App() {
  const initialQuery = useRef(getInitialQueryOptions());

  const [phase, setPhase] = useState<GamePhase>(
    initialQuery.current.autostart ? 'playing' : 'title'
  );
  const [session, setSession] = useState<ClinicSessionState>(() =>
    createClinicSession({
      caseNumber: 1,
      conditionId: initialQuery.current.pinnedCondition,
    })
  );
  const [muted, setMuted] = useState(false);
  const [steppedAwayCount, setSteppedAwayCount] = useState(0);
  const [activePulse, setActivePulse] = useState<ActiveZonePulse | null>(null);
  const [activeTreat, setActiveTreat] = useState<ActiveTreatEffect | null>(null);
  const [rewardCoolingDown, setRewardCoolingDown] = useState(false);

  const pulseTimerRef = useRef<number | null>(null);
  const treatTimerRef = useRef<number | null>(null);
  const rewardCooldownRef = useRef<number | null>(null);
  const effectSeqRef = useRef(1);

  // Sync game state to document.body.dataset.state for shell integrity & testability
  useEffect(() => {
    const bodyState = phase === 'report' ? 'gameover' : phase;
    document.body.dataset.state = bodyState;
  }, [phase]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
      if (treatTimerRef.current) window.clearTimeout(treatTimerRef.current);
      if (rewardCooldownRef.current) window.clearTimeout(rewardCooldownRef.current);
    };
  }, []);

  const clearTransientEffects = useCallback(() => {
    setActivePulse(null);
    setActiveTreat(null);
    setRewardCoolingDown(false);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    if (treatTimerRef.current) window.clearTimeout(treatTimerRef.current);
    if (rewardCooldownRef.current) window.clearTimeout(rewardCooldownRef.current);
  }, []);

  const handleStartExam = useCallback(() => {
    document.body.dataset.state = 'playing';
    setPhase('playing');
    soundEngine.playToolSelect();
  }, []);

  const handleNewCase = useCallback(() => {
    clearTransientEffects();
    setSteppedAwayCount(0);
    setSession((prev) =>
      createClinicSession({
        caseNumber: prev.caseNumber + 1,
        previousCondition: prev.conditionId,
      })
    );
    document.body.dataset.state = 'playing';
    setPhase('playing');
    soundEngine.playToolSelect();
  }, [clearTransientEffects]);

  const handleReturnTitle = useCallback(() => {
    clearTransientEffects();
    setSteppedAwayCount(0);
    setSession(createClinicSession({ caseNumber: 1 }));
    document.body.dataset.state = 'title';
    setPhase('title');
  }, [clearTransientEffects]);

  const handleSelectTool = useCallback((toolId: ToolId) => {
    setSession((prev) =>
      prev.selectedTool === toolId ? prev : { ...prev, selectedTool: toolId }
    );
    soundEngine.playToolSelect();
  }, []);

  const handleInspectZone = useCallback((zoneId: ZoneId) => {
    const now = Date.now();
    setSession((prev) => {
      const result = applyInspection(prev, zoneId, now);
      if (result.blockedByStress || !result.entry) {
        soundEngine.playStepAway();
        return prev;
      }

      const entry = result.entry;
      soundEngine.playInspection(entry.toolId, entry.severity === 'notable');
      if (result.triggeredStepAway) {
        setSteppedAwayCount((c) => c + 1);
        window.setTimeout(() => soundEngine.playStepAway(), 180);
      }

      const nextId = effectSeqRef.current++;
      setActivePulse({
        id: nextId,
        zoneId: entry.zoneId,
        toolId: entry.toolId,
        measurement: entry.measurement,
        severity: entry.severity,
      });

      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = window.setTimeout(() => {
        setActivePulse((current) => (current?.id === nextId ? null : current));
      }, 1550);

      return result.nextState;
    });
  }, []);

  const handleGiveReward = useCallback(() => {
    if (rewardCoolingDown) return;
    const now = Date.now();
    setRewardCoolingDown(true);

    setSession((prev) => {
      const result = applyReward(prev, now);
      soundEngine.playReward();

      const nextId = effectSeqRef.current++;
      setActiveTreat({
        id: nextId,
        treat: result.treatUsed,
        gain: result.calmnessGain,
      });

      if (treatTimerRef.current) window.clearTimeout(treatTimerRef.current);
      treatTimerRef.current = window.setTimeout(() => {
        setActiveTreat((current) => (current?.id === nextId ? null : current));
      }, 1350);

      return result.nextState;
    });

    if (rewardCooldownRef.current) window.clearTimeout(rewardCooldownRef.current);
    rewardCooldownRef.current = window.setTimeout(() => {
      setRewardCoolingDown(false);
    }, 900);
  }, [rewardCoolingDown]);

  const handleSelectConclusion = useCallback((conditionId: ConditionId) => {
    setSession((prev) => ({ ...prev, selectedConclusion: conditionId }));
    soundEngine.playToolSelect();
  }, []);

  const handleSubmitReport = useCallback(() => {
    setSession((prev) => {
      if (!prev.selectedConclusion) return prev;
      const next = submitClinicReport(prev, prev.selectedConclusion, steppedAwayCount);
      if (next.submittedReport) {
        soundEngine.playReportSubmit(next.submittedReport.isCorrect);
        document.body.dataset.state = 'gameover';
        setPhase('report');
      }
      return next;
    });
  }, [steppedAwayCount]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  // Unified keyboard listener for title start, tool shortcuts, reward, mute, and pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      if (phase === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleStartExam();
        }
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        if (phase === 'playing') {
          setPhase('paused');
        } else if (phase === 'paused') {
          setPhase('playing');
        }
        return;
      }

      if (phase !== 'playing') return;

      const lowerKey = e.key.toLowerCase();
      if (e.code === 'Digit1') {
        handleSelectTool('hands');
      } else if (e.code === 'Digit2') {
        handleSelectTool('thermal');
      } else if (e.code === 'Digit3') {
        handleSelectTool('hoof_pick');
      } else if (e.code === 'Digit4') {
        handleSelectTool('swab');
      } else if (lowerKey === 'п' || e.code === 'KeyG') {
        handleGiveReward();
      } else if (lowerKey === 'з' || e.code === 'KeyM') {
        handleToggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleStartExam, handleSelectTool, handleGiveReward, handleToggleMute]);

  if (phase === 'title') {
    return <TitleScreen onStart={handleStartExam} />;
  }

  const calmnessStatus = getCalmnessStatus(session.calmness, session.elephantSteppedAway);
  const calmnessBarColor =
    calmnessStatus.tone === 'alert'
      ? 'bg-[#B64F3E]'
      : calmnessStatus.tone === 'caution'
        ? 'bg-[#B27528]'
        : 'bg-[#4E7057]';

  const treatLabel =
    session.nextTreat === 'apple' ? 'Поощрить (яблоко)' : 'Поощрить (веточный корм)';

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#F5F2EB] text-[#1E293B] overflow-x-hidden lg:overflow-hidden">
      {/* Compact World-Matched Field Station HUD */}
      <header className="shrink-0 bg-[#FAF8F3] border-b border-[#D8D1C3] px-4 py-2.5 sm:px-6">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Station & Case Identity */}
          <div className="flex items-center gap-3 min-w-0">
            <FieldClinicCrest className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <div className="font-serif text-lg sm:text-xl font-bold leading-tight text-[#1E293B] truncate">
                Полевая клиника · Марго
              </div>
              <div className="text-[11px] text-[#64748B] font-mono tabular-nums truncate">
                Случай № {session.caseNumber} · Азиатский слон
              </div>
            </div>
          </div>

          {/* Calmness & Positive Reinforcement Cluster */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 flex-1 justify-start lg:justify-center max-w-xl">
            <div className="flex-1 min-w-[210px]">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-[#1E293B] whitespace-nowrap">
                  Спокойствие
                </span>
                <span
                  className={`font-mono text-[11px] sm:text-xs font-semibold tabular-nums whitespace-nowrap ${
                    calmnessStatus.tone === 'alert'
                      ? 'text-[#B64F3E]'
                      : calmnessStatus.tone === 'caution'
                        ? 'text-[#8A5616]'
                        : 'text-[#3E5A46]'
                  }`}
                >
                  {session.calmness}% · {calmnessStatus.label}
                </span>
              </div>

              {/* Meter track with 30% threshold indicator */}
              <div
                role="progressbar"
                aria-label="Уровень спокойствия Марго"
                aria-valuenow={session.calmness}
                aria-valuemin={0}
                aria-valuemax={100}
                className="relative mt-1.5 h-2.5 w-full rounded-full bg-[#E6E0D3] overflow-hidden"
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ease-out ${calmnessBarColor}`}
                  style={{ width: `${session.calmness}%` }}
                />
                {/* 30% comfort boundary tick */}
                <div
                  title="Порог комфорта: 30%"
                  className="absolute top-0 bottom-0 w-0.5 bg-[#1E293B]/45"
                  style={{ left: `${CALMNESS_STEP_AWAY_THRESHOLD}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={rewardCoolingDown}
              onClick={(e) => {
                e.currentTarget.blur();
                handleGiveReward();
              }}
              aria-label={`${treatLabel} — восстановить спокойствие Марго`}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs sm:text-[13px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5A46] ${
                session.elephantSteppedAway
                  ? 'bg-[#3E5A46] border-[#3E5A46] text-[#FAF8F3] hover:bg-[#314A38] shadow-xs'
                  : 'bg-[#E5ECE6] border-[#5E7A65] text-[#1E293B] hover:bg-[#D8E5DA]'
              } disabled:opacity-65`}
            >
              <TreatIcon treat={session.nextTreat} className="w-4 h-4 shrink-0" />
              <span>{treatLabel}</span>
            </button>
          </div>

          {/* Compact Utility Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                handleToggleMute();
              }}
              aria-label={muted ? 'Включить звук' : 'Выключить звук'}
              title={muted ? 'Включить звук' : 'Выключить звук'}
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#D8D1C3] bg-[#F5F2EB] text-[#1E293B] hover:border-[#5E7A65] hover:bg-[#FAF8F3] transition-colors cursor-pointer"
            >
              <UtilityIcon kind={muted ? 'sound-off' : 'sound-on'} className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                handleNewCase();
              }}
              aria-label="Начать новый случай"
              title="Начать новый случай"
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#D8D1C3] bg-[#F5F2EB] text-[#1E293B] hover:border-[#5E7A65] hover:bg-[#FAF8F3] transition-colors cursor-pointer"
            >
              <UtilityIcon kind="restart" className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setPhase('paused');
              }}
              aria-label="Пауза"
              title="Пауза"
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#D8D1C3] bg-[#F5F2EB] text-[#1E293B] hover:border-[#5E7A65] hover:bg-[#FAF8F3] transition-colors cursor-pointer"
            >
              <UtilityIcon kind="pause" className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Inspection Workspace: Paddock Canvas + Field Journal */}
      <main className="flex-1 min-h-0 px-4 py-3 sm:px-6 sm:py-4">
        <div className="max-w-[1400px] mx-auto h-full grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-8 min-h-0 flex flex-col">
            <ElephantPaddockCanvas
              session={session}
              activePulse={activePulse}
              activeTreat={activeTreat}
              onInspectZone={handleInspectZone}
              onGiveReward={handleGiveReward}
              rewardCoolingDown={rewardCoolingDown}
            />
          </div>
          <div className="lg:col-span-4 min-h-0 flex flex-col">
            <FieldJournalPanel
              session={session}
              onSelectConclusion={handleSelectConclusion}
              onSubmitReport={handleSubmitReport}
            />
          </div>
        </div>
      </main>

      {/* Bottom Diagnostic Toolbelt Dock */}
      <DiagnosticToolbelt
        selectedTool={session.selectedTool}
        disabled={session.elephantSteppedAway}
        onSelectTool={handleSelectTool}
      />

      {/* Modals */}
      {phase === 'paused' && (
        <PauseModal
          caseNumber={session.caseNumber}
          zonesChecked={session.inspectedZones.length}
          calmness={session.calmness}
          onResume={() => setPhase('playing')}
          onNewCase={handleNewCase}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {phase === 'report' && session.submittedReport && (
        <ReportModal
          caseNumber={session.caseNumber}
          report={session.submittedReport}
          onNewCase={handleNewCase}
          onReturnTitle={handleReturnTitle}
        />
      )}
    </div>
  );
}
