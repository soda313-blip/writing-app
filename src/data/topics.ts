import type { DiscussionTopic, WritingLevel } from '../types.ts';

export interface LevelGuide {
  level: WritingLevel;
  label: string;
}

export const LEVEL_GUIDES: Record<WritingLevel, LevelGuide> = {
  1: { level: 1, label: 'Easy' },
  2: { level: 2, label: 'Basic' },
  3: { level: 3, label: 'Intermediate' },
  4: { level: 4, label: 'Challenging' },
  5: { level: 5, label: 'Advanced' },
};

const IMG_PARK = '/src/assets/images/topic_weekend_park_1795743998645.jpg';
const IMG_HOMEWORK = '/src/assets/images/hint_homework_desk_1795746143958.jpg';
const IMG_PHONE_BREAK = '/src/assets/images/hint_smartphone_break_1795746144956.jpg';
const IMG_CLUB = '/src/assets/images/topic_after_school_1795744001362.jpg';
const IMG_FAMILY_DINNER = '/src/assets/images/vocab_family_dinner_1795744003667.jpg';
const IMG_FOOD_TABLE = '/src/assets/images/topic_favorite_food_1795744001362.jpg';
const IMG_REUSABLE = '/src/assets/images/hint_reusable_cafe_1795746146247.jpg';
const IMG_TABLET_NOTE = '/src/assets/images/hint_digital_tablet_1795746146346.jpg';
const IMG_LIBRARY = '/src/assets/images/vocab_library_1795744004006.jpg';

