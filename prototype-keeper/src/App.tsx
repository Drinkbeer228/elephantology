import { useEffect, useRef, useState } from 'react';
import { LOOP_WAYPOINTS, getZoneNameAt } from './sim/facility';
import type { ItemKind, State } from './sim/types';
import { WorldController } from './world/controller';
import type { KeeperProgress } from './world/storage';

function itemLabel(held: ItemKind | null, forkLoad: number): string {
  if (!held) return 'Руки свободны';
  if (held === 'targetStick') return 'Таргет';
  if (held === 'pitchfork') return forkLoad > 0 ? 'Вилы (с навозом)' : 'Вилы';
  return 'Тачка';
}

function resetStageHint(stage: State['lead']['resetStage']): string | null {
  switch (stage) {
    case 'need_stand':
      return 'Красная зона: нажать R («Стоять»)';
    case 'need_diagonal_step':
      return 'Отход по диагонали в сторону от плеча';
    case 'sensory_pause':
      return 'Пауза на месте — уши и дыхание успокаиваются';
    case 'need_target_touch':
      return 'Таргет на месте: касание шара и мост Q';
    default:
      return null;
  }
}

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<WorldController | null>(null);
  const [snap, setSnap] = useState<{ state: State; progress: KeeperProgress } | null>(null);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    const ctrl = new WorldController();
    controllerRef.current = ctrl;
    const unsub = ctrl.subscribe((state, progress) => {
      setSnap({ state, progress });
    });
    ctrl.mount(host);
    return () => {
      unsub();
      ctrl.destroy();
      controllerRef.current = null;
    };
  }, []);

  const press = (action: string) => {
    controllerRef.current?.press(action);
  };

  const state = snap?.state ?? null;
  const progress = snap?.progress ?? null;
  const zoneName = state ? getZoneNameAt(state.player) : 'Слоновник';
  const currentWp =
    state && state.lead.phase === 'leading' && state.lead.waypointIndex < LOOP_WAYPOINTS.length
      ? LOOP_WAYPOINTS[state.lead.waypointIndex]
      : null;
  const resetText = state ? resetStageHint(state.lead.resetStage) : null;
  const showHint = state && state.hintText && state.t <= state.hintUntil;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#E8E4DA] text-[#2C302E]">
      {/* Игровое поле Phaser 3.90 */}
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {/* Ненавязчивый интерфейс поверх сцены */}
      {state && (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-4">
          {/* Верхняя панель: локация, шаг круга, инвентарь и переключение полоски */}
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border-2 border-[#2C302E] bg-[#F4F1EA]/95 px-4 py-2 text-sm shadow-[0_2px_0_#2C302E]">
              <span className="font-bold tracking-tight text-[#A96B3B] whitespace-nowrap">
                Слоновник
              </span>
              <span aria-hidden="true" className="text-[#2C302E]/40">
                ·
              </span>
              <span className="font-medium whitespace-nowrap">{zoneName}</span>
              <span aria-hidden="true" className="text-[#2C302E]/40">
                ·
              </span>
              <span className="whitespace-nowrap">
                {itemLabel(state.player.held, state.player.forkLoad)}
              </span>
              <span aria-hidden="true" className="text-[#2C302E]/40">
                ·
              </span>
              <span className="tabular-nums whitespace-nowrap">
                Сумка: <strong>{state.player.pouch}</strong>
              </span>
              {state.lead.phase === 'leading' && (
                <>
                  <span aria-hidden="true" className="text-[#2C302E]/40">
                    ·
                  </span>
                  <span className="tabular-nums font-medium text-[#2E5A44] whitespace-nowrap">
                    Круг: {state.lead.waypointIndex}/{LOOP_WAYPOINTS.length}
                    {currentWp ? ` (${currentWp.label})` : ''}
                  </span>
                </>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => press('toggle_bar')}
                className="min-h-[40px] cursor-pointer rounded-lg border-2 border-[#2C302E] bg-[#F4F1EA] px-3 py-1.5 text-xs font-semibold text-[#2C302E] shadow-[0_2px_0_#2C302E] transition-transform active:translate-y-[1px] whitespace-nowrap"
              >
                Полоска над Одри: {state.showCalmBar ? 'вкл' : 'выкл'}
              </button>
              <button
                type="button"
                onClick={() => press('restart')}
                className="min-h-[40px] cursor-pointer rounded-lg border-2 border-[#2C302E] bg-[#F4F1EA] px-3 py-1.5 text-xs font-semibold text-[#2C302E] shadow-[0_2px_0_#2C302E] transition-transform active:translate-y-[1px] whitespace-nowrap"
              >
                Начать заново
              </button>
            </div>
          </header>

          {/* Нижняя зона: реплика Таранина и рабочие клавиши (удобно и на телефоне) */}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex max-w-xl flex-col gap-2">
              {resetText && (
                <div className="pointer-events-auto rounded-lg border-2 border-[#2C302E] bg-[#C86D51] px-4 py-2 text-sm font-semibold text-[#F4F1EA] shadow-[0_2px_0_#2C302E]">
                  {resetText}
                </div>
              )}

              {state.lead.mugging.active && (
                <div className="pointer-events-auto rounded-lg border-2 border-[#2C302E] bg-[#A96B3B] px-4 py-2 text-sm font-semibold text-[#F4F1EA] shadow-[0_2px_0_#2C302E]">
                  {state.lead.mugging.returnedToTarget
                    ? 'Хобот вернулся на шар таргета — можно дать мост Q'
                    : 'Теснит плечом к сумке — замереть и не нажимать Q до возврата на шар'}
                </div>
              )}

              {showHint && (
                <div className="pointer-events-auto rounded-lg border-2 border-[#2C302E] bg-[#F4F1EA]/95 px-4 py-2.5 text-sm leading-snug text-[#2C302E] shadow-[0_2px_0_#2C302E]">
                  {state.hintText}
                </div>
              )}

              <div className="text-xs text-[#2C302E]/75 bg-[#F4F1EA]/80 px-3 py-1 rounded border border-[#2C302E]/25 self-start">
                Ход: WASD / стрелки или касание · Бег: Shift · Одри читается по ушам, хоботу и хвосту
              </div>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => press('interact')}
                className="min-h-[44px] cursor-pointer rounded-lg border-2 border-[#2C302E] bg-[#F4F1EA] px-3.5 py-2 text-sm font-semibold text-[#2C302E] shadow-[0_2px_0_#2C302E] transition-transform active:translate-y-[1px] whitespace-nowrap"
              >
                Предмет / Ворота{' '}
                <span className="ml-1 rounded border border-[#2C302E]/50 px-1.5 py-0.5 text-xs">
                  E
                </span>
              </button>
              <button
                type="button"
                onClick={() => press('bridge')}
                className="min-h-[44px] cursor-pointer rounded-lg border-2 border-[#2C302E] bg-[#2E5A44] px-3.5 py-2 text-sm font-semibold text-[#F4F1EA] shadow-[0_2px_0_#2C302E] transition-transform active:translate-y-[1px] whitespace-nowrap"
              >
                Хорошо!{' '}
                <span className="ml-1 rounded border border-[#F4F1EA]/60 px-1.5 py-0.5 text-xs">
                  Q
                </span>
              </button>
              <button
                type="button"
                onClick={() => press('stand')}
                className="min-h-[44px] cursor-pointer rounded-lg border-2 border-[#2C302E] bg-[#A96B3B] px-3.5 py-2 text-sm font-semibold text-[#F4F1EA] shadow-[0_2px_0_#2C302E] transition-transform active:translate-y-[1px] whitespace-nowrap"
              >
                Стоять{' '}
                <span className="ml-1 rounded border border-[#F4F1EA]/60 px-1.5 py-0.5 text-xs">
                  R
                </span>
              </button>
              <button
                type="button"
                onClick={() => press('call')}
                className="min-h-[44px] cursor-pointer rounded-lg border-2 border-[#2C302E] bg-[#F4F1EA] px-3.5 py-2 text-sm font-semibold text-[#2C302E] shadow-[0_2px_0_#2C302E] transition-transform active:translate-y-[1px] whitespace-nowrap"
              >
                Оклик{' '}
                <span className="ml-1 rounded border border-[#2C302E]/50 px-1.5 py-0.5 text-xs">
                  F
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Короткий итог после прохождения малого круга */}
      {state && state.lead.phase === 'done' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#2C302E]/45 p-4">
          <div className="w-full max-w-md rounded-xl border-2 border-[#2C302E] bg-[#F4F1EA] p-6 shadow-[0_4px_0_#2C302E]">
            <h2 className="text-xl font-bold text-[#2C302E]">Итог учебного круга</h2>
            <p className="mt-1 text-sm text-[#2C302E]/75">
              Проводка Одри завершена спокойно. Короткий разбор работы с подкреплением:
            </p>

            <dl className="mt-4 space-y-2.5 border-y border-[#2C302E]/15 py-4 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#2C302E]/80">Мосты вовремя</dt>
                <dd className="font-bold tabular-nums text-[#2E5A44]">
                  {state.lead.timelyBridges}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#2C302E]/80">Мосты невпопад</dt>
                <dd className="font-bold tabular-nums text-[#C86D51]">
                  {state.lead.mistimedBridges}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#2C302E]/80">Красная зона и выход</dt>
                <dd className="font-semibold text-right">
                  {state.lead.redZoneCount === 0
                    ? 'Не было'
                    : `Была (${state.lead.redZoneCount}), сброс через базу: ${state.lead.redRecoveries}`}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#2C302E]/80">Попрошайничество у сумки</dt>
                <dd className="font-semibold text-right">
                  {state.lead.muggingCount === 0
                    ? 'Не возникало'
                    : `Случаев: ${state.lead.muggingCount}, возврат на шар: ${state.lead.muggingHandled}`}
                </dd>
              </div>
              {state.lead.extraTreats > 0 && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#2C302E]/80">Добавка из ведра Таранина</dt>
                  <dd className="font-semibold tabular-nums">+{state.lead.extraTreats}</dd>
                </div>
              )}
              {progress && (
                <div className="flex items-center justify-between gap-4 pt-1 text-xs text-[#2C302E]/70">
                  <dt>Всего пройдено кругов в журнале</dt>
                  <dd className="tabular-nums font-semibold">{progress.completedLoops}</dd>
                </div>
              )}
            </dl>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => press('restart')}
                className="min-h-[44px] cursor-pointer rounded-lg border-2 border-[#2C302E] bg-[#2E5A44] px-5 py-2 text-sm font-semibold text-[#F4F1EA] shadow-[0_2px_0_#2C302E] transition-transform active:translate-y-[1px]"
              >
                Пройти ещё круг
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
