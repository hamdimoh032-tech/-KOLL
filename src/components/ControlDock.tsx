import React from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { SCENES_META } from '../data/poetry';
import { SceneId } from '../types/experience';

interface ControlDockProps {
  activeScene: SceneId;
  soundEnabled: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectScene: (scene: SceneId) => void;
  onToggleSound: () => void;
  onRestart: () => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  activeScene,
  soundEnabled,
  collapsed,
  onToggleCollapse,
  onSelectScene,
  onToggleSound,
  onRestart,
}) => {
  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none"
      style={{ width: 'min(880px, 94vw)' }}
    >
      {/* Collapse / Expand toggle tab */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'إظهار شريط التحكم' : 'إخفاء شريط التحكم'}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#090b1a]/92 border border-white/15 text-xs text-[#fff7f9]/80 hover:text-[#f5c97b] hover:border-[#f5c97b]/40 transition-colors focus-visible:outline-2 focus-visible:outline-[#f5c97b] whitespace-nowrap"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'إظهار الفصول' : 'وضع السينما'}</span>
      </button>

      {/* Compact single-row dock */}
      <div
        className="pointer-events-auto w-full rounded-xl bg-[#080a18]/92 border border-white/12 px-3 py-2 shadow-2xl transition-all duration-300 ease-out"
        style={{
          transform: collapsed ? 'translateY(140%)' : 'translateY(0)',
          opacity: collapsed ? 0 : 1,
          pointerEvents: collapsed ? 'none' : 'auto',
        }}
      >
        <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          {/* Scene Navigation Buttons */}
          <nav aria-label="فصول الرحلة" className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {SCENES_META.map((scene) => {
              const isActive = scene.id === activeScene;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => onSelectScene(scene.id)}
                  className={`px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-ui transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f5c97b] ${
                    isActive
                      ? 'bg-[#2a124c] text-[#f5c97b] border border-[#f5c97b]/45 font-semibold'
                      : 'text-[#fff7f9]/75 hover:text-[#fff7f9] hover:bg-white/6 border border-transparent'
                  }`}
                >
                  <span className="tabular-nums opacity-70 ml-1">{scene.order}.</span>
                  <span className="hidden sm:inline">{scene.titleAr}</span>
                  <span className="sm:hidden">{scene.titleAr.split(' ')[0]}</span>
                </button>
              );
            })}
          </nav>

          {/* Audio & Restart Actions */}
          <div className="flex items-center gap-1.5 shrink-0 border-r border-white/12 pr-2">
            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-ui transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f5c97b] ${
                soundEnabled
                  ? 'bg-[#f497b6]/20 text-[#f497b6] border border-[#f497b6]/40'
                  : 'bg-white/5 text-[#fff7f9]/75 hover:text-[#fff7f9] border border-white/10'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden md:inline">{soundEnabled ? 'الصوت مُفعّل' : 'تشغيل الصوت'}</span>
            </button>

            <button
              type="button"
              onClick={onRestart}
              aria-label="إعادة الرحلة"
              title="إعادة الرحلة"
              className="inline-flex items-center justify-center p-2 rounded-lg text-xs bg-white/5 text-[#fff7f9]/75 hover:text-[#f5c97b] hover:bg-white/10 border border-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#f5c97b]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
