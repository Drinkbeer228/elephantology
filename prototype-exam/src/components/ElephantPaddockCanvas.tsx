import React from 'react';
import {
  getToolMeta,
  ZONES,
  type ClinicSessionState,
  type InspectionLogEntry,
  type ToolId,
  type TreatType,
  type ZoneId,
} from '../game/clinicEngine';
import { TreatIcon } from './ToolIcons';

export interface ActiveZonePulse {
  id: number;
  zoneId: ZoneId;
  toolId: ToolId;
  measurement: string;
  severity: 'normal' | 'notable' | 'unsuitable';
}

export interface ActiveTreatEffect {
  id: number;
  treat: TreatType;
  gain: number;
}

interface ElephantPaddockCanvasProps {
  session: ClinicSessionState;
  activePulse: ActiveZonePulse | null;
  activeTreat: ActiveTreatEffect | null;
  onInspectZone: (zoneId: ZoneId) => void;
  onGiveReward: () => void;
  rewardCoolingDown: boolean;
}

interface HotspotConfig {
  id: ZoneId;
  x: number; // in 860x500 SVG coords
  y: number;
  mobileShortName: string;
  labelAlign: 'top' | 'bottom' | 'left' | 'right';
  mobileLabelAlign: 'top' | 'bottom';
}

const HOTSPOTS: HotspotConfig[] = [
  { id: 'tail', x: 196, y: 262, mobileShortName: 'Хвост', labelAlign: 'left', mobileLabelAlign: 'bottom' },
  { id: 'flanks', x: 374, y: 224, mobileShortName: 'Бока', labelAlign: 'top', mobileLabelAlign: 'top' },
  { id: 'ears', x: 544, y: 192, mobileShortName: 'Уши', labelAlign: 'top', mobileLabelAlign: 'top' },
  { id: 'feet', x: 534, y: 398, mobileShortName: 'Подошвы', labelAlign: 'bottom', mobileLabelAlign: 'bottom' },
  { id: 'trunk', x: 716, y: 294, mobileShortName: 'Хобот', labelAlign: 'right', mobileLabelAlign: 'bottom' },
];

function getLatestEntryForZone(
  inspections: InspectionLogEntry[],
  zoneId: ZoneId
): InspectionLogEntry | undefined {
  return inspections.find((item) => item.zoneId === zoneId);
}

