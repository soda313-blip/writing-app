import { useEffect, useState } from 'react';
import { LoginModal } from './components/LoginModal.tsx';
import { RecordsView } from './components/RecordsView.tsx';
import { StartScreen } from './components/StartScreen.tsx';
import { TopBar } from './components/TopBar.tsx';
import { WritingWorkspace } from './components/WritingWorkspace.tsx';
import { getTopicByLevel, TOPICS } from './data/topics.ts';
import { detectPersonalInfo } from './utils/privacy.ts';
import type {
  AppScreen,
  CoachFeedback,
  PlanNotes,
  StepNumber,
  UserAccount,
  WritingLevel,
} from './types.ts';

const STORAGE_DRAFT_KEY = 'writeon_draft_state_v2';
const STORAGE_USER_KEY = 'writeon_user_v1';

interface SavedWorkspaceState {
  topicId: string;
  level: WritingLevel;
  step: StepNumber;
  plan: PlanNotes;
  firstDraft: string;
  rewriteText: string;
  studentNote: string;
}

const EMPTY_PLAN: PlanNotes = {
  opinion: '',
  example: '',
  reason: '',
  closing: '',
};

function loadSavedWorkspace(): Partial<SavedWorkspaceState> {
  try {
    const raw = localStorage.getItem(STORAGE_DRAFT_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function loadSavedUser(): UserAccount | null {
  try {
    const raw = localStorage.getItem(STORAGE_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.email === 'string') {
      return parsed as UserAccount;
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const initialSaved = loadSavedWorkspace();
  const initialTopic =
    TOPICS.find((t) => t.id === initialSaved.topicId) ?? TOPICS[0];

  const [screen, setScreen] = useState<AppScreen>('workspace');
  const [user, setUser] = useState<UserAccount | null>(loadSavedUser);
  const [loginOpen, setLoginOpen] = useState(false);
  const [pendingSaveAfterLogin, setPendingSaveAfterLogin] = useState(false);

  const [topicId, setTopicId] = useState<string>(initialTopic.id);
  const [level, setLevel] = useState<WritingLevel>(initialTopic.level);
  const [step, setStep] = useState<StepNumber>(0);

  const [plan, setPlan] = useState<PlanNotes>(initialSaved.plan || EMPTY_PLAN);
  const [firstDraft, setFirstDraft] = useState<string>(initialSaved.firstDraft || '');
  const [rewriteText, setRewriteText] = useState<string>(initialSaved.rewriteText || '');
  const [studentNote, setStudentNote] = useState<string>(initialSaved.studentNote || '');

  const [feedback, setFeedback] = useState<CoachFeedback | null>(null);
  const [feedbackDraftSnapshot, setFeedbackDraftSnapshot] = useState<string>('');
  const [hintsUsed, setHintsUsed] = useState<number>(0);
  const [highestHintLevel, setHighestHintLevel] = useState<1 | 2 | 3>(1);
  const [rewriteAttempts, setRewriteAttempts] = useState<number>(0);
  const [pointFixed, setPointFixed] = useState<boolean>(false);
  const [fixedOnFirstTry, setFixedOnFirstTry] = useState<boolean>(false);

  const [loadingCoach, setLoadingCoach] = useState<boolean>(false);
  const [coachError, setCoachError] = useState<string>('');

  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const [savingRecord, setSavingRecord] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string>('');
  const [recordsRefreshKey, setRecordsRefreshKey] = useState<number>(0);

  const currentTopic = TOPICS.find((t) => t.id === topicId) ?? TOPICS[0];

  useEffect(() => {
    try {
      const payload: SavedWorkspaceState = {
        topicId,
        level,
        step,
        plan,
        firstDraft,
        rewriteText,
        studentNote,
      };
      localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [topicId, level, step, plan, firstDraft, rewriteText, studentNote]);

  useEffect(() => {
    if (!user?.email) return;
    fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, name: user.name }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.email) {
          const verified: UserAccount = {
            email: data.email,
            name: data.name,
            isTeacher: Boolean(data.isTeacher),
          };
          setUser(verified);
          localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(verified));
        }
      })
      .catch(() => {
        // Keep current session safely
      });
  }, []);

  const nextRecommendedLevel: WritingLevel = (() => {
    if (pointFixed && fixedOnFirstTry) {
      return Math.min(5, level + 1) as WritingLevel;
    }
    if (!pointFixed && highestHintLevel >= 2 && hintsUsed >= 2) {
      return Math.max(1, level - 1) as WritingLevel;
    }
    return level;
  })();

  function handleLoginSuccess(account: UserAccount) {
    setUser(account);
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(account));
    setRecordsRefreshKey((k) => k + 1);
    if (pendingSaveAfterLogin) {
      setPendingSaveAfterLogin(false);
      void performSaveRecord(account);
    }
  }

  function handleLogout() {
    setUser(null);
    localStorage.removeItem(STORAGE_USER_KEY);
    if (screen === 'teacher') {
      setScreen('workspace');
    }
  }

  function resetDraftStateForTopic(targetTopicId: string, targetLevel: WritingLevel) {
    setTopicId(targetTopicId);
    setLevel(targetLevel);
    setPlan(EMPTY_PLAN);
    setFirstDraft('');
    setRewriteText('');
    setStudentNote('');
    setFeedback(null);
    setFeedbackDraftSnapshot('');
    setHintsUsed(0);
    setHighestHintLevel(1);
    setRewriteAttempts(0);
    setPointFixed(false);
    setFixedOnFirstTry(false);
    setCoachError('');
    setSavedRecordId(null);
    setSaveError('');
  }

  function handleStartFreshTopic() {
    const nextTopic = getTopicByLevel(nextRecommendedLevel);
    resetDraftStateForTopic(nextTopic.id, nextTopic.level);
    setScreen('workspace');
    setStep(0);
  }

  function handleSelectTopic(newTopicId: string) {
    const chosen = TOPICS.find((t) => t.id === newTopicId);
    if (!chosen) return;
    if (newTopicId !== topicId) {
      resetDraftStateForTopic(chosen.id, chosen.level);
    }
  }

  async function requestFeedback(targetHintLevel: 1 | 2 | 3) {
    const privacy = detectPersonalInfo(firstDraft);
    if (privacy.hasPersonalInfo) {
      setCoachError(privacy.message);
      return;
    }

    setLoadingCoach(true);
    setCoachError('');
    try {
      const res = await fetch('/api/coach/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicTitle: currentTopic.title,
          discussionQuestion: currentTopic.question,
          hintPictureCaptions: currentTopic.hintPictures.map((p) => p.caption),
          draft: firstDraft,
          level,
          hintLevel: targetHintLevel,
          plan,
        }),
      });
      const data = await res.json();

      if (data.blocked) {
        setCoachError(data.error || privacy.message);
        return;
      }

      if (!res.ok) {
        if (data.fallbackFeedback) {
          setFeedback(data.fallbackFeedback as CoachFeedback);
          setFeedbackDraftSnapshot(firstDraft);
          setHintsUsed((prev) => Math.max(prev + 1, targetHintLevel));
          setHighestHintLevel((prev) => Math.max(prev, targetHintLevel) as 1 | 2 | 3);
          setCoachError(
            data.fallbackFeedback.fallbackNotice ||
              'PencilFriend had trouble connecting, so here is a prepared hint. Your writing is safe.',
          );
          return;
        }
        throw new Error(data.error || 'Could not reach PencilFriend.');
      }

      setFeedback(data.feedback as CoachFeedback);
      setFeedbackDraftSnapshot(firstDraft);
      setHintsUsed((prev) => prev + 1);
      setHighestHintLevel((prev) => Math.max(prev, targetHintLevel) as 1 | 2 | 3);
    } catch (err) {
      setCoachError(
        err instanceof Error
          ? `${err.message} Your writing is safe — please try again.`
          : 'PencilFriend could not respond right now. Your writing is safe.',
      );
    } finally {
      setLoadingCoach(false);
    }
  }

  async function handleCheckRewrite() {
    const privacy = detectPersonalInfo(rewriteText);
    if (privacy.hasPersonalInfo) {
      setCoachError(privacy.message);
      return;
    }

    const attemptNumber = rewriteAttempts + 1;
    setRewriteAttempts(attemptNumber);
    setLoadingCoach(true);
    setCoachError('');

    try {
      const res = await fetch('/api/coach/check-rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicTitle: currentTopic.title,
          discussionQuestion: currentTopic.question,
          originalDraft: firstDraft,
          rewriteText,
          previousFix: feedback?.fix || '',
          previousQuestion: feedback?.question || '',
          previousHighlight: feedback?.highlightText || '',
          level,
          hintLevel: feedback?.hintLevel || 1,
        }),
      });
      const data = await res.json();

      if (data.blocked) {
        setCoachError(data.error || privacy.message);
        return;
      }

      const nextFb: CoachFeedback | undefined = data.feedback || data.fallbackFeedback;
      if (!res.ok && nextFb) {
        setCoachError(
          nextFb.fallbackNotice ||
            'PencilFriend had trouble connecting, so here is a prepared check. Your writing is safe.',
        );
      }

      if (nextFb) {
        setFeedback(nextFb);
        if (nextFb.isFixed) {
          setPointFixed(true);
          if (attemptNumber === 1 && highestHintLevel === 1) {
            setFixedOnFirstTry(true);
          }
        } else {
          setHintsUsed((prev) => prev + 1);
          setHighestHintLevel((prev) => Math.max(prev, nextFb.hintLevel) as 1 | 2 | 3);
        }
      }
    } catch {
      setCoachError('Could not connect to PencilFriend. Your revised text is safe.');
    } finally {
      setLoadingCoach(false);
    }
  }

  async function performSaveRecord(activeUser: UserAccount) {
    setSavingRecord(true);
    setSaveError('');
    const finalParagraph = rewriteText.trim() || firstDraft.trim();
    const aiHelpSummary = `AI helped me with ${hintsUsed} hint${hintsUsed === 1 ? '' : 's'} (Hint Level ${highestHintLevel} / 3).`;

    try {
      const res = await fetch('/api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentEmail: activeUser.email,
          studentName: activeUser.name,
          topicId: currentTopic.id,
          topicTitle: currentTopic.title,
          level,
          nextLevel: nextRecommendedLevel,
          hintsUsed,
          highestHintLevel,
          firstDraft: firstDraft.trim(),
          finalText: finalParagraph,
          studentNote: studentNote.trim() || 'Reviewed and improved my paragraph.',
          aiHelpSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save record.');
      }
      setSavedRecordId(data.record.id);
      setRecordsRefreshKey((k) => k + 1);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save your record.');
    } finally {
      setSavingRecord(false);
    }
  }

  function handleSaveRecordClick() {
    if (!user) {
      setPendingSaveAfterLogin(true);
      setLoginOpen(true);
      return;
    }
    void performSaveRecord(user);
  }

  function handleStepBack() {
    if (step <= 1) {
      setStep(0);
      return;
    }
    setStep((step - 1) as StepNumber);
  }

  function handleStepNext() {
    if (step === 1) {
      setStep(2);
      return;
    }
    if (step === 2) {
      const privacy = detectPersonalInfo(firstDraft);
      if (privacy.hasPersonalInfo) return;
      setStep(3);
      if (!feedback || feedbackDraftSnapshot !== firstDraft) {
        void requestFeedback(1);
      }
      return;
    }
    if (step === 3) {
      if (!rewriteText.trim()) {
        setRewriteText(firstDraft);
      }
      setStep(4);
      return;
    }
    if (step === 4) {
      const privacy = detectPersonalInfo(rewriteText);
      if (privacy.hasPersonalInfo) return;
      setStep(5);
    }
  }

  function handleRequestMoreHint() {
    const nextHint = Math.min(3, (feedback?.hintLevel || 1) + 1) as 1 | 2 | 3;
    void requestFeedback(nextHint);
  }

  return (
    <div className="min-h-screen bg-[#ECE3D8] text-[#2B211A]">
      <TopBar
        screen={screen}
        step={step}
        level={level}
        user={user}
        onGoHome={() => {
          setScreen('workspace');
          setStep(0);
        }}
        onNavigateScreen={(nextScreen) => {
          if (nextScreen === 'teacher' && !user?.isTeacher) return;
          setScreen(nextScreen);
          if (nextScreen === 'workspace') {
            setStep(0);
          }
        }}
        onOpenLogin={() => setLoginOpen(true)}
        onLogout={handleLogout}
      />

      {screen === 'workspace' && step === 0 && (
        <StartScreen
          selectedTopicId={topicId}
          level={level}
          hasInProgressDraft={firstDraft.trim().length > 0}
          onSelectTopic={handleSelectTopic}
          onStart={() => {
            setScreen('workspace');
            setStep(1);
          }}
          onResume={() => {
            setScreen('workspace');
            setStep(2);
          }}
        />
      )}

      {screen === 'workspace' && step !== 0 && (
        <WritingWorkspace
          step={step}
          topic={currentTopic}
          level={level}
          user={user}
          plan={plan}
          firstDraft={firstDraft}
          rewriteText={rewriteText}
          feedback={feedback}
          hintsUsed={hintsUsed}
          highestHintLevel={highestHintLevel}
          fixedOnFirstTry={fixedOnFirstTry}
          pointFixed={pointFixed}
          studentNote={studentNote}
          loadingCoach={loadingCoach}
          coachError={coachError}
          savedRecordId={savedRecordId}
          savingRecord={savingRecord}
          saveError={saveError}
          nextRecommendedLevel={nextRecommendedLevel}
          onUpdatePlan={(field, value) =>
            setPlan((prev) => ({ ...prev, [field]: value }))
          }
          onUpdateFirstDraft={setFirstDraft}
          onUpdateRewriteText={setRewriteText}
          onUpdateStudentNote={setStudentNote}
          onBack={handleStepBack}
          onNext={handleStepNext}
          onRequestMoreHint={handleRequestMoreHint}
          onCheckRewrite={handleCheckRewrite}
          onSaveRecord={handleSaveRecordClick}
          onViewRecords={() => setScreen('records')}
          onStartNewTopic={handleStartFreshTopic}
        />
      )}

      {(screen === 'records' || screen === 'teacher') && (
        <RecordsView
          mode={screen}
          user={user}
          refreshKey={recordsRefreshKey}
          onOpenLogin={() => setLoginOpen(true)}
          onStartWriting={() => {
            setScreen('workspace');
            setStep(0);
          }}
        />
      )}

      <LoginModal
        open={loginOpen}
        onClose={() => {
          setLoginOpen(false);
          setPendingSaveAfterLogin(false);
        }}
        onSuccess={handleLoginSuccess}
      />
    </div>
  );
}