export const TOPICS: DiscussionTopic[] = [
  {
    id: 'weekend-homework',
    level: 1,
    difficultyLabel: 'Easy',
    category: 'Weekend Life',
    title: 'Weekend Homework',
    question: 'Should students have less homework on weekends?',
    koreanQuestion: '주말에는 학생들의 숙제가 더 적어야 할까요?',
    hintPictures: [
      {
        id: 'hw-1',
        caption: 'Rest & outdoor play',
        korean: '휴식과 야외 활동',
        imageUrl: IMG_PARK,
        imageAlt: 'Sunny park with green field and people relaxing outdoors',
      },
      {
        id: 'hw-2',
        caption: 'Weekend study desk',
        korean: '주말 책상 위 숙제',
        imageUrl: IMG_HOMEWORK,
        imageAlt: 'Wooden study desk with open workbooks, notebook, and clock',
      },
    ],
    sampleParagraph:
      'I think students should have less homework on weekends. On Saturday, many students want to rest or play outside with friends. Too much homework makes us tired because we already study all week. With a light workload, we can recharge and focus better on Monday.',
  },
  {
    id: 'school-smartphones',
    level: 2,
    difficultyLabel: 'Basic',
    category: 'School Rules',
    title: 'Smartphones at Break',
    question: 'Should middle schools allow smartphones during break time?',
    koreanQuestion: '중학교 쉬는 시간에 스마트폰 사용을 허용해야 할까요?',
    hintPictures: [
      {
        id: 'sp-1',
        caption: 'Phones vs. chatting in the hall',
        korean: '복도에서의 쉬는 시간',
        imageUrl: IMG_PHONE_BREAK,
        imageAlt: 'School hallway bench with a smartphone and students talking nearby',
      },
      {
        id: 'sp-2',
        caption: 'Offline hobbies with friends',
        korean: '친구들과 오프라인 활동',
        imageUrl: IMG_CLUB,
        imageAlt: 'Sunlit classroom with guitar, sketchbook, and friends together',
      },
    ],
    sampleParagraph:
      'In my opinion, schools should limit smartphones during short break times. Without phones, students talk more and share hobbies with classmates in the hallway. Face-to-face breaks are healthier because they rest our eyes and build real friendships. Therefore, keeping phones away helps everyone enjoy school life more.',
  },
  {
    id: 'family-meals',
    level: 3,
    difficultyLabel: 'Intermediate',
    category: 'Family Habits',
    title: 'Eating Together',
    question: 'Is eating meals together as a family still important today?',
    koreanQuestion: '오늘날에도 가족이 함께 식사하는 것이 여전히 중요할까요?',
    hintPictures: [
      {
        id: 'fm-1',
        caption: 'Home-cooked meal together',
        korean: '함께 나누는 집밥',
        imageUrl: IMG_FAMILY_DINNER,
        imageAlt: 'Warm home-cooked meal with rice, soup, and side dishes',
      },
      {
        id: 'fm-2',
        caption: 'Sharing dishes & stories',
        korean: '음식과 하루 이야기 나누기',
        imageUrl: IMG_FOOD_TABLE,
        imageAlt: 'Wooden table with noodles, dumplings, and fruit ready to share',
      },
    ],
    sampleParagraph:
      'I believe eating meals together as a family is still very important today. Even when everyone is busy, dinner gives us a chance to share our daily stories. Talking over a warm meal reduces stress because we feel supported by our parents and siblings. For this reason, families should try to eat together at least a few times a week.',
  },
  {
    id: 'plastic-cup-ban',
    level: 4,
    difficultyLabel: 'Challenging',
    category: 'Environment',
    title: 'Single-Use Plastic Ban',
    question: 'Should cities ban single-use plastic cups in cafes and stores?',
    koreanQuestion: '도시의 카페와 가게에서 일회용 플라스틱 컵을 금지해야 할까요?',
    hintPictures: [
      {
        id: 'pl-1',
        caption: 'Reusable mug vs. plastic cup',
        korean: '다회용 컵과 일회용 플라스틱 컵',
        imageUrl: IMG_REUSABLE,
        imageAlt: 'Reusable ceramic travel mug beside a green plant and a plastic cup in background',
      },
      {
        id: 'pl-2',
        caption: 'Clean green neighborhood parks',
        korean: '깨끗한 공원과 자연환경',
        imageUrl: IMG_PARK,
        imageAlt: 'Clean green park with trees and walking paths',
      },
    ],
    sampleParagraph:
      'Cities should ban single-use plastic cups in cafes to protect the environment. Millions of plastic cups are thrown away every day after only a few minutes of use. Using reusable mugs may feel less convenient at first, but it is worth it because plastic waste pollutes parks and oceans for decades. If stores offer small discounts for tumblers, more people will build a greener habit.',
  },
  {
    id: 'ai-and-thinking',
    level: 5,
    difficultyLabel: 'Advanced',
    category: 'AI & Learning',
    title: 'AI Tools & Thinking',
    question: 'Can AI tools make students better writers, or do they weaken our own thinking?',
    koreanQuestion: 'AI 도구가 학생들의 글쓰기를 더 잘하게 만들까요, 아니면 스스로 생각하는 힘을 약하게 만들까요?',
    hintPictures: [
      {
        id: 'ai-1',
        caption: 'Digital tools & handwritten drafts',
        korean: '디지털 도구와 직접 쓰는 노트',
        imageUrl: IMG_TABLET_NOTE,
        imageAlt: 'Digital tablet resting beside a handwritten paper notebook and pencil',
      },
      {
        id: 'ai-2',
        caption: 'Independent reading & study',
        korean: '스스로 읽고 탐구하는 학습',
        imageUrl: IMG_LIBRARY,
        imageAlt: 'Quiet sunlit library with bookshelves and an open book on a desk',
      },
    ],
    sampleParagraph:
      'AI tools can help students become better writers only if we still do the thinking ourselves. For example, an AI coach that gives one short hint lets us spot weak reasons without replacing our own voice. However, copying full AI paragraphs weakens critical thinking because students skip the hard work of organizing ideas. Ultimately, AI works best as a guide beside our own notebook, not as a shortcut.',
  },
];

export function getTopicByLevel(level: WritingLevel): DiscussionTopic {
  return TOPICS.find((t) => t.level === level) ?? TOPICS[0];
}
