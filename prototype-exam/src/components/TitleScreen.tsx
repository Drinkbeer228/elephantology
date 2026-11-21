import React, { useState } from 'react';
import { FieldClinicCrest } from './ToolIcons';

interface TitleScreenProps {
  onStart: () => void;
}

export function TitleScreen({ onStart }: TitleScreenProps) {
  const [gazeOffset, setGazeOffset] = useState({ x: 0, y: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setGazeOffset({ x: nx * 5, y: ny * 3 });
  };

  return (
    <main
      onPointerMove={handlePointerMove}
      className="min-h-screen w-full bg-[#F5F2EB] text-[#1E293B] flex flex-col justify-between px-6 py-6 sm:px-10 sm:py-8 field-grid-bg overflow-hidden"
    >
      {/* Top quiet scientific plate reference */}
      <div className="max-w-[1320px] w-full mx-auto flex items-center justify-between text-xs text-[#64748B]">
        <span className="font-mono">Полевой протокол № 04 · Азиатский слон</span>
        <span className="font-mono hidden sm:inline">Эколаборатория и полевой уход</span>
      </div>

      {/* Main Asymmetric Split: Left Illustrated Centerpiece + Right Calm Negative Space Lockup */}
      <div className="max-w-[1320px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto py-6">
        {/* Focal Centerpiece: Serene botanical plate of Margo */}
        <div className="lg:col-span-7 flex items-center justify-center">
          <div className="relative w-full max-w-[680px] aspect-[860/520] bg-[#FAF8F3] border border-[#D8D1C3] rounded-xl p-4 sm:p-6 shadow-xs">
            <svg
              viewBox="0 0 860 500"
              className="w-full h-full select-none"
              role="img"
              aria-label="Азиатский слон Марго на станции полевого осмотра"
            >
              <defs>
                <linearGradient id="titleBody" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#9D968C" />
                  <stop offset="55%" stopColor="#867F76" />
                  <stop offset="100%" stopColor="#726B62" />
                </linearGradient>
                <radialGradient id="titleShadow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#5B5347" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#5B5347" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft botanical backdrop arch */}
              <rect x="18" y="18" width="824" height="464" rx="8" fill="#F5F2EB" stroke="#E0D9CA" strokeWidth="1" />
              <path
                d="M18 354 Q 230 330, 440 348 T 842 340 L 842 482 L 18 482 Z"
                fill="#E8E1D1"
              />
              {/* Fence silhouette */}
              <g stroke="#C2B8A6" strokeWidth="2.2" opacity="0.75">
                <line x1="56" y1="300" x2="804" y2="300" />
                <line x1="56" y1="330" x2="804" y2="330" />
                <line x1="120" y1="286" x2="120" y2="364" strokeWidth="3.5" />
                <line x1="320" y1="286" x2="320" y2="364" strokeWidth="3.5" />
                <line x1="520" y1="286" x2="520" y2="364" strokeWidth="3.5" />
                <line x1="720" y1="286" x2="720" y2="364" strokeWidth="3.5" />
              </g>

              {/* Ambient motes */}
              <circle cx="170" cy="110" r="2.3" fill="#7A947E" opacity="0.4" className="anim-mote" />
              <circle cx="670" cy="96" r="2" fill="#7A947E" opacity="0.4" className="anim-mote" style={{ animationDelay: '2s' }} />

              {/* Ground shadow */}
              <ellipse cx="425" cy="416" rx="205" ry="19" fill="url(#titleShadow)" />

              {/* Margo with subtle pointer parallax */}
              <g
                style={{
                  transform: `translate(${gazeOffset.x}px, ${gazeOffset.y}px)`,
                  transition: 'transform 200ms ease-out',
                }}
              >
                {/* Far legs */}
                <path
                  d="M254 272 C248 315, 250 368, 256 402 C258 408, 268 410, 286 409 C298 408, 304 404, 304 396 C303 360, 306 318, 312 278 Z"
                  fill="#736C64"
                  stroke="#35322E"
                  strokeWidth="2"
                />
                <path
                  d="M466 268 C464 316, 466 368, 470 400 C472 407, 484 409, 502 408 C514 407, 520 403, 520 396 C518 358, 520 314, 524 268 Z"
                  fill="#736C64"
                  stroke="#35322E"
                  strokeWidth="2"
                />

                {/* Tail */}
                <g className="anim-tail">
                  <path d="M208 228 C194 252, 188 282, 186 318" fill="none" stroke="#5B554E" strokeWidth="7" strokeLinecap="round" />
                  <path d="M186 314 C178 324, 176 336, 181 344 C185 339, 188 345, 191 343 C194 335, 192 323, 188 314 Z" fill="#4A453F" stroke="#2E2B28" strokeWidth="1.4" />
                </g>

                {/* Breathing body */}
                <g className="anim-breathe">
                  <path
                    d="M206 232 C204 176, 258 134, 344 128 C418 122, 488 138, 536 156 C556 128, 590 112, 624 118 C652 123, 668 148, 672 178 C676 202, 668 232, 642 252 C620 268, 588 278, 566 286 L564 398 C564 409, 554 415, 534 415 C514 415, 504 410, 502 399 L496 300 C456 308, 404 310, 356 302 L348 399 C346 410, 336 415, 316 415 C296 415, 286 409, 286 398 L284 294 C240 286, 208 264, 206 232 Z"
                    fill="url(#titleBody)"
                    stroke="#35322E"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  {/* Folds & nails */}
                  <path d="M366 196 C362 222, 366 248, 374 268 M394 188 C392 216, 396 244, 402 266" fill="none" stroke="#5E5850" strokeWidth="1.35" strokeLinecap="round" opacity="0.6" />
                  <path d="M518 414 C521 404, 530 404, 533 414 Z M536 414 C539 404, 548 404, 551 414 Z M312 414 C315 405, 324 405, 326 414 Z" fill="#E8E1D3" stroke="#35322E" strokeWidth="1.3" />
                  <path d="M648 242 C656 248, 661 251, 664 248 C662 243, 657 239, 652 238 Z" fill="#F3EDE0" stroke="#35322E" strokeWidth="1.3" />

                  {/* Trunk */}
                  <g className="anim-trunk">
                    <path
                      d="M652 198 C676 218, 692 256, 706 298 C716 328, 728 352, 742 350 C752 348, 756 338, 750 330 C744 324, 736 326, 734 332 C728 320, 720 296, 708 264 C696 232, 682 200, 666 176"
                      fill="url(#titleBody)"
                      stroke="#35322E"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>

                  {/* Eye tracking pointer slightly */}
                  <circle cx={629 + gazeOffset.x * 0.25} cy={184 + gazeOffset.y * 0.25} r="3.4" fill="#23201D" />
                  <circle cx={630.3 + gazeOffset.x * 0.25} cy={182.8 + gazeOffset.y * 0.25} r="1.1" fill="#FAF8F3" />

                  {/* Ear */}
                  <g className="anim-ear">
                    <path
                      d="M556 150 C534 146, 506 158, 500 186 C495 212, 504 244, 524 256 C542 266, 566 254, 578 232 C588 214, 588 182, 576 162 C571 154, 564 151, 556 150 Z"
                      fill="#918A80"
                      stroke="#35322E"
                      strokeWidth="2.1"
                    />
                  </g>
                </g>
              </g>

              {/* Delicate botanical anatomical callout markers */}
              <g opacity="0.72" fontFamily="Manrope, sans-serif" fontSize="12" fill="#475569">
                <circle cx="544" cy="192" r="4.5" fill="#FAF8F3" stroke="#5E7A65" strokeWidth="1.6" />
                <line x1="544" y1="186" x2="544" y2="122" stroke="#5E7A65" strokeWidth="1" strokeDasharray="3 3" />
                <text x="544" y="114" textAnchor="middle" fontWeight="600">Уши</text>

                <circle cx="534" cy="398" r="4.5" fill="#FAF8F3" stroke="#5E7A65" strokeWidth="1.6" />
                <text x="534" y="446" textAnchor="middle" fontWeight="600">Подошвы</text>

                <circle cx="716" cy="294" r="4.5" fill="#FAF8F3" stroke="#5E7A65" strokeWidth="1.6" />
                <line x1="722" y1="294" x2="754" y2="294" stroke="#5E7A65" strokeWidth="1" strokeDasharray="3 3" />
                <text x="760" y="298" textAnchor="start" fontWeight="600">Хобот</text>
              </g>
            </svg>
          </div>
        </div>

        {/* Right Negative-Space Title Lockup & Start CTA */}
        <div className="lg:col-span-5 flex flex-col items-start max-w-md">
          <div className="flex items-center gap-3.5 mb-5">
            <FieldClinicCrest className="w-13 h-13 shrink-0" />
            <div className="text-xs text-[#5E7A65] font-semibold tracking-wide">
              Полевая клиника и эколаборатория
            </div>
          </div>

          <h1
            className="font-serif text-4xl sm:text-5xl font-bold text-[#1E293B] leading-[1.08] tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            Станция осмотра Марго
          </h1>

          <p className="mt-4 text-sm sm:text-[15px] text-[#475569] leading-relaxed">
            Проведите бережный полевой осмотр азиатского слона: проверьте пять анатомических зон, следите за спокойствием Марго, поощряйте доверие и оформите лист осмотра.
          </p>

          <div className="mt-6 w-full border-t border-[#D8D1C3] pt-5 flex flex-col gap-3">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3 rounded-lg bg-[#3E5A46] text-[#FAF8F3] text-[15px] font-semibold hover:bg-[#314A38] active:scale-[0.99] transition-all duration-150 shadow-xs cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5A46]"
            >
              Начать осмотр
            </button>
            <div className="text-xs text-[#64748B]">
              Нажмите «Начать осмотр» или клавишу Ввод / Пробел
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Flat Control Hint Line */}
      <div className="max-w-[1320px] w-full mx-auto pt-4 border-t border-[#DDD6C7] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
        <span>1–4 Выбор инструмента · Клик по зоне — осмотр · П — поощрить · З — звук · Пауза</span>
        <span className="font-mono">Пациент: Марго · 5 зон · 4 прибора</span>
      </div>
    </main>
  );
}
