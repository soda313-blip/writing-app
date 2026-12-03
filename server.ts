import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { detectPersonalInfo, PRIVACY_WARNING_MESSAGE } from './src/utils/privacy.ts';
import type { CoachFeedback, FeedbackFocusArea, LearningRecord, WritingLevel } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const TEACHER_EMAIL = (process.env.TEACHER_EMAIL || 'SodaPopper313@gmail.com').trim().toLowerCase();
const DATA_DIR = path.join(__dirname, 'data');
const RECORDS_FILE = path.join(DATA_DIR, 'records.json');

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const INITIAL_SAMPLE_RECORDS: LearningRecord[] = [
  {
    id: 'rec-sample-1',
    studentEmail: 'student.a@writeon.edu',
    studentName: 'Student A',
    date: '2026-11-24T09:30:00.000Z',
    topicId: 'my-weekend',
    topicTitle: 'My Weekend',
    level: 2,
    nextLevel: 3,
    hintsUsed: 1,
    highestHintLevel: 1,
    firstDraft: 'Last weekend I go to the park with my friend. We played soccer. It was fun because we won.',
    finalText: 'Last weekend, I went to the park with my friend. We played soccer for two hours. It was fun because we won. After that, we ate ice cream.',
    studentNote: 'I changed "go" to "went" for past tense and added one more sentence at the end.',
    aiHelpSummary: 'AI helped me with 1 hint (Hint Level 1 · Highlighted location).',
  },
  {
    id: 'rec-sample-2',
    studentEmail: 'student.b@writeon.edu',
    studentName: 'Student B',
    date: '2026-11-25T14:15:00.000Z',
    topicId: 'my-weekend',
    topicTitle: 'My Weekend',
    level: 1,
    nextLevel: 1,
    hintsUsed: 3,
    highestHintLevel: 3,
    firstDraft: "Last weekend, I went to my grandma's house. I ate with my family. It was good because delicious.",
    finalText: "Last weekend, I went to my grandma's house. I ate warm noodles with my family. It was good because the food was delicious. I want to visit again soon.",
    studentNote: 'I added "the food was" after "because" so the sentence is complete.',
    aiHelpSummary: 'AI helped me with 3 hints (Hint Level 3 · Pattern example).',
  },
];

function ensureRecordsStore(): LearningRecord[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(RECORDS_FILE)) {
      fs.writeFileSync(RECORDS_FILE, JSON.stringify(INITIAL_SAMPLE_RECORDS, null, 2), 'utf-8');
      return [...INITIAL_SAMPLE_RECORDS];
    }
    const raw = fs.readFileSync(RECORDS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...INITIAL_SAMPLE_RECORDS];
  } catch {
    return [...INITIAL_SAMPLE_RECORDS];
  }
}

