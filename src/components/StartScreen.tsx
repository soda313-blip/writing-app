import { ArrowRight, Check, ShieldAlert } from 'lucide-react';
import { TOPICS } from '../data/topics.ts';
import type { WritingLevel } from '../types.ts';

interface StartScreenProps {
  selectedTopicId: string;
  level: WritingLevel;
  hasInProgressDraft: boolean;
  onSelectTopic: (topicId: string) => void;
  onStart: () => void;
  onResume: () => void;
}

export function StartScreen({
  selectedTopicId,
  hasInProgressDraft,
  onSelectTopic,
  onStart,
  onResume,
}: StartScreenProps) {
  return (
    <main className="max-w-[1040px] mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Header + Start CTA */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#2B211A]">Write on!</h1>
          <p className="text-sm sm:text-base text-[#5C4D42] mt-1">
            Answer a discussion question first, then revise with hints and pictures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {hasInProgressDraft && (
            <button
              type="button"
              onClick={onResume}
              className="min-h-[46px] px-5 py-2.5 text-sm font-semibold text-[#3D3027] bg-[#F7F2EB] border border-[#CBBBA8] hover:bg-[#EAE0D3] rounded-xl transition-colors whitespace-nowrap"
            >
              Continue Draft
            </button>
          )}
          <button
            type="button"
            onClick={onStart}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 px-7 py-2.5 text-base font-semibold text-[#FAF6F0] bg-[#1D5B79] hover:bg-[#16475F] rounded-xl transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D5B79]"
          >
            <span>Start</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Leveled Discussion Questions (No pictures shown here — students answer blind) */}
      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-base font-bold text-[#2B211A]">Choose a Discussion Question</h2>
          <span className="text-xs text-[#6B5B4E] font-mono">Level 1 (Easy) → Level 5 (Advanced)</span>
        </div>

        <div className="space-y-2.5">
          {TOPICS.map((topic) => {
            const isSelected = topic.id === selectedTopicId;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => onSelectTopic(topic.id)}
                className={`w-full text-left rounded-2xl px-5 py-4 transition-all flex items-start sm:items-center justify-between gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D5B79] ${
                  isSelected
                    ? 'bg-[#FAF6F0] border-2 border-[#1D5B79] ring-2 ring-[#1D5B79]/15'
                    : 'bg-[#F7F2EB] border border-[#D8CCBD] hover:border-[#B9A793]'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#6B5B4E]">
                    <span className="font-mono font-semibold text-[#1D5B79] tabular-nums">
                      Level {topic.level}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#4A3B30]">{topic.difficultyLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{topic.category}</span>
                  </div>
                  <p className="text-base sm:text-lg font-bold text-[#2B211A] leading-snug">
                    {topic.question}
                  </p>
                  <p className="text-xs sm:text-sm text-[#6B5B4E]">{topic.koreanQuestion}</p>
                </div>

                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-1 sm:mt-0 border ${
                    isSelected
                      ? 'bg-[#1D5B79] border-[#1D5B79] text-[#FAF6F0]'
                      : 'border-[#CBBBA8] text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Single-Line Privacy Notice */}
      <div className="flex items-center gap-2 text-xs text-[#6B5B4E] pt-1">
        <ShieldAlert className="w-4 h-4 text-[#9A5B13] shrink-0" aria-hidden="true" />
        <span>Privacy: Do not write your real name, school, phone number, or address.</span>
      </div>
    </main>
  );
}