export function ElephantPaddockCanvas({
  session,
  activePulse,
  activeTreat,
  onInspectZone,
  onGiveReward,
  rewardCoolingDown,
}: ElephantPaddockCanvasProps) {
  const isSteppedAway = session.elephantSteppedAway;
  const activeTool = getToolMeta(session.selectedTool);

  const earThermalNotable =
    session.conditionId === 'ear_overheat' &&
    session.inspections.some((i) => i.zoneId === 'ears' && i.toolId === 'thermal');
  const flankNotable =
    session.conditionId === 'skin_irritation' &&
    session.inspections.some((i) => i.zoneId === 'flanks' && i.severity === 'notable');
  const feetNotable =
    session.conditionId === 'sole_dryness' &&
    session.inspections.some((i) => i.zoneId === 'feet' && i.severity === 'notable');

  return (
    <div
      data-testid="paddock-canvas"
      className="relative flex flex-col bg-[#FAF8F3] border border-[#D8D1C3] rounded-xl overflow-hidden h-full"
    >
      {/* Top quiet paddock plate caption */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 sm:px-5 py-2.5 border-b border-[#E5DFD2] bg-[#FAF8F3] text-xs text-[#475569]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
          <span className="font-serif text-base font-bold text-[#1E293B] whitespace-nowrap">
            Загон осмотра · Марго
          </span>
          <span aria-hidden="true" className="text-[#B7AFA0]">/</span>
          <span className="whitespace-nowrap">
            Инструмент: <strong className="font-semibold text-[#3E5A46]">{activeTool.shortName}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-[#64748B] tabular-nums whitespace-nowrap shrink-0">
          <span>Зон проверено: {session.inspectedZones.length}/5</span>
        </div>
      </div>

      {/* Main SVG Field Paddock Area */}
      <div className="relative flex-1 flex items-center justify-center field-grid-bg px-3 py-3 sm:px-5 sm:py-4 min-h-[260px] sm:min-h-[300px]">
        {/* Scientific 4-corner registration brackets */}
        <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t border-l border-[#9EA99D]" />
        <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t border-r border-[#9EA99D]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-3.5 h-3.5 border-b border-l border-[#9EA99D]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-3.5 h-3.5 border-b border-r border-[#9EA99D]" />

        {/* Aspect-ratio locked stage so SVG anatomy & accessible button hotspots stay aligned */}
        <div className="relative w-full max-w-[820px] aspect-[860/500]">
          <svg
            viewBox="0 0 860 500"
            className="w-full h-full select-none overflow-visible"
            role="img"
            aria-label="Иллюстрация азиатского слона Марго в полевом загоне"
          >
            <defs>
              <linearGradient id="skyWarm" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F5F2EB" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#E9E2D2" stopOpacity="0.45" />
              </linearGradient>
              <linearGradient id="elephantBody" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9A9389" />
                <stop offset="55%" stopColor="#867F76" />
                <stop offset="100%" stopColor="#726B62" />
              </linearGradient>
              <linearGradient id="elephantLegFar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#797269" />
                <stop offset="100%" stopColor="#655F57" />
              </linearGradient>
              <radialGradient id="earHeatGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#D97742" stopOpacity="0.52" />
                <stop offset="65%" stopColor="#D97742" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#D97742" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="groundShadow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#5B5347" stopOpacity="0.26" />
                <stop offset="70%" stopColor="#5B5347" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#5B5347" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Soft paddock horizon & field backdrop */}
            <rect x="16" y="18" width="828" height="444" rx="10" fill="url(#skyWarm)" stroke="#DDD6C7" strokeWidth="1" />

            {/* Distant botanical savanna/meadow hills */}
            <path
              d="M16 320 Q 170 285, 340 310 T 680 296 Q 770 290, 844 306 L 844 462 L 16 462 Z"
              fill="#EAE4D5"
            />
            <path
              d="M16 368 Q 220 348, 430 364 T 844 358 L 844 462 L 16 462 Z"
              fill="#E2DAC8"
            />

            {/* Calm wooden paddock rail fence */}
            <g stroke="#B8AD99" strokeWidth="2.5" strokeLinecap="round" opacity="0.8">
              <line x1="48" y1="290" x2="812" y2="290" />
              <line x1="48" y1="322" x2="812" y2="322" />
              <line x1="88" y1="274" x2="88" y2="358" strokeWidth="4" />
              <line x1="255" y1="274" x2="255" y2="358" strokeWidth="4" />
              <line x1="430" y1="274" x2="430" y2="358" strokeWidth="4" />
              <line x1="605" y1="274" x2="605" y2="358" strokeWidth="4" />
              <line x1="772" y1="274" x2="772" y2="358" strokeWidth="4" />
            </g>

            {/* Botanical grass tufts */}
            <g stroke="#7A947E" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.8">
              <path d="M98 418 Q 92 402, 86 396 M98 418 Q 100 398, 102 392 M98 418 Q 106 404, 112 400" />
              <path d="M162 426 Q 156 414, 152 409 M162 426 Q 165 411, 169 406" />
              <path d="M738 420 Q 732 405, 726 400 M738 420 Q 741 402, 745 396 M738 420 Q 748 408, 754 404" />
              <path d="M640 430 Q 635 418, 630 413 M640 430 Q 644 416, 648 411" />
            </g>

            {/* Ambient botanical dust motes */}
            <g fill="#7A947E" opacity="0.35">
              <circle cx="150" cy="112" r="2.2" className="anim-mote" />
              <circle cx="445" cy="82" r="1.8" className="anim-mote" style={{ animationDelay: '1.8s' }} />
              <circle cx="718" cy="134" r="2.4" className="anim-mote" style={{ animationDelay: '3.2s' }} />
            </g>

            {/* Ground shadow under Margo */}
            <ellipse
              cx={isSteppedAway ? 395 : 422}
              cy="416"
              rx="208"
              ry="20"
              fill="url(#groundShadow)"
              style={{ transition: 'cx 420ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            />

            {/* ==================== ASIAN ELEPHANT MARGO ==================== */}
            <g
              style={{
                transform: isSteppedAway ? 'translateX(-26px) scale(0.97)' : 'translateX(0px) scale(1)',
                transformOrigin: '430px 410px',
                transition: 'transform 450ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {/* Far hind leg */}
              <path
                d="M254 272 C248 315, 250 368, 256 402 C258 408, 268 410, 286 409 C298 408, 304 404, 304 396 C303 360, 306 318, 312 278 Z"
                fill="url(#elephantLegFar)"
                stroke="#3C3935"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Far hind nails */}
              <path d="M278 407 C282 400, 290 400, 292 407 M294 406 C298 400, 303 401, 304 405" fill="#E6DFD1" stroke="#3C3935" strokeWidth="1.3" />

              {/* Far front leg */}
              <path
                d="M466 268 C464 316, 466 368, 470 400 C472 407, 484 409, 502 408 C514 407, 520 403, 520 396 C518 358, 520 314, 524 268 Z"
                fill="url(#elephantLegFar)"
                stroke="#3C3935"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Far front nails */}
              <path d="M495 407 C499 400, 506 400, 508 407 M510 406 C514 400, 519 401, 519 405" fill="#E6DFD1" stroke="#3C3935" strokeWidth="1.3" />

              {/* Tail & Croup animated group */}
              <g className="anim-tail">
                <path
                  d="M208 228 C194 252, 188 282, 186 318"
                  fill="none"
                  stroke="#5B554E"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <path
                  d="M208 228 C194 252, 188 282, 186 318"
                  fill="none"
                  stroke="#3C3935"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {/* Tail tuft */}
                <path
                  d="M186 314 C178 324, 176 336, 181 344 C185 339, 188 345, 191 343 C194 335, 192 323, 188 314 Z"
                  fill="#4A453F"
                  stroke="#2E2B28"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </g>

              {/* Main Torso + Near Legs + Head (subtle breathing) */}
              <g className="anim-breathe">
                {/* Main arched Asian elephant body silhouette */}
                <path
                  d="M206 232
                     C204 176, 258 134, 344 128
                     C418 122, 488 138, 536 156
                     C556 128, 590 112, 624 118
                     C652 123, 668 148, 672 178
                     C676 202, 668 232, 642 252
                     C620 268, 588 278, 566 286
                     L564 398
                     C564 409, 554 415, 534 415
                     C514 415, 504 410, 502 399
                     L496 300
                     C456 308, 404 310, 356 302
                     L348 399
                     C346 410, 336 415, 316 415
                     C296 415, 286 409, 286 398
                     L284 294
                     C240 286, 208 264, 206 232 Z"
                  fill="url(#elephantBody)"
                  stroke="#35322E"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />

                {/* Soft anatomical shading & skin fold lines (engraving style) */}
                <path
                  d="M276 276 C296 282, 326 284, 352 280"
                  fill="none"
                  stroke="#5B554E"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                <path
                  d="M366 196 C362 222, 366 248, 374 268 M394 188 C392 216, 396 244, 402 266 M424 198 C422 222, 426 244, 432 262"
                  fill="none"
                  stroke="#5E5850"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  opacity="0.6"
                />
                {/* Shoulder & knee wrinkles */}
                <path
                  d="M506 322 C522 325, 540 324, 554 320 M508 336 C524 338, 538 337, 552 334 M294 330 C310 333, 326 332, 340 328"
                  fill="none"
                  stroke="#5E5850"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  opacity="0.65"
                />
                {/* Back highlight rim */}
                <path
                  d="M242 162 C292 132, 392 126, 490 144"
                  fill="none"
                  stroke="#BEB8AE"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.55"
                />

                {/* Subtle visual cue on flank if skin irritation was detected */}
                {flankNotable && (
                  <ellipse
                    cx="388"
                    cy="230"
                    rx="24"
                    ry="15"
                    fill="#D9825B"
                    opacity="0.28"
                    stroke="#B64F3E"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Near hind toenails */}
                <g fill="#E8E1D3" stroke="#35322E" strokeWidth="1.3">
                  <path d="M312 414 C315 405, 324 405, 326 414 Z" />
                  <path d="M329 414 C332 405, 340 406, 342 413 Z" />
                  <path d="M298 413 C300 406, 307 406, 309 414 Z" />
                </g>

                {/* Near front toenails + sole pad contour */}
                <g fill="#E8E1D3" stroke="#35322E" strokeWidth="1.3">
                  <path d="M518 414 C521 404, 530 404, 533 414 Z" />
                  <path d="M536 414 C539 404, 548 404, 551 414 Z" />
                  <path d="M553 412 C556 405, 562 406, 563 411 Z" />
                </g>
                {feetNotable && (
                  <path
                    d="M508 415 L560 415"
                    stroke="#B27528"
                    strokeWidth="3"
                    strokeDasharray="4 3"
                    strokeLinecap="round"
                  />
                )}

                {/* Small gentle feminine tush / mouth smile */}
                <path
                  d="M622 252 C636 250, 648 244, 654 236"
                  fill="none"
                  stroke="#35322E"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
                <path
                  d="M648 242 C656 248, 661 251, 664 248 C662 243, 657 239, 652 238 Z"
                  fill="#F3EDE0"
                  stroke="#35322E"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />

                {/* Trunk animated group */}
                <g className={activeTreat ? 'anim-trunk-happy' : 'anim-trunk'}>
                  <path
                    d="M652 198
                       C676 218, 692 256, 706 298
                       C716 328, 728 352, 742 350
                       C752 348, 756 338, 750 330
                       C744 324, 736 326, 734 332
                       C728 320, 720 296, 708 264
                       C696 232, 682 200, 666 176"
                    fill="url(#elephantBody)"
                    stroke="#35322E"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Trunk horizontal creases */}
                  <g stroke="#59534B" strokeWidth="1.3" strokeLinecap="round" opacity="0.7">
                    <path d="M674 222 C680 220, 686 221, 691 224" />
                    <path d="M684 244 C691 242, 697 243, 702 246" />
                    <path d="M694 268 C701 266, 707 267, 712 270" />
                    <path d="M704 292 C710 290, 716 291, 720 294" />
                    <path d="M715 316 C721 314, 726 315, 730 318" />
                  </g>
                </g>

                {/* Gentle expressive eye */}
                <g>
                  <ellipse cx="628" cy="184" rx="7.5" ry="5.5" fill="#777067" opacity="0.55" />
                  <circle cx="629" cy="184" r="3.4" fill="#23201D" />
                  <circle cx="630.3" cy="182.8" r="1.1" fill="#FAF8F3" />
                  <path
                    d="M621 178 C626 175, 633 175, 637 178"
                    fill="none"
                    stroke="#35322E"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </g>

                {/* Asian Elephant Ear (animated) */}
                <g className={isSteppedAway ? 'anim-ear-alert' : 'anim-ear'}>
                  <path
                    d="M556 150
                       C534 146, 506 158, 500 186
                       C495 212, 504 244, 524 256
                       C542 266, 566 254, 578 232
                       C588 214, 588 182, 576 162
                       C571 154, 564 151, 556 150 Z"
                    fill="#918A80"
                    stroke="#35322E"
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                  />
                  {/* Upper folded ear rim typical of Asian elephants */}
                  <path
                    d="M510 168 C528 156, 552 154, 570 164"
                    fill="none"
                    stroke="#BEB7AC"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  {/* Subtle ear blood vessels (for thermoregulation) */}
                  <path
                    d="M558 186 C546 194, 534 206, 522 222 M544 198 C536 200, 524 198, 514 204 M540 208 C538 220, 536 232, 532 242"
                    fill="none"
                    stroke={earThermalNotable ? '#C2593B' : '#6A635A'}
                    strokeWidth={earThermalNotable ? '1.8' : '1.2'}
                    strokeLinecap="round"
                    opacity={earThermalNotable ? '0.9' : '0.55'}
                  />
                  {earThermalNotable && (
                    <circle cx="540" cy="202" r="34" fill="url(#earHeatGlow)" />
                  )}
                </g>
              </g>
            </g>

            {/* Active Tool Inspection Visual Effect on Zone */}
            {activePulse && (() => {
              const spot = HOTSPOTS.find((h) => h.id === activePulse.zoneId);
              if (!spot) return null;
              const ringColor =
                activePulse.severity === 'notable'
                  ? '#B27528'
                  : activePulse.severity === 'unsuitable'
                    ? '#B64F3E'
                    : '#3E5A46';

              return (
                <g key={activePulse.id} className="pointer-events-none">
                  {/* Expanding pulse ring */}
                  <circle
                    cx={spot.x}
                    cy={spot.y}
                    r="24"
                    fill="none"
                    stroke={ringColor}
                    strokeWidth="2.2"
                    className="anim-scan-ring"
                    style={{ transformOrigin: `${spot.x}px ${spot.y}px` }}
                  />
                  {/* Thermal reticle overlay */}
                  {activePulse.toolId === 'thermal' && (
                    <g stroke={ringColor} strokeWidth="1.6" opacity="0.9">
                      <circle cx={spot.x} cy={spot.y} r="30" fill={ringColor} fillOpacity="0.1" strokeDasharray="5 4" />
                      <line x1={spot.x - 36} y1={spot.y} x2={spot.x - 22} y2={spot.y} />
                      <line x1={spot.x + 22} y1={spot.y} x2={spot.x + 36} y2={spot.y} />
                      <line x1={spot.x} y1={spot.y - 36} x2={spot.x} y2={spot.y - 22} />
                      <line x1={spot.x} y1={spot.y + 22} x2={spot.x} y2={spot.y + 36} />
                    </g>
                  )}
                </g>
              );
            })()}

            {/* Positive Reinforcement Treat Arc Animation */}
            {activeTreat && (
              <g key={activeTreat.id} className="pointer-events-none">
                <g transform="translate(722, 314)">
                  <g className="anim-treat-arc">
                    <circle cx="0" cy="0" r="18" fill="#FAF8F3" stroke="#5E7A65" strokeWidth="1.4" />
                    <foreignObject x="-12" y="-12" width="24" height="24">
                      <TreatIcon treat={activeTreat.treat} className="w-6 h-6" />
                    </foreignObject>
                  </g>
                </g>
                <g className="anim-float-up">
                  <text
                    x="656"
                    y="108"
                    textAnchor="middle"
                    fill="#3E5A46"
                    fontSize="13"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="600"
                  >
                    +{activeTreat.gain}% спокойствия
                  </text>
                </g>
              </g>
            )}

            {/* Scientific field scale ruler bar at bottom */}
            <g transform="translate(46, 444)" opacity="0.72">
              <line x1="0" y1="0" x2="210" y2="0" stroke="#64748B" strokeWidth="1.2" />
              <line x1="0" y1="-5" x2="0" y2="5" stroke="#64748B" strokeWidth="1.2" />
              <line x1="70" y1="-4" x2="70" y2="4" stroke="#64748B" strokeWidth="1.2" />
              <line x1="140" y1="-4" x2="140" y2="4" stroke="#64748B" strokeWidth="1.2" />
              <line x1="210" y1="-5" x2="210" y2="5" stroke="#64748B" strokeWidth="1.2" />
              <text x="0" y="15" fontSize="10" fill="#64748B" fontFamily="IBM Plex Mono, monospace">0 м</text>
              <text x="64" y="15" fontSize="10" fill="#64748B" fontFamily="IBM Plex Mono, monospace">1 м</text>
              <text x="134" y="15" fontSize="10" fill="#64748B" fontFamily="IBM Plex Mono, monospace">2 м</text>
              <text x="202" y="15" fontSize="10" fill="#64748B" fontFamily="IBM Plex Mono, monospace">3 м</text>
            </g>
          </svg>

          {/* Non-overlapping Floating Measurement Readout Banner */}
          {activePulse && (
            <div
              key={activePulse.id}
              aria-live="polite"
              className={`pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-md bg-[#FAF8F3] border shadow-xs flex items-center gap-2 text-xs whitespace-nowrap anim-float-up ${
                activePulse.severity === 'notable'
                  ? 'border-[#B27528] text-[#8A5616]'
                  : activePulse.severity === 'unsuitable'
                    ? 'border-[#B64F3E] text-[#9A3D2E]'
                    : 'border-[#3E5A46] text-[#1E293B]'
              }`}
            >
              <span className="font-semibold">
                {ZONES.find((z) => z.id === activePulse.zoneId)?.name}:
              </span>
              <span className="font-mono font-semibold tabular-nums">
                {activePulse.measurement}
              </span>
            </div>
          )}

          {/* 5 Accessible Interactive Anatomical Zone Buttons */}
          {HOTSPOTS.map((spot) => {
            const zone = ZONES.find((z) => z.id === spot.id)!;
            const latestForZone = getLatestEntryForZone(session.inspections, spot.id);
            const isInspected = session.inspectedZones.includes(spot.id);
            const isSelected = session.selectedZone === spot.id;
            const hasNotable = session.inspections.some(
              (entry) => entry.zoneId === spot.id && entry.severity === 'notable'
            );

            const leftPct = (spot.x / 860) * 100;
            const topPct = (spot.y / 500) * 100;

            const mobilePos =
              spot.mobileLabelAlign === 'top'
                ? 'bottom-full mb-1.5 left-1/2 -translate-x-1/2'
                : 'top-full mt-1.5 left-1/2 -translate-x-1/2';

            const desktopPos =
              spot.labelAlign === 'top'
                ? 'sm:bottom-full sm:top-auto sm:mb-2 sm:mt-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:translate-y-0'
                : spot.labelAlign === 'bottom'
                  ? 'sm:top-full sm:bottom-auto sm:mt-2 sm:mb-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:translate-y-0'
                  : spot.labelAlign === 'left'
                    ? 'sm:right-full sm:left-auto sm:mr-2 sm:ml-0 sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2 sm:translate-x-0'
                    : 'sm:left-full sm:right-auto sm:ml-2 sm:mr-0 sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2 sm:translate-x-0';

            return (
              <button
                key={spot.id}
                type="button"
                disabled={isSteppedAway}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInspectZone(spot.id);
                }}
                aria-label={`Осмотреть зону: ${zone.name} (${zone.subtitle})${
                  latestForZone ? `. Последний замер: ${latestForZone.measurement}` : ''
                }`}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5A46] transition-transform duration-150 ${
                  isSteppedAway ? 'cursor-not-allowed opacity-45' : 'cursor-pointer hover:scale-105'
                }`}
              >
                {/* Outer target ring */}
                <span
                  className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 flex items-center justify-center transition-colors duration-150 shadow-xs ${
                    hasNotable
                      ? 'bg-[#F5ECD9] border-[#B27528]'
                      : isSelected
                        ? 'bg-[#E5ECE6] border-[#3E5A46]'
                        : isInspected
                          ? 'bg-[#FAF8F3] border-[#5E7A65]'
                          : 'bg-[#FAF8F3]/95 border-[#1E293B]/65 group-hover:border-[#3E5A46] group-hover:bg-[#E5ECE6]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      hasNotable
                        ? 'bg-[#B27528]'
                        : isInspected
                          ? 'bg-[#3E5A46]'
                          : 'bg-[#1E293B]/75 group-hover:bg-[#3E5A46]'
                    }`}
                  />
                </span>

                {/* Crisp botanical label tag (compact on mobile, full on desktop) */}
                <span
                  className={`pointer-events-none absolute ${mobilePos} ${desktopPos} px-1.5 sm:px-2 py-0.5 rounded bg-[#FAF8F3]/95 border text-[10px] sm:text-xs font-semibold whitespace-nowrap shadow-xs transition-colors ${
                    hasNotable
                      ? 'border-[#B27528] text-[#8A5616]'
                      : isSelected
                        ? 'border-[#3E5A46] text-[#1E293B]'
                        : 'border-[#D8D1C3] text-[#1E293B] group-hover:border-[#5E7A65]'
                  }`}
                >
                  <span className="sm:hidden">{spot.mobileShortName}</span>
                  <span className="hidden sm:inline">{zone.name}</span>
                  {hasNotable ? ' !' : isInspected ? ' ✓' : ''}
                </span>
              </button>
            );
          })}

          {/* Calm Step-Away Pause Notice when Calmness < 30% */}
          {isSteppedAway && (
            <div
              role="status"
              aria-live="polite"
              className="absolute inset-x-4 bottom-4 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[460px] bg-[#FAF8F3] border border-[#B64F3E] rounded-xl px-4 py-3.5 shadow-md"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#9A3D2E]">
                    Марго отступила — осмотр приостановлен
                  </div>
                  <p className="text-xs text-[#475569] mt-0.5 leading-snug">
                    Спокойствие опустилось ниже 30%. Угостите Марго, чтобы вернуть доверие и продолжить осмотр.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={rewardCoolingDown}
                  onClick={onGiveReward}
                  className="shrink-0 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#3E5A46] text-[#FAF8F3] text-xs font-semibold hover:bg-[#314A38] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <TreatIcon treat={session.nextTreat} className="w-4 h-4" />
                  <span>Поощрить</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom anatomical legend strip */}
      <div className="px-5 py-2 border-t border-[#E5DFD2] bg-[#FAF8F3] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
        <span>Нажмите на любую из 5 зон слона для осмотра выбранным инструментом</span>
        <span className="hidden md:inline font-mono">
          1–4 Инструменты · П Поощрить · З Звук
        </span>
      </div>
    </div>
  );
}
