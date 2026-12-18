import React from 'react';
import { ArrowLeft, Heart, Sparkles, X } from 'lucide-react';
import {
  COSMIC_OPENING,
  DEDICATION_CREDITS,
  DREAM_TEXTS,
  FEELINGS_DATA,
  FINALE_TEXTS,
  GARDEN_POETRY,
  SCENES_META,
} from '../data/poetry';
import { FeelingItem, HeartPhase, SceneId } from '../types/experience';

interface SceneOverlayProps {
  activeScene: SceneId;
  cosmicStage: number; // 0: line1, 1: line2, 2: name+cta
  gardenLineIndex: number;
  selectedFeelingId: FeelingItem['id'] | null;
  bridgeCrossed: boolean;
  heartPhase: HeartPhase;
  onStartJourney: () => void;
  onNextGardenLine: () => void;
  onAdvanceFromGarden: () => void;
  onSelectFeeling: (id: FeelingItem['id'] | null) => void;
  onAdvanceFromFeelings: () => void;
  onCrossBridge: () => void;
  onTransformHeart: () => void;
  onReplayJourney: () => void;
}

export const SceneOverlay: React.FC<SceneOverlayProps> = ({
  activeScene,
  cosmicStage,
  gardenLineIndex,
  selectedFeelingId,
  bridgeCrossed,
  heartPhase,
  onStartJourney,
  onNextGardenLine,
  onAdvanceFromGarden,
  onSelectFeeling,
  onAdvanceFromFeelings,
  onCrossBridge,
  onTransformHeart,
  onReplayJourney,
}) => {
  const currentMeta = SCENES_META.find((s) => s.id === activeScene)!;
  const currentGardenLine = GARDEN_POETRY[gardenLineIndex] || GARDEN_POETRY[0];
  const activeFeeling = FEELINGS_DATA.find((f) => f.id === selectedFeelingId) || null;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-8 pb-24 sm:pb-28">
      {/* Top Minimal Unboxed Chapter Header */}
      <header className="flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#04040a]/82 border border-white/10 text-xs sm:text-sm text-[#fff7f9]/85 font-ui">
          <span className="text-[#f5c97b] font-semibold">چني</span>
          <span aria-hidden="true">·</span>
          <span>{currentMeta.titleAr}</span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-[#fff7f9]/65">{currentMeta.subtitleAr}</span>
        </div>
      </header>

      {/* Scene-Specific Cinematic Center / Lower Overlays */}
      <main className="flex-1 flex flex-col items-center justify-end text-center">
        {/* ---------------- SCENE 1: COSMIC GATE ---------------- */}
        {activeScene === 'cosmic' && (
          <div className="max-w-xl mx-auto space-y-3 sm:space-y-4 mb-1 px-6 py-5 rounded-2xl bg-[#04040a]/84 border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.85)]">
            {cosmicStage >= 0 && (
              <p className="font-poetry text-lg sm:text-2xl text-[#fff7f9] leading-relaxed drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] animate-cinema-fade">
                {COSMIC_OPENING.line1}
              </p>
            )}
            {cosmicStage >= 1 && (
              <p className="font-poetry text-xl sm:text-3xl text-[#f497b6] leading-relaxed drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] animate-cinema-fade">
                {COSMIC_OPENING.line2}
              </p>
            )}
            {cosmicStage >= 2 && (
              <div className="pt-1 space-y-3.5 animate-cinema-glow">
                <h1 className="font-poetry text-4xl sm:text-5xl font-bold text-[#f5c97b] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
                  {COSMIC_OPENING.name}
                </h1>
                <div>
                  <button
                    type="button"
                    onClick={onStartJourney}
                    className="pointer-events-auto inline-flex items-center gap-3 px-7 sm:px-8 py-3 rounded-xl bg-[#2a124c] hover:bg-[#3a1969] border border-[#f5c97b]/65 text-[#fff7f9] font-ui text-base sm:text-lg font-medium shadow-[0_6px_24px_rgba(0,0,0,0.65)] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#f5c97b]"
                  >
                    <span>{COSMIC_OPENING.cta}</span>
                    <ArrowLeft className="w-5 h-5 text-[#f5c97b]" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ---------------- SCENE 2: MAGICAL GARDEN ---------------- */}
        {activeScene === 'garden' && (
          <div className="max-w-2xl mx-auto space-y-4">
            <div
              key={currentGardenLine.id}
              className="px-6 py-4 rounded-xl bg-[#040612]/90 border border-white/14 shadow-[0_12px_36px_rgba(0,0,0,0.8)] animate-cinema-fade"
            >
              <p className="font-poetry text-xl sm:text-3xl text-[#fff7f9] leading-relaxed">
                {currentGardenLine.verseAr}
              </p>
              <p className="mt-2 font-ui text-xs sm:text-sm text-[#f5c97b]">
                {currentGardenLine.whisperAr}
              </p>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
              {gardenLineIndex < GARDEN_POETRY.length - 1 ? (
                <button
                  type="button"
                  onClick={onNextGardenLine}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#090e24]/95 hover:bg-[#16214a] border border-[#f497b6]/50 text-sm text-[#fff7f9] transition-colors focus-visible:outline-2 focus-visible:outline-[#f5c97b]"
                >
                  <Sparkles className="w-4 h-4 text-[#f497b6]" />
                  <span>اكشف السطر التالي ({gardenLineIndex + 1}/{GARDEN_POETRY.length})</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onAdvanceFromGarden}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#2a124c] hover:bg-[#3d1c6e] border border-[#f5c97b]/65 text-sm sm:text-base text-[#f5c97b] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#f5c97b]"
                >
                  <span>إلى رحلة المشاعر</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ---------------- SCENE 3: JOURNEY OF FEELINGS ---------------- */}
        {activeScene === 'feelings' && (
          <div className="max-w-2xl mx-auto w-full space-y-4">
            {activeFeeling ? (
              <div
                key={activeFeeling.id}
                className="pointer-events-auto relative px-6 py-5 rounded-xl bg-[#070412]/94 border border-[#f5c97b]/40 shadow-[0_12px_36px_rgba(0,0,0,0.85)] animate-cinema-fade"
              >
                <button
                  type="button"
                  onClick={() => onSelectFeeling(null)}
                  aria-label="إغلاق الرسالة"
                  className="absolute top-3 left-3 p-1.5 rounded-lg text-[#fff7f9]/75 hover:text-[#fff7f9] hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
                <p
                  className="font-ui text-xs sm:text-sm font-semibold tracking-wide"
                  style={{ color: activeFeeling.accentHex }}
                >
                  {activeFeeling.nameAr} · {activeFeeling.feelingTitleAr}
                </p>
                <div className="my-2.5 h-px w-24 mx-auto bg-gradient-to-l from-transparent via-[#f5c97b]/50 to-transparent" />
                <p className="font-poetry text-xl sm:text-3xl text-[#fff7f9] leading-relaxed">
                  {activeFeeling.messageAr}
                </p>
              </div>
            ) : (
              <p className="font-poetry text-lg sm:text-2xl text-[#fff7f9] bg-[#070412]/90 border border-white/12 px-5 py-2.5 rounded-lg inline-block shadow-lg">
                المسي أي رمزٍ مضيءٍ في الفضاء لتكتشفي ما يهمسُ به لچني
              </p>
            )}

            {/* Single-row interactive symbol selector + next chapter CTA */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
              {FEELINGS_DATA.map((item) => {
                const selected = item.id === selectedFeelingId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectFeeling(selected ? null : item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-ui transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#f5c97b] ${
                      selected
                        ? 'bg-[#2a124c] text-[#f5c97b] border border-[#f5c97b]/60'
                        : 'bg-[#070412]/92 text-[#fff7f9]/85 hover:text-[#fff7f9] border border-white/14'
                    }`}
                  >
                    {item.feelingTitleAr}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onAdvanceFromFeelings}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#38143a]/95 hover:bg-[#4d1a50] border border-[#f497b6]/55 text-xs sm:text-sm text-[#fff7f9] font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#f5c97b]"
              >
                <span>عالم الأحلام</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* ---------------- SCENE 4: DREAM WORLD ---------------- */}
        {activeScene === 'dream' && (
          <div className="max-w-xl mx-auto space-y-4">
            <p className="font-poetry text-xl sm:text-3xl text-[#fff7f9] leading-relaxed bg-[#080517]/90 px-6 py-3.5 rounded-xl border border-white/14 shadow-[0_12px_36px_rgba(0,0,0,0.8)] animate-cinema-fade">
              {bridgeCrossed ? DREAM_TEXTS.crossing : DREAM_TEXTS.intro}
            </p>
            {!bridgeCrossed && (
              <button
                type="button"
                onClick={onCrossBridge}
                className="pointer-events-auto inline-flex items-center gap-3 px-7 py-3 rounded-xl bg-[#2a124c] hover:bg-[#3f1c73] border border-[#f5c97b]/65 text-[#f5c97b] font-ui text-base font-medium shadow-[0_8px_28px_rgba(0,0,0,0.75)] transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-[#f5c97b]"
              >
                <Sparkles className="w-4 h-4" />
                <span>{DREAM_TEXTS.prompt}</span>
              </button>
            )}
          </div>
        )}

        {/* ---------------- SCENE 5: FINAL CINEMATIC HEART & DEDICATION ---------------- */}
        {activeScene === 'heart' && (
          <div className="max-w-2xl mx-auto space-y-5">
            {(heartPhase === 'approaching' || heartPhase === 'beating') && (
              <div className="space-y-4 animate-cinema-fade">
                <p className="font-poetry text-xl sm:text-2xl text-[#fff7f9] bg-[#050209]/90 border border-white/12 px-5 py-2.5 rounded-lg inline-block shadow-lg">
                  {FINALE_TEXTS.tapHint}
                </p>
                <div>
                  <button
                    type="button"
                    onClick={onTransformHeart}
                    className="pointer-events-auto inline-flex items-center gap-2.5 px-7 py-3 rounded-xl bg-[#4d0f28] hover:bg-[#6b1638] border border-[#f497b6]/65 text-[#fff7f9] font-ui text-base font-medium shadow-[0_8px_28px_rgba(0,0,0,0.75)] transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-[#f5c97b]"
                  >
                    <Heart className="w-4 h-4 text-[#f497b6]" />
                    <span>اكشفي ما بداخل القلب</span>
                  </button>
                </div>
              </div>
            )}

            {(heartPhase === 'dissolving' || heartPhase === 'revealed') && (
              <div className="space-y-5 px-6 py-6 rounded-2xl bg-[#040208]/92 border border-[#f5c97b]/30 shadow-[0_14px_40px_rgba(0,0,0,0.88)]">
                <p className="font-poetry text-xl sm:text-3xl text-[#fff7f9] leading-relaxed animate-cinema-fade">
                  {FINALE_TEXTS.preLine}
                </p>
                <p
                  className="font-poetry text-2xl sm:text-4xl text-[#f497b6] leading-relaxed whitespace-pre-line animate-cinema-fade"
                  style={{ animationDelay: '0.6s' }}
                >
                  {FINALE_TEXTS.midLine}
                </p>
                {heartPhase === 'revealed' && (
                  <p className="pt-2 font-poetry text-4xl sm:text-6xl font-bold text-[#f5c97b] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] animate-cinema-glow">
                    {FINALE_TEXTS.confession}
                  </p>
                )}
              </div>
            )}

            {heartPhase === 'dedication' && (
              <div className="pointer-events-auto space-y-6 px-8 py-8 rounded-2xl bg-[#040208]/95 border border-[#f5c97b]/35 shadow-[0_16px_48px_rgba(0,0,0,0.92)] animate-cinema-glow">
                <p className="font-poetry text-3xl sm:text-5xl font-bold text-[#f5c97b]">
                  {FINALE_TEXTS.confession}
                </p>
                <div className="h-px w-32 mx-auto bg-gradient-to-l from-transparent via-[#f497b6]/60 to-transparent" />
                <div className="space-y-2.5">
                  <p className="font-poetry text-xl sm:text-2xl text-[#fff7f9]">
                    {DEDICATION_CREDITS.designer}
                  </p>
                  <p className="font-poetry text-2xl sm:text-3xl text-[#f497b6] font-bold">
                    {DEDICATION_CREDITS.dedication}
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={onReplayJourney}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-white/10 hover:bg-white/16 border border-white/20 text-sm text-[#fff7f9] transition-colors focus-visible:outline-2 focus-visible:outline-[#f5c97b]"
                  >
                    <span>إعادة الرحلة من البداية</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
