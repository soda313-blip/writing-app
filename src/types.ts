export type WritingLevel = 1 | 2 | 3 | 4 | 5;

export type StepNumber = 0 | 1 | 2 | 3 | 4 | 5;

export type AppScreen = 'workspace' | 'records' | 'teacher';

export interface UserAccount {
  email: string;
  name: string;
  isTeacher: boolean;
}

export interface PlanNotes {
  opinion: string;
  example: string;
  reason: string;
  closing: string;
}

export interface HintPicture {
  id: string;
  caption: string;
  korean: string;
  imageUrl: string;
  imageAlt: string;
}

export interface DiscussionTopic {
  id: string;
  level: WritingLevel;
  difficultyLabel: string;
  category: string;
  title: string;
  question: string;
  koreanQuestion: string;
  hintPictures: HintPicture[];
  sampleParagraph: string;
}

export type FeedbackFocusArea = 'meaning' | 'missing_parts' | 'grammar' | 'spelling';

export interface CoachFeedback {
  praise: string;
  fix: string;
  question: string;
  highlightText: string;
  koreanHint: string;
  focusArea: FeedbackFocusArea;
  hintLevel: 1 | 2 | 3;
  examplePattern?: string;
  isFixed?: boolean;
  isFallback?: boolean;
  fallbackNotice?: string;
}

export interface LearningRecord {
  id: string;
  studentEmail: string;
  studentName: string;
  date: string;
  topicId: string;
  topicTitle: string;
  level: WritingLevel;
  nextLevel: WritingLevel;
  hintsUsed: number;
  highestHintLevel: 1 | 2 | 3;
  firstDraft: string;
  finalText: string;
  studentNote: string;
  aiHelpSummary: string;
}

export interface PrivacyCheckResult {
  hasPersonalInfo: boolean;
  reasons: string[];
  message: string;
}