function saveRecordsStore(records: LearningRecord[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(RECORDS_FILE, JSON.stringify(records, null, 2), 'utf-8');
}

function sanitizeBannedWords(text: string): string {
  return text
    .replace(/\bwrong\b/gi, 'tricky')
    .replace(/\bbad\b/gi, 'unclear')
    .replace(/\bmistakes?\b/gi, 'parts to improve');
}

function pickBestHighlight(draft: string, candidate?: string): string {
  const trimmedDraft = draft.trim();
  if (!trimmedDraft) return '';
  if (candidate && candidate.trim().length >= 2 && trimmedDraft.toLowerCase().includes(candidate.trim().toLowerCase())) {
    const idx = trimmedDraft.toLowerCase().indexOf(candidate.trim().toLowerCase());
    return trimmedDraft.slice(idx, idx + candidate.trim().length);
  }
  const sentences = trimmedDraft.split(/(?<=[.!?])\s+/).filter(Boolean);
  return sentences[0] || trimmedDraft.slice(0, 60);
}

function buildFallbackFeedback(draft: string, hintLevel: 1 | 2 | 3): CoachFeedback {
  const sentences = draft
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
  const firstSentence = sentences[0] || draft.trim().slice(0, 50);
  const lastSentence = sentences[sentences.length - 1] || firstSentence;

  if (sentences.length < 3) {
    return {
      praise: 'You started your story clearly! ✏️',
      fix: hintLevel === 1 ? 'Look at the end of your paragraph.' : 'Your paragraph needs one more detail or reason.',
      question:
        hintLevel === 3
          ? 'Can you add a reason sentence with "because"?'
          : 'Why did you enjoy it? Can you add one more sentence?',
      highlightText: lastSentence,
      koreanHint:
        '칭찬: 이야기를 잘 시작했어요! 고칠 점: 문단 끝에 이유나 자세한 내용을 한 문장 더 써 보세요. 질문: 왜 좋았는지 "because"를 사용해 한 문장 더 쓸 수 있나요?',
      focusArea: 'missing_parts',
      hintLevel,
      examplePattern:
        hintLevel === 3 ? 'Pattern example: "It was exciting because we tried something new."' : undefined,
      isFallback: true,
      fallbackNotice: 'PencilFriend had trouble connecting, so here is a prepared coaching hint. Your writing is safe.',
    };
  }

  return {
    praise: 'Great effort writing full sentences! ✏️',
    fix:
      hintLevel === 1
        ? 'Check the verbs in your first sentence.'
        : 'Check if your action word matches the past time.',
    question: 'Did this happen in the past? Check the verb form.',
    highlightText: firstSentence,
    koreanHint:
      '칭찬: 완전한 문장으로 잘 썼어요! 고칠 점: 첫 문장의 동사가 과거 시제에 맞는지 확인해 보세요. 질문: 지난 일이라면 동사를 어떤 형태로 바꿔야 할까요?',
    focusArea: 'grammar',
    hintLevel,
    examplePattern:
      hintLevel === 3 ? 'Pattern example: "Yesterday, I walked to the library with my sister."' : undefined,
    isFallback: true,
    fallbackNotice: 'PencilFriend had trouble connecting, so here is a prepared coaching hint. Your writing is safe.',
  };
}

function getSystemInstruction(level: WritingLevel, hintLevel: 1 | 2 | 3): string {
  const ladderInstruction =
    hintLevel === 1
      ? 'HINT LEVEL 1 (Mark the place): Point to ONE spot in the student text using highlightText. Do NOT name grammar labels yet. Gently guide them to notice that spot.'
      : hintLevel === 2
        ? 'HINT LEVEL 2 (Name the problem with a question): Focus on the same single point, name the simple problem (e.g., past tense, missing subject, missing reason), and end with one clear guiding question.'
        : 'HINT LEVEL 3 (Pattern with a DIFFERENT sentence): Focus on the same single point and provide examplePattern using a COMPLETELY DIFFERENT topic/sentence that shows the same pattern. NEVER rewrite or show the student’s corrected sentence.';

  return `You are "PencilFriend", a warm, friendly English writing friend (NOT a strict teacher or judge) for Korean middle school students (grades 1-3, CEFR A2-B1, current scaffolding Level ${level}/5).

STRICT RULES:
1. NEVER rewrite the student's text. NEVER show the corrected version of the student's sentence anywhere in praise, fix, question, or examplePattern.
2. Focus on ONLY ONE point at a time. Priority order: (1) meaning -> (2) missing parts (PEAL / reason) -> (3) grammar -> (4) spelling.
3. Tone: Warm, encouraging, simple CEFR A2 English. Keep EVERY English sentence under 12 words. Use at most ONE emoji across the entire response.
4. NEVER use the words "wrong", "bad", "mistake", or any numeric score or grade.
5. If you are unsure about meaning, say "I think..." and suggest checking a dictionary or textbook.
6. Order MUST be:
   - praise: One specific praise about what the student did well.
   - fix: One short sentence pointing to the single area to improve.
   - question: One friendly question that helps the student fix it themselves.
7. highlightText: Copy an EXACT short substring (phrase or single sentence) from the student's draft so the app can highlight it.
8. koreanHint: Provide a short, friendly Korean translation of your praise, fix, and question for students who click "한국어 도움". Do NOT include the corrected English sentence in Korean either.
9. ${ladderInstruction}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '200kb' }));

  // Session role check (never exposes teacher email to client bundle)
  app.post('/api/auth/session', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';

    if (!email || !email.includes('@') || email.length > 120) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const normalizedEmail = email.toLowerCase();
    const displayName = (name || email.split('@')[0]).slice(0, 60);
    const isTeacher = normalizedEmail === TEACHER_EMAIL;

    return res.json({
      email: normalizedEmail,
      name: displayName,
      isTeacher,
    });
  });

  // Get learning records: teacher email sees all (read-only); student sees only their own
  app.get('/api/records', (req, res) => {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) {
      return res.status(401).json({ error: 'Sign in to view learning records.' });
    }

    const allRecords = ensureRecordsStore().sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );

    if (email === TEACHER_EMAIL) {
      return res.json({
        role: 'teacher',
        readOnly: true,
        records: allRecords,
      });
    }

    const ownRecords = allRecords.filter((rec) => rec.studentEmail.toLowerCase() === email);
    return res.json({
      role: 'student',
      readOnly: false,
      records: ownRecords,
    });
  });

  // Save a student learning record
  app.post('/api/records', (req, res) => {
    const body = req.body ?? {};
    const studentEmail = typeof body.studentEmail === 'string' ? body.studentEmail.trim().toLowerCase() : '';
    const studentName = typeof body.studentName === 'string' ? body.studentName.trim().slice(0, 60) : '';
    const topicId = typeof body.topicId === 'string' ? body.topicId.trim().slice(0, 60) : '';
    const topicTitle = typeof body.topicTitle === 'string' ? body.topicTitle.trim().slice(0, 100) : '';
    const firstDraft = typeof body.firstDraft === 'string' ? body.firstDraft.trim().slice(0, 2500) : '';
    const finalText = typeof body.finalText === 'string' ? body.finalText.trim().slice(0, 2500) : '';
    const studentNote = typeof body.studentNote === 'string' ? body.studentNote.trim().slice(0, 1000) : '';
    const aiHelpSummary = typeof body.aiHelpSummary === 'string' ? body.aiHelpSummary.trim().slice(0, 300) : '';
    const level = Number(body.level) as WritingLevel;
    const nextLevel = Number(body.nextLevel) as WritingLevel;
    const hintsUsed = Math.max(0, Math.min(20, Number(body.hintsUsed) || 0));
    const highestHintLevel = ([1, 2, 3].includes(Number(body.highestHintLevel))
      ? Number(body.highestHintLevel)
      : 1) as 1 | 2 | 3;

    if (!studentEmail || !topicTitle || !firstDraft || !finalText) {
      return res.status(400).json({ error: 'Missing required record fields.' });
    }

    const validLevel = ([1, 2, 3, 4, 5].includes(level) ? level : 1) as WritingLevel;
    const validNextLevel = ([1, 2, 3, 4, 5].includes(nextLevel) ? nextLevel : validLevel) as WritingLevel;

    const newRecord: LearningRecord = {
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      studentEmail,
      studentName: studentName || studentEmail.split('@')[0],
      date: new Date().toISOString(),
      topicId,
      topicTitle,
      level: validLevel,
      nextLevel: validNextLevel,
      hintsUsed,
      highestHintLevel,
      firstDraft,
      finalText,
      studentNote: studentNote || 'Reviewed and revised my paragraph.',
      aiHelpSummary:
        aiHelpSummary || `AI helped me with ${hintsUsed} hint${hintsUsed === 1 ? '' : 's'} (Hint Level ${highestHintLevel}).`,
    };

    const records = ensureRecordsStore();
    records.unshift(newRecord);
    saveRecordsStore(records);

    return res.status(201).json({ record: newRecord });
  });

  // Step 3: Request one-point feedback from PencilFriend
  app.post('/api/coach/feedback', async (req, res) => {
    const topicTitle = typeof req.body?.topicTitle === 'string' ? req.body.topicTitle.trim() : 'Discussion';
    const discussionQuestion =
      typeof req.body?.discussionQuestion === 'string' ? req.body.discussionQuestion.trim() : topicTitle;
    const hintPictureCaptions: string[] = Array.isArray(req.body?.hintPictureCaptions)
      ? req.body.hintPictureCaptions.filter((x: unknown): x is string => typeof x === 'string').slice(0, 4)
      : [];
    const draft = typeof req.body?.draft === 'string' ? req.body.draft.trim() : '';
    const level = ([1, 2, 3, 4, 5].includes(Number(req.body?.level)) ? Number(req.body.level) : 2) as WritingLevel;
    const hintLevel = ([1, 2, 3].includes(Number(req.body?.hintLevel)) ? Number(req.body.hintLevel) : 1) as 1 | 2 | 3;

    if (!draft) {
      return res.status(400).json({ error: 'Please write a short draft first.' });
    }

    // Server-side privacy guardrail: NEVER send personal info to AI
    const privacy = detectPersonalInfo(draft);
    if (privacy.hasPersonalInfo) {
      return res.status(400).json({
        blocked: true,
        error: PRIVACY_WARNING_MESSAGE,
        reasons: privacy.reasons,
      });
    }

    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY is not configured');
      }

      const pictureContext =
        hintPictureCaptions.length > 0
          ? `\nVisual hint pictures shown next to your feedback: ${hintPictureCaptions.join(' / ')}`
          : '';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Discussion Question (Level ${level}/5): "${discussionQuestion}"${pictureContext}\nHint Step: Hint ${hintLevel} of 3\n\nStudent's Blind Draft:\n"""\n${draft}\n"""\n\nGive one-point PEAL feedback following PencilFriend's rules.`,
        config: {
          systemInstruction: getSystemInstruction(level, hintLevel),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              praise: {
                type: Type.STRING,
                description: 'One short specific praise (under 12 words).',
              },
              fix: {
                type: Type.STRING,
                description: 'One short point to improve without showing the corrected sentence (under 12 words).',
              },
              question: {
                type: Type.STRING,
                description: 'One short friendly question helping the student fix it (under 12 words).',
              },
              highlightText: {
                type: Type.STRING,
                description: 'Exact short substring copied verbatim from the student draft to highlight.',
              },
              koreanHint: {
                type: Type.STRING,
                description: 'Friendly Korean translation of praise, fix, and question without giving the corrected English sentence.',
              },
              focusArea: {
                type: Type.STRING,
                description: 'One of: meaning, missing_parts, grammar, spelling',
              },
              examplePattern: {
                type: Type.STRING,
                description:
                  'Only for Hint 3: one example sentence on a DIFFERENT topic showing the same pattern. Empty string for Hint 1 and Hint 2.',
              },
            },
            required: ['praise', 'fix', 'question', 'highlightText', 'koreanHint', 'focusArea'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText);
      const validAreas: FeedbackFocusArea[] = ['meaning', 'missing_parts', 'grammar', 'spelling'];
      const focusArea: FeedbackFocusArea = validAreas.includes(parsed.focusArea) ? parsed.focusArea : 'grammar';

      const feedback: CoachFeedback = {
        praise: sanitizeBannedWords(String(parsed.praise || 'You shared a clear idea! ✏️')),
        fix: sanitizeBannedWords(String(parsed.fix || 'Look closely at the highlighted part.')),
        question: sanitizeBannedWords(String(parsed.question || 'How can you make this part clearer?')),
        highlightText: pickBestHighlight(draft, parsed.highlightText),
        koreanHint: String(parsed.koreanHint || '칭찬과 질문을 읽고 강조된 부분을 다시 고쳐 써 보세요.'),
        focusArea,
        hintLevel,
        examplePattern:
          hintLevel === 3 && typeof parsed.examplePattern === 'string' && parsed.examplePattern.trim()
            ? sanitizeBannedWords(parsed.examplePattern.trim())
            : undefined,
      };

      return res.json({ feedback });
    } catch (err) {
      console.error('PencilFriend feedback error:', err);
      const fallbackFeedback = buildFallbackFeedback(draft, hintLevel);
      return res.status(503).json({
        error: 'PencilFriend could not reach the AI service right now.',
        fallbackFeedback,
      });
    }
  });

  // Step 4: Check the student's rewrite & advance Hint Ladder if still needed
  app.post('/api/coach/check-rewrite', async (req, res) => {
    const topicTitle = typeof req.body?.topicTitle === 'string' ? req.body.topicTitle.trim() : 'Discussion';
    const discussionQuestion =
      typeof req.body?.discussionQuestion === 'string' ? req.body.discussionQuestion.trim() : topicTitle;
    const originalDraft = typeof req.body?.originalDraft === 'string' ? req.body.originalDraft.trim() : '';
    const rewriteText = typeof req.body?.rewriteText === 'string' ? req.body.rewriteText.trim() : '';
    const previousFix = typeof req.body?.previousFix === 'string' ? req.body.previousFix.trim() : '';
    const previousQuestion = typeof req.body?.previousQuestion === 'string' ? req.body.previousQuestion.trim() : '';
    const previousHighlight = typeof req.body?.previousHighlight === 'string' ? req.body.previousHighlight.trim() : '';
    const level = ([1, 2, 3, 4, 5].includes(Number(req.body?.level)) ? Number(req.body.level) : 2) as WritingLevel;
    const currentHintLevel = ([1, 2, 3].includes(Number(req.body?.hintLevel))
      ? Number(req.body.hintLevel)
      : 1) as 1 | 2 | 3;

    if (!rewriteText) {
      return res.status(400).json({ error: 'Please write your revised paragraph first.' });
    }

    const privacy = detectPersonalInfo(rewriteText);
    if (privacy.hasPersonalInfo) {
      return res.status(400).json({
        blocked: true,
        error: PRIVACY_WARNING_MESSAGE,
        reasons: privacy.reasons,
      });
    }

    const nextHintLevel = Math.min(3, currentHintLevel + 1) as 1 | 2 | 3;

    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY is not configured');
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Discussion Question (Level ${level}/5): "${discussionQuestion}"
Original draft:
"""
${originalDraft}
"""

Previous coaching point:
- Highlighted part: "${previousHighlight}"
- Fix hint: "${previousFix}"
- Question: "${previousQuestion}"

Student's Rewrite:
"""
${rewriteText}
"""

Evaluate ONLY whether the student meaningfully fixed that ONE previous point.
- If YES (isFixed = true): celebrate warmly with specific praise, set fix to "You fixed the target point nicely." and question to "Are you ready to compare your Before and After?"
- If NO (isFixed = false): give Hint ${nextHintLevel} of 3 on the SAME point. NEVER give the corrected student sentence! If Hint 3, include examplePattern using a DIFFERENT sentence on another topic.`,
        config: {
          systemInstruction: getSystemInstruction(level, nextHintLevel),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isFixed: {
                type: Type.BOOLEAN,
                description: 'True if the student fixed the one target point from the previous hint.',
              },
              praise: { type: Type.STRING },
              fix: { type: Type.STRING },
              question: { type: Type.STRING },
              highlightText: { type: Type.STRING },
              koreanHint: { type: Type.STRING },
              focusArea: { type: Type.STRING },
              examplePattern: { type: Type.STRING },
            },
            required: ['isFixed', 'praise', 'fix', 'question', 'highlightText', 'koreanHint', 'focusArea'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '').trim());
      const isFixed = Boolean(parsed.isFixed);
      const validAreas: FeedbackFocusArea[] = ['meaning', 'missing_parts', 'grammar', 'spelling'];
      const focusArea: FeedbackFocusArea = validAreas.includes(parsed.focusArea) ? parsed.focusArea : 'grammar';

      const feedback: CoachFeedback = {
        isFixed,
        praise: sanitizeBannedWords(
          String(parsed.praise || (isFixed ? 'Awesome work fixing that sentence! ✏️' : 'Nice try updating your draft!')),
        ),
        fix: sanitizeBannedWords(
          String(parsed.fix || (isFixed ? 'Your target point is fixed.' : 'Let us look at that same spot again.')),
        ),
        question: sanitizeBannedWords(
          String(parsed.question || (isFixed ? 'Ready to see your Before and After?' : 'Can you try changing that one part?')),
        ),
        highlightText: isFixed ? '' : pickBestHighlight(rewriteText, parsed.highlightText || previousHighlight),
        koreanHint: String(
          parsed.koreanHint ||
            (isFixed
              ? '잘했어요! 목표한 부분을 아주 자연스럽게 고쳤어요. 이제 마지막 단계로 넘어가 볼까요?'
              : '조금만 더 다듬어 볼까요? 강조된 부분을 다시 살펴보고 질문에 맞게 고쳐 보세요.'),
        ),
        focusArea,
        hintLevel: isFixed ? currentHintLevel : nextHintLevel,
        examplePattern:
          !isFixed && nextHintLevel === 3 && typeof parsed.examplePattern === 'string' && parsed.examplePattern.trim()
            ? sanitizeBannedWords(parsed.examplePattern.trim())
            : undefined,
      };

      return res.json({ feedback });
    } catch (err) {
      console.error('PencilFriend check-rewrite error:', err);
      const changed = rewriteText.trim().toLowerCase() !== originalDraft.trim().toLowerCase();
      const fallbackFeedback: CoachFeedback = changed
        ? {
            isFixed: true,
            praise: 'You revised your draft thoughtfully! ✏️',
            fix: 'PencilFriend is offline right now, so double-check your verb and spelling once more.',
            question: 'Ready to review your Before and After in Step 5?',
            highlightText: '',
            koreanHint: '초안을 직접 수정했어요! AI 연결이 잠시 불안정하니 동사와 철자를 한 번 더 확인하고 마지막 단계로 넘어가 보세요.',
            focusArea: 'grammar',
            hintLevel: currentHintLevel,
            isFallback: true,
            fallbackNotice: 'PencilFriend had trouble connecting, so here is a prepared check. Your writing is safe.',
          }
        : buildFallbackFeedback(rewriteText, nextHintLevel);

      return res.status(503).json({
        error: 'PencilFriend could not reach the AI service right now.',
        fallbackFeedback,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Write on! server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
