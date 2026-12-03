import type { PrivacyCheckResult } from '../types.ts';

export const PRIVACY_WARNING_MESSAGE =
  'Please do not write your real name, school, phone number, or address. Rewrite without them.';

const NAME_PATTERNS: RegExp[] = [
  /\bmy\s+name\s+is\s+[A-Za-z가-힣]+/i,
  /\bi\s+am\s+(?:kim|lee|park|choi|jung|kang|cho|yoon|jang|lim|han|oh|seo|shin|kwon|hwang|ahn|song|jeon|hong)\s+[A-Za-z]+/i,
  /\b(?:kim|lee|park|choi|jung|kang|yoon|jang|lim|han)\s+(?:minjun|seoyeon|jihoon|jimin|yujin|seojun|haeun|doyun|soyeon|minsu|jihyun|hyunwoo)\b/i,
  /\bcall\s+me\s+[A-Z][a-z]+\s+[A-Z][a-z]+/,
  /내\s*이름은\s*[가-힣A-Za-z]+/,
  /제\s*이름은\s*[가-힣A-Za-z]+/,
];

const SCHOOL_PATTERNS: RegExp[] = [
  /\b[A-Za-z]+\s+(?:middle|high|elementary)\s+school\b/i,
  /\bmiddle\s+school\b/i,
  /\bhigh\s+school\b/i,
  /\belementary\s+school\b/i,
  /[가-힣]{1,10}(?:초등학교|중학교|고등학교)/,
];

const PHONE_PATTERNS: RegExp[] = [
  /\b01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}\b/,
  /\b0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}\b/,
  /\b\d{3}[-.\s]\d{3,4}[-.\s]\d{4}\b/,
  /\b(?:phone|cell|mobile|tel)\s*(?:number\s*)?(?:is|:)?\s*\d{3,}/i,
  /전화번호/,
];

const ADDRESS_PATTERNS: RegExp[] = [
  /\b\d{1,5}\s+[A-Za-z0-9.\s]{2,25}\b(?:street|st\.?|road|rd\.?|avenue|ave\.?|boulevard|blvd\.?|lane|ln\.?|drive|dr\.?|apt\.?|apartment)\b/i,
  /\bmy\s+address\s+is\b/i,
  /\bi\s+live\s+at\s+\d+/i,
  /[가-힣]{1,8}(?:시|도)\s+[가-힣]{1,8}(?:구|군|시)\s+[가-힣0-9]{1,12}(?:동|로|길)/,
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/,
];

export function detectPersonalInfo(text: string): PrivacyCheckResult {
  const cleaned = text.trim();
  if (!cleaned) {
    return {
      hasPersonalInfo: false,
      reasons: [],
      message: '',
    };
  }

  const reasons: string[] = [];

  if (NAME_PATTERNS.some((pattern) => pattern.test(cleaned))) {
    reasons.push('real name');
  }
  if (SCHOOL_PATTERNS.some((pattern) => pattern.test(cleaned))) {
    reasons.push('school name');
  }
  if (PHONE_PATTERNS.some((pattern) => pattern.test(cleaned))) {
    reasons.push('phone number');
  }
  if (ADDRESS_PATTERNS.some((pattern) => pattern.test(cleaned))) {
    reasons.push('address or email');
  }

  return {
    hasPersonalInfo: reasons.length > 0,
    reasons,
    message: reasons.length > 0 ? PRIVACY_WARNING_MESSAGE : '',
  };
}
