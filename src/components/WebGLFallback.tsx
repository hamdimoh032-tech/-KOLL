import React, { useState } from 'react';
import {
  COSMIC_OPENING,
  DEDICATION_CREDITS,
  DREAM_TEXTS,
  FEELINGS_DATA,
  FINALE_TEXTS,
  GARDEN_POETRY,
} from '../data/poetry';

export const WebGLFallback: React.FC = () => {
  const [step, setStep] = useState(0);
  const [feelingIdx, setFeelingIdx] = useState(0);

  return (
    <div className="min-h-screen w-full bg-[#04040a] text-[#fff7f9] flex flex-col items-center justify-center p-6 text-center overflow-y-auto">
      <div className="max-w-2xl w-full space-y-8 py-10 px-6 rounded-2xl bg-[#0b0d1f] border border-[#f5c97b]/25">
        <p className="font-poetry text-4xl sm:text-5xl text-[#f5c97b] font-bold">
          {COSMIC_OPENING.name}
        </p>

        {step === 0 && (
          <div className="space-y-4">
            <p className="font-poetry text-2xl">{COSMIC_OPENING.line1}</p>
            <p className="font-poetry text-2xl text-[#f497b6]">{COSMIC_OPENING.line2}</p>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-7 py-3 rounded-xl bg-[#2a124c] border border-[#f5c97b]/50 text-[#fff7f9]"
            >
              {COSMIC_OPENING.cta}
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            {GARDEN_POETRY.map((line) => (
              <p key={line.id} className="font-poetry text-xl leading-relaxed">
                {line.verseAr}
              </p>
            ))}
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-6 py-2.5 rounded-xl bg-[#2a124c] border border-[#f5c97b]/50"
            >
              رحلة المشاعر
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="flex flex-wrap justify-center gap-2">
              {FEELINGS_DATA.map((f, i) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFeelingIdx(i)}
                  className={`px-3 py-1.5 rounded-lg text-sm ${
                    feelingIdx === i ? 'bg-[#2a124c] text-[#f5c97b] border border-[#f5c97b]/50' : 'bg-white/5'
                  }`}
                >
                  {f.feelingTitleAr}
                </button>
              ))}
            </div>
            <p className="font-poetry text-2xl text-[#f497b6]">{FEELINGS_DATA[feelingIdx].messageAr}</p>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="px-6 py-2.5 rounded-xl bg-[#2a124c] border border-[#f5c97b]/50"
            >
              {DREAM_TEXTS.prompt}
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <p className="font-poetry text-2xl">{FINALE_TEXTS.preLine}</p>
            <p className="font-poetry text-2xl text-[#f497b6] whitespace-pre-line">{FINALE_TEXTS.midLine}</p>
            <p className="font-poetry text-4xl text-[#f5c97b] font-bold">{FINALE_TEXTS.confession}</p>
            <div className="pt-4 border-t border-white/10 space-y-2">
              <p className="font-poetry text-xl">{DEDICATION_CREDITS.designer}</p>
              <p className="font-poetry text-2xl text-[#f497b6]">{DEDICATION_CREDITS.dedication}</p>
            </div>
            <button
              type="button"
              onClick={() => setStep(0)}
              className="px-5 py-2 rounded-lg bg-white/10 text-sm"
            >
              إعادة الرحلة
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
