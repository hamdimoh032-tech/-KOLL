import React from 'react';

interface LoadingCurtainProps {
  progress: number;
  visible: boolean;
}

export const LoadingCurtain: React.FC<LoadingCurtainProps> = ({ progress, visible }) => {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04040a] px-6 text-center transition-opacity duration-700"
      style={{ opacity: progress >= 100 ? 0 : 1, pointerEvents: progress >= 100 ? 'none' : 'auto' }}
      aria-live="polite"
    >
      <div className="max-w-md w-full space-y-6">
        <p className="font-poetry text-3xl sm:text-4xl text-[#f5c97b] tracking-wide">
          چني
        </p>
        <p className="font-ui text-sm sm:text-base text-[#fff7f9]/80">
          ننسجُ النجومَ والضوءَ لرحلتكِ...
        </p>

        <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-l from-[#f5c97b] via-[#f497b6] to-[#9b72ff] transition-all duration-300 ease-out"
            style={{ width: `${Math.min(100, Math.max(4, progress))}%` }}
          />
        </div>

        <p className="font-ui text-xs text-[#fff7f9]/55 tabular-nums">
          {Math.round(progress)}%
        </p>
      </div>
    </div>
  );
};
