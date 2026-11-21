import React from 'react';
import { TOOLS, type ToolId } from '../game/clinicEngine';
import { ToolIllustration } from './ToolIcons';

interface DiagnosticToolbeltProps {
  selectedTool: ToolId;
  disabled: boolean;
  onSelectTool: (toolId: ToolId) => void;
}

export function DiagnosticToolbelt({
  selectedTool,
  disabled,
  onSelectTool,
}: DiagnosticToolbeltProps) {
  return (
    <section
      aria-label="Диагностические инструменты"
      className="bg-[#FAF8F3] border-t border-[#D8D1C3] px-4 py-2.5 sm:px-6"
    >
      <div className="max-w-[1400px] mx-auto">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {TOOLS.map((tool) => {
            const isActive = selectedTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectTool(tool.id);
                }}
                aria-pressed={isActive}
                aria-label={`${tool.name} — ${tool.subtitle}, клавиша ${tool.shortcut}`}
                className={`group relative flex items-center gap-3 text-left px-3.5 py-2.5 rounded-lg border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5A46] min-h-[58px] cursor-pointer ${
                  isActive
                    ? 'bg-[#E5ECE6] border-[#3E5A46] text-[#1E293B] shadow-xs -translate-y-0.5'
                    : 'bg-[#F5F2EB] border-[#D8D1C3] text-[#1E293B] hover:border-[#5E7A65] hover:bg-[#FAF8F3]'
                } ${disabled ? 'opacity-65' : ''}`}
              >
                <div
                  className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-md border transition-colors ${
                    isActive
                      ? 'bg-[#FAF8F3] border-[#5E7A65]'
                      : 'bg-[#FAF8F3] border-[#D8D1C3] group-hover:border-[#5E7A65]/60'
                  }`}
                >
                  <ToolIllustration toolId={tool.id} className="w-8 h-8" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[13px] sm:text-sm font-semibold text-[#1E293B] truncate">
                      {tool.name}
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums shrink-0 ${
                        isActive ? 'text-[#3E5A46] font-semibold' : 'text-[#64748B]'
                      }`}
                      aria-hidden="true"
                    >
                      [{tool.shortcut}]
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#475569] truncate mt-0.5">
                    {tool.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
