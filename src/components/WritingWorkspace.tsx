import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Image as ImageIcon,
  Languages,
  Loader2,
  PencilLine,
  RefreshCw,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { LEVEL_GUIDES } from '../data/topics.ts';
import { detectPersonalInfo } from '../utils/privacy.ts';
import type {
  CoachFeedback,
  DiscussionTopic,
  HintPicture,
  PlanNotes,
  StepNumber,
  UserAccount,
  WritingLevel,
} from '../types.ts';

interface WritingWorkspaceProps {
  step: Exclude<StepNumber, 0>;
  topic: DiscussionTopic;
  level: WritingLevel;
  user: UserAccount | null;
  plan: PlanNotes;
  firstDraft: string;
  rewriteText: string;
  feedback: CoachFeedback | null;
  hintsUsed: number;
  highestHintLevel: 1 | 2 | 3;
  fixedOnFirstTry: boolean;
  pointFixed: boolean;
  studentNote: string;
  loadingCoach: boolean;
  coachError: string;
  savedRecordId: string | null;
  savingRecord: boolean;
  saveError: string;
  nextRecommendedLevel: WritingLevel;
  onUpdatePlan: (field: keyof PlanNotes, value: string) => void;
  onUpdateFirstDraft: (value: string) => void;
  onUpdateRewriteText: (value: string) => void;
  onUpdateStudentNote: (value: string) => void;
  onBack: () => void;
  onNext: () => void;
  onRequestMoreHint: () => void;
  onCheckRewrite: () => void;
  onSaveRecord: () => void;
  onViewRecords: () => void;
  onStartNewTopic: () => void;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function countSentences(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean).length;
}

function HighlightedText({ text, highlight }: { text: string; highlight: string }) {
  if (!highlight.trim()) {
    return <p className="text-base leading-relaxed text-[#2B211A] whitespace-pre-wrap">{text}</p>;
  }

  const lowerText = text.toLowerCase();
  const lowerHighlight = highlight.trim().toLowerCase();
  const idx = lowerText.indexOf(lowerHighlight);

  if (idx === -1) {
    return <p className="text-base leading-relaxed text-[#2B211A] whitespace-pre-wrap">{text}</p>;
  }

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + highlight.trim().length);
  const after = text.slice(idx + highlight.trim().length);

  return (
    <p className="text-base leading-relaxed text-[#2B211A] whitespace-pre-wrap">
      {before}
      <mark className="bg-[#F3D28C] text-[#2B211A] px-1 py-0.5 rounded font-medium">
        {match}
      </mark>
      {after}
    </p>
  );
}

function HintPictureStrip({ pictures }: { pictures: HintPicture[] }) {
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-2.5">
      <h3 className="text-xs font-semibold text-[#5C4D42]">Hint Pictures</h3>
      <div className="grid grid-cols-2 gap-3">
        {pictures.map((pic) => {
          const isFailed = failed[pic.id];
          return (
            <figure
              key={pic.id}
              className="bg-[#FAF6F0] border border-[#D8CCBD] rounded-xl overflow-hidden"
            >
              <div className="aspect-[4/3] w-full bg-[#E3D7C8] overflow-hidden">
                {!isFailed ? (
                  <img
                    src={pic.imageUrl}
                    alt={pic.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() => setFailed((prev) => ({ ...prev, [pic.id]: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#7A6A5E]">
                    <ImageIcon className="w-6 h-6" aria-hidden="true" />
                  </div>
                )}
              </div>
              <figcaption className="px-3 py-2">
                <div className="text-xs font-semibold text-[#2B211A] leading-snug">
                  {pic.caption}
                </div>
                <div className="text-[11px] text-[#6B5B4E]">{pic.korean}</div>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}

export function WritingWorkspace({
  step,
  topic,
  level,
  user,
  plan,
  firstDraft,
  rewriteText,
  feedback,
  hintsUsed,
  highestHintLevel,
  fixedOnFirstTry,
  pointFixed,
  studentNote,
  loadingCoach,
  coachError,
  savedRecordId,
  savingRecord,
  saveError,
  nextRecommendedLevel,
  onUpdatePlan,
  onUpdateFirstDraft,
  onUpdateRewriteText,
  onUpdateStudentNote,
  onBack,
  onNext,
  onRequestMoreHint,
  onCheckRewrite,
  onSaveRecord,
  onViewRecords,
  onStartNewTopic,
}: WritingWorkspaceProps) {
  const [showKoreanHint, setShowKoreanHint] = useState(false);
  const [showSample, setShowSample] = useState(false);

  const draftPrivacy = detectPersonalInfo(firstDraft);
  const rewritePrivacy = detectPersonalInfo(rewriteText);

  const draftWordCount = countWords(firstDraft);
  const draftSentenceCount = countSentences(firstDraft);
  const rewriteWordCount = countWords(rewriteText);
  const rewriteSentenceCount = countSentences(rewriteText);

  const aiHelpSummaryText = `AI helped me with ${hintsUsed} hint${hintsUsed === 1 ? '' : 's'} (Hint Level ${highestHintLevel} / 3).`;

  const canProceedNext = (() => {
    if (step === 1) return true;
    if (step === 2) return firstDraft.trim().length >= 8 && !draftPrivacy.hasPersonalInfo;
    if (step === 3) return !loadingCoach && Boolean(feedback);
    if (step === 4)
      return rewriteText.trim().length >= 8 && !rewritePrivacy.hasPersonalInfo && !loadingCoach;
    return false;
  })();

  const nextLabel = (() => {
    if (step === 1) return 'Next: Draft';
    if (step === 2) return 'Next: Hint & Pictures';
    if (step === 3) return 'Next: Rewrite';
    if (step === 4) return 'Next: Finish';
    return 'Next';
  })();

  return (
    <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-6 flex flex-col min-h-[calc(100vh-4rem)]">
      {/* Persistent Discussion Question Banner */}
      <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl px-5 py-4 mb-5">
        <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#6B5B4E]">
          <span className="font-mono font-semibold text-[#1D5B79] tabular-nums">
            Level {level} · {LEVEL_GUIDES[level].label}
          </span>
          <span aria-hidden="true">·</span>
          <span>{topic.category}</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#2B211A] mt-1 leading-snug">
          {topic.question}
        </h1>
        <p className="text-xs sm:text-sm text-[#6B5B4E] mt-0.5">{topic.koreanQuestion}</p>
      </div>

      {/* Main Step Content */}
      <div className="flex-1 space-y-5">
        {/* STEP 1: BLIND PLAN (No pictures, no word choices) */}
        {step === 1 && (
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-4 space-y-2">
              <label htmlFor="plan-opinion" className="block text-sm font-bold text-[#2B211A]">
                1. My Opinion (Point)
              </label>
              <textarea
                id="plan-opinion"
                rows={3}
                value={plan.opinion}
                onChange={(e) => onUpdatePlan('opinion', e.target.value)}
                placeholder="Yes / No — state your main view..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] text-[#2B211A] border border-[#CBBBA8] rounded-xl focus:outline-none focus:border-[#1D5B79] resize-none"
              />
            </div>

            <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-4 space-y-2">
              <label htmlFor="plan-example" className="block text-sm font-bold text-[#2B211A]">
                2. Example (Evidence)
              </label>
              <textarea
                id="plan-example"
                rows={3}
                value={plan.example}
                onChange={(e) => onUpdatePlan('example', e.target.value)}
                placeholder="One real-life example..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] text-[#2B211A] border border-[#CBBBA8] rounded-xl focus:outline-none focus:border-[#1D5B79] resize-none"
              />
            </div>

            <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-4 space-y-2">
              <label htmlFor="plan-reason" className="block text-sm font-bold text-[#2B211A]">
                3. Why? (Analysis)
              </label>
              <textarea
                id="plan-reason"
                rows={3}
                value={plan.reason}
                onChange={(e) => onUpdatePlan('reason', e.target.value)}
                placeholder="Because..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] text-[#2B211A] border border-[#CBBBA8] rounded-xl focus:outline-none focus:border-[#1D5B79] resize-none"
              />
            </div>

            <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-4 space-y-2">
              <label htmlFor="plan-closing" className="block text-sm font-bold text-[#2B211A]">
                4. Wrap-up (Link)
              </label>
              <textarea
                id="plan-closing"
                rows={3}
                value={plan.closing}
                onChange={(e) => onUpdatePlan('closing', e.target.value)}
                placeholder="So, ..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] text-[#2B211A] border border-[#CBBBA8] rounded-xl focus:outline-none focus:border-[#1D5B79] resize-none"
              />
            </div>
          </section>
        )}

        {/* STEP 2: BLIND DRAFT (Answer blind — no pictures yet!) */}
        {step === 2 && (
          <section className="space-y-4">
            {draftPrivacy.hasPersonalInfo && (
              <div
                role="alert"
                className="flex items-start gap-3 p-4 bg-[#FBECE9] border border-[#E4B4AB] rounded-xl text-[#7F2318] text-sm"
              >
                <ShieldAlert className="w-5 h-5 text-[#B43325] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{draftPrivacy.message}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-8 bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-5 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="draft-box" className="text-sm font-bold text-[#2B211A]">
                    Your First Answer
                  </label>
                  <span className="text-xs text-[#5C4D42] font-mono tabular-nums">
                    {draftWordCount} words · {draftSentenceCount} sentences
                  </span>
                </div>

                <textarea
                  id="draft-box"
                  rows={8}
                  value={firstDraft}
                  onChange={(e) => onUpdateFirstDraft(e.target.value)}
                  placeholder="Write 4–5 sentences sharing your opinion..."
                  className="w-full px-4 py-3.5 text-base leading-relaxed bg-[#FAF6F0] text-[#2B211A] border border-[#CBBBA8] rounded-xl focus:outline-none focus:border-[#1D5B79]"
                />
              </div>

              <div className="lg:col-span-4 bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold text-[#2B211A]">Your Plan Notes</h2>
                <dl className="space-y-2.5 text-xs">
                  <div>
                    <dt className="text-[#6B5B4E]">Opinion</dt>
                    <dd className="text-[#2B211A] font-medium mt-0.5">{plan.opinion || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6B5B4E]">Example</dt>
                    <dd className="text-[#2B211A] font-medium mt-0.5">{plan.example || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6B5B4E]">Reason</dt>
                    <dd className="text-[#2B211A] font-medium mt-0.5">{plan.reason || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6B5B4E]">Wrap-up</dt>
                    <dd className="text-[#2B211A] font-medium mt-0.5">{plan.closing || '—'}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>
        )}

        {/* STEP 3: HINT ALONGSIDE PICTURES (Pictures reveal here!) */}
        {step === 3 && (
          <section className="space-y-5">
            {coachError && (
              <div className="flex items-start gap-3 p-4 bg-[#FAF0D7] border border-[#E2C88E] rounded-xl text-[#6E490F] text-sm">
                <AlertTriangle className="w-5 h-5 text-[#9A6312] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{coachError}</span>
              </div>
            )}

            {loadingCoach ? (
              <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-10 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-7 h-7 text-[#1D5B79] animate-spin" aria-hidden="true" />
                <p className="text-base font-semibold text-[#2B211A]">
                  PencilFriend is reading...
                </p>
              </div>
            ) : (
              feedback && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Left: Draft with Highlight + Hint Pictures */}
                  <div className="lg:col-span-6 space-y-5">
                    <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-sm font-bold text-[#2B211A]">Your Draft</h2>
                        <span className="text-xs font-mono text-[#6B5B4E]">
                          {feedback.focusArea.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="p-4 bg-[#FAF6F0] border border-[#DFD3C3] rounded-xl">
                        <HighlightedText text={firstDraft} highlight={feedback.highlightText} />
                      </div>
                    </div>

                    <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-5">
                      <HintPictureStrip pictures={topic.hintPictures} />
                    </div>
                  </div>

                  {/* Right: PencilFriend One-Point Feedback */}
                  <div className="lg:col-span-6 bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#E5DACD]">
                      <div className="flex items-center gap-2">
                        <PencilLine className="w-5 h-5 text-[#1D5B79]" aria-hidden="true" />
                        <h2 className="text-base font-bold text-[#2B211A]">PencilFriend</h2>
                      </div>
                      <span className="text-xs font-mono text-[#5C4D42] tabular-nums">
                        Hint {feedback.hintLevel} / 3
                      </span>
                    </div>

                    <div className="space-y-3.5">
                      <div>
                        <p className="text-xs font-semibold text-[#245A3E] flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Praise</span>
                        </p>
                        <p className="text-base text-[#2B211A] mt-0.5">{feedback.praise}</p>
                      </div>

                      <div className="pt-3 border-t border-[#E5DACD]">
                        <p className="text-xs font-semibold text-[#92540F] flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Fix</span>
                        </p>
                        <p className="text-base text-[#2B211A] mt-0.5">{feedback.fix}</p>
                      </div>

                      <div className="pt-3 border-t border-[#E5DACD]">
                        <p className="text-xs font-semibold text-[#1D5B79] flex items-center gap-1.5">
                          <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Question</span>
                        </p>
                        <p className="text-base font-medium text-[#2B211A] mt-0.5">
                          {feedback.question}
                        </p>
                      </div>

                      {feedback.hintLevel === 3 && feedback.examplePattern && (
                        <div className="p-3 bg-[#E6EFF2] border border-[#C1D6DE] rounded-xl space-y-1">
                          <p className="text-xs font-semibold text-[#184B63]">Pattern Example</p>
                          <p className="text-sm text-[#1F3A47]">{feedback.examplePattern}</p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowKoreanHint((prev) => !prev)}
                        className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-[#3D3027] bg-[#E8DDD0] hover:bg-[#DDD0BF] rounded-lg transition-colors"
                      >
                        <Languages className="w-4 h-4 text-[#1D5B79]" aria-hidden="true" />
                        <span>{showKoreanHint ? '한국어 숨기기' : '한국어 도움'}</span>
                      </button>

                      {feedback.hintLevel < 3 && (
                        <button
                          type="button"
                          onClick={onRequestMoreHint}
                          className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium text-[#1D5B79] bg-[#FAF6F0] border border-[#B9CED7] hover:bg-[#E8F0F3] rounded-lg transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{feedback.hintLevel === 1 ? 'Hint 2' : 'Hint 3'}</span>
                        </button>
                      )}
                    </div>

                    {showKoreanHint && (
                      <div className="p-3.5 bg-[#EFE7DC] border border-[#DFD3C3] rounded-xl text-sm text-[#2B211A] leading-relaxed">
                        {feedback.koreanHint}
                      </div>
                    )}

                    <p className="text-xs text-[#6B5B4E] pt-2 border-t border-[#E5DACD]">
                      AI can be wrong.
                    </p>
                  </div>
                </div>
              )
            )}
          </section>
        )}

        {/* STEP 4: REWRITE (With Hint + Pictures Visible!) */}
        {step === 4 && (
          <section className="space-y-4">
            {rewritePrivacy.hasPersonalInfo && (
              <div
                role="alert"
                className="flex items-start gap-3 p-4 bg-[#FBECE9] border border-[#E4B4AB] rounded-xl text-[#7F2318] text-sm"
              >
                <ShieldAlert className="w-5 h-5 text-[#B43325] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{rewritePrivacy.message}</span>
              </div>
            )}

            {coachError && (
              <div className="flex items-start gap-3 p-4 bg-[#FAF0D7] border border-[#E2C88E] rounded-xl text-[#6E490F] text-sm">
                <AlertTriangle className="w-5 h-5 text-[#9A6312] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{coachError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Rewrite Editor */}
              <div className="lg:col-span-7 bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-5 space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="rewrite-box" className="text-sm font-bold text-[#2B211A]">
                    Rewrite Your Answer
                  </label>
                  <span className="text-xs text-[#5C4D42] font-mono tabular-nums">
                    {rewriteWordCount} words · {rewriteSentenceCount} sentences
                  </span>
                </div>

                <textarea
                  id="rewrite-box"
                  rows={9}
                  value={rewriteText}
                  onChange={(e) => onUpdateRewriteText(e.target.value)}
                  className="w-full px-4 py-3.5 text-base leading-relaxed bg-[#FAF6F0] text-[#2B211A] border border-[#CBBBA8] rounded-xl focus:outline-none focus:border-[#1D5B79]"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={loadingCoach || !rewriteText.trim() || rewritePrivacy.hasPersonalInfo}
                    onClick={onCheckRewrite}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-[#FAF6F0] bg-[#1D5B79] hover:bg-[#16475F] disabled:opacity-50 rounded-xl transition-colors"
                  >
                    {loadingCoach ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Checking...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>Check Rewrite</span>
                      </>
                    )}
                  </button>

                  {pointFixed && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#245A3E]">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>
                        Point fixed
                        {fixedOnFirstTry && level < 5 ? ` · Level ${level + 1} next` : ''}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              {/* Right: Hint + Pictures Together */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#2B211A]">PencilFriend</h2>
                    {feedback && (
                      <span className="text-xs font-mono text-[#6B5B4E] tabular-nums">
                        Hint {feedback.hintLevel} / 3
                      </span>
                    )}
                  </div>

                  {feedback?.highlightText && (
                    <p className="p-3 bg-[#EFE7DC] border border-[#DFD3C3] rounded-xl text-sm text-[#2B211A]">
                      <mark className="bg-[#F3D28C] text-[#2B211A] px-1 py-0.5 rounded font-medium">
                        {feedback.highlightText}
                      </mark>
                    </p>
                  )}

                  {feedback && (
                    <div className="space-y-2 text-sm">
                      <p className="text-[#3D3027]">
                        <strong className="text-[#245A3E]">Praise:</strong> {feedback.praise}
                      </p>
                      <p className="text-[#3D3027]">
                        <strong className="text-[#92540F]">Fix:</strong> {feedback.fix}
                      </p>
                      <p className="text-[#2B211A] font-medium">
                        <strong className="text-[#1D5B79]">Question:</strong> {feedback.question}
                      </p>

                      {feedback.hintLevel === 3 && feedback.examplePattern && (
                        <div className="p-3 bg-[#E6EFF2] border border-[#C1D6DE] rounded-xl text-sm text-[#1F3A47]">
                          {feedback.examplePattern}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setShowKoreanHint((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D5B79] pt-1"
                      >
                        <Languages className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{showKoreanHint ? '한국어 숨기기' : '한국어 도움'}</span>
                      </button>

                      {showKoreanHint && (
                        <p className="p-3 bg-[#EFE7DC] border border-[#DFD3C3] rounded-xl text-xs sm:text-sm text-[#3D3027]">
                          {feedback.koreanHint}
                        </p>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-[#6B5B4E] pt-2 border-t border-[#E5DACD]">
                    AI can be wrong.
                  </p>
                </div>

                <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-4">
                  <HintPictureStrip pictures={topic.hintPictures} />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* STEP 5: FINISH */}
        {step === 5 && (
          <section className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#6B5B4E]">
                  <span className="font-semibold text-[#4A3B30]">Before (First Draft)</span>
                  <span className="font-mono tabular-nums">{draftWordCount} words</span>
                </div>
                <p className="text-base leading-relaxed text-[#4A3B30] whitespace-pre-wrap">
                  {firstDraft}
                </p>
              </div>

              <div className="bg-[#FAF6F0] border-2 border-[#2F6F4E]/45 rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#245A3E]">
                  <span className="font-semibold">After (Final Rewrite)</span>
                  <span className="font-mono tabular-nums">{rewriteWordCount} words</span>
                </div>
                <p className="text-base leading-relaxed text-[#2B211A] whitespace-pre-wrap font-medium">
                  {rewriteText}
                </p>
              </div>
            </div>

            <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="text-[#3D3027]">{aiHelpSummaryText}</span>
              <span className="font-mono text-xs sm:text-sm text-[#1D5B79] font-semibold">
                Next: Level {level} → Level {nextRecommendedLevel} ({LEVEL_GUIDES[nextRecommendedLevel].label})
              </span>
            </div>

            <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-5 space-y-3">
              <label
                htmlFor="what-i-changed"
                className="block text-sm font-bold text-[#2B211A]"
              >
                What I changed
              </label>
              <textarea
                id="what-i-changed"
                rows={2}
                value={studentNote}
                onChange={(e) => onUpdateStudentNote(e.target.value)}
                placeholder="e.g., Added a clearer reason with 'because'."
                className="w-full px-4 py-2.5 text-sm sm:text-base bg-[#FAF6F0] text-[#2B211A] border border-[#CBBBA8] rounded-xl focus:outline-none focus:border-[#1D5B79]"
              />

              {saveError && (
                <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {saveError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowSample((prev) => !prev)}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-[#3D3027] bg-[#E8DDD0] hover:bg-[#DDD0BF] rounded-xl transition-colors"
                >
                  {showSample ? (
                    <>
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                      <span>Hide sample</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4 text-[#1D5B79]" aria-hidden="true" />
                      <span>See a sample</span>
                    </>
                  )}
                </button>

                <div className="flex flex-wrap items-center gap-3">
                  {!savedRecordId ? (
                    <button
                      type="button"
                      disabled={savingRecord}
                      onClick={onSaveRecord}
                      className="inline-flex items-center gap-2 min-h-[46px] px-7 py-2.5 text-sm sm:text-base font-semibold text-[#FAF6F0] bg-[#1D5B79] hover:bg-[#16475F] disabled:opacity-60 rounded-xl transition-colors"
                    >
                      {savingRecord ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" aria-hidden="true" />
                          <span>{user ? 'Save' : 'Sign in & Save'}</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#245A3E]">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>Saved</span>
                      </span>
                      <button
                        type="button"
                        onClick={onViewRecords}
                        className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#1D5B79] bg-[#E6EFF2] hover:bg-[#D7E6EC] border border-[#C1D6DE] rounded-xl transition-colors"
                      >
                        My Records
                      </button>
                      <button
                        type="button"
                        onClick={onStartNewTopic}
                        className="min-h-[44px] px-5 py-2 text-sm font-semibold text-[#FAF6F0] bg-[#1D5B79] hover:bg-[#16475F] rounded-xl transition-colors"
                      >
                        Next Question
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {showSample && (
              <div className="bg-[#E8F0F3] border border-[#C1D6DE] rounded-2xl p-5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#184B63]">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Sample Answer · Level {level}</span>
                </div>
                <p className="text-base leading-relaxed text-[#2B211A]">{topic.sampleParagraph}</p>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Bottom Back / Next Bar */}
      <footer className="mt-7 pt-4 border-t border-[#D8CCBD] flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[50px] inline-flex items-center justify-center gap-2 px-6 sm:px-8 py-2.5 text-base font-semibold text-[#3D3027] bg-[#F7F2EB] border border-[#CBBBA8] hover:bg-[#EAE0D3] rounded-xl transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span>Back</span>
        </button>

        {step < 5 ? (
          <button
            type="button"
            disabled={!canProceedNext}
            onClick={onNext}
            className="min-h-[50px] inline-flex items-center justify-center gap-2 px-6 sm:px-8 py-2.5 text-base font-semibold text-[#FAF6F0] bg-[#1D5B79] hover:bg-[#16475F] disabled:bg-[#CFC3B4] disabled:text-[#7A6A5E] rounded-xl transition-colors whitespace-nowrap"
          >
            <span>{nextLabel}</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartNewTopic}
            className="min-h-[50px] inline-flex items-center justify-center gap-2 px-6 sm:px-8 py-2.5 text-base font-semibold text-[#3D3027] bg-[#E8DDD0] hover:bg-[#DDD0BF] rounded-xl transition-colors whitespace-nowrap"
          >
            <span>New Question</span>
          </button>
        )}
      </footer>
    </div>
  );
}
