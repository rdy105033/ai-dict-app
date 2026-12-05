import { NextResponse } from 'next/server';
import { callAiForJson } from '@/lib/ai';

export const maxDuration = 30;
export const preferredRegion = ['hnd1', 'icn1', 'sin1'];

interface TargetWordInput {
  word: string;
  meaning_zh?: string;
}

interface StoryApiResponse {
  title_en: string;
  title_zh: string;
  passage_with_markers: string;
  translation_zh: string;
  cloze_items: {
    index: number;
    answer: string;
    base_word: string;
    options: string[];
    explanation_zh: string;
  }[];
}

const STORY_SYSTEM_PROMPT = `你是一位台灣大學學測（GSAT）英文科命題專家。請根據使用者提供的目標單字清單，編寫一篇約 140–180 字、貼近學測「綜合測驗（克漏字）」與「閱讀測驗」水準的英文短文，並設計對應的四選一克漏字題目。

嚴格規則：
1. 文章內容必須自然、有邏輯（如科普知識、生活心理、環境永續、文化觀察），並自然融入所有提供的目標單字（可依文法需要變化時態、單複數或詞性）。
2. 在 passage_with_markers 欄位中，請將文章裡出現的每一個目標單字用雙大括號標記，例如：{{adopted}}、{{inevitable}}。標記數量必須與 cloze_items 陣列長度完全一致，且順序一一對應。
3. cloze_items 中的每一題必須包含：
   - index：題號（從 1 開始）
   - answer：文章中雙大括號內的完全一致字串（含時態或複數變化）
   - base_word：對應的原始單字
   - options：長度為 4 的陣列，包含 1 個正確答案（必須與 answer 完全相同）以及 3 個詞性、時態完全一致的高中 Level 3–5 誘答選項（順序請隨機打亂，不要永遠把答案放第一個）。
   - explanation_zh：用 1–2 句繁體中文說明為何此選項符合上下文語意或搭配詞文法。
4. 必須嚴格回傳合法 JSON，格式如下：
{
  "title_en": "英文文章標題",
  "title_zh": "繁體中文標題",
  "passage_with_markers": "完整英文短文，目標單字以 {{word}} 標記...",
  "translation_zh": "流暢自然的繁體中文全文翻譯",
  "cloze_items": [
    {
      "index": 1,
      "answer": "文章中的正確詞形",
      "base_word": "單字原型",
      "options": ["選項A", "選項B", "選項C", "選項D"],
      "explanation_zh": "上下文語意與文法解析"
    }
  ]
}`;

export async function POST(request: Request) {
  try {
    const { words, topic } = (await request.json()) as {
      words?: TargetWordInput[];
      topic?: string;
    };

    if (!Array.isArray(words) || words.length === 0) {
      return NextResponse.json({ error: '請至少選擇 1 個單字來生成短文' }, { status: 400 });
    }

    const selectedWords = words.slice(0, 8);
    const wordListText = selectedWords
      .map((w) => (w.meaning_zh ? `${w.word}（${w.meaning_zh}）` : w.word))
      .join('、');

    const topicInstruction =
      topic && topic !== '隨機學測主題'
        ? `文章主題請設定為「${topic}」。`
        : '文章主題請選擇貼近高中學測閱讀測驗的知性或生活題材。';

    const parsed = await callAiForJson<StoryApiResponse>({
      temperature: 0.5,
      maxRetries: 2,
      timeoutMs: 25000,
      messages: [
        { role: 'system', content: STORY_SYSTEM_PROMPT },
        {
          role: 'user',
          content: `${topicInstruction}\n請使用以下目標單字編寫學測情境短文與克漏字測驗：${wordListText}`,
        },
      ],
    });

    if (!parsed?.passage_with_markers || !Array.isArray(parsed?.cloze_items)) {
      return NextResponse.json({ error: '短文格式不完整，請再試一次' }, { status: 502 });
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Story generation error:', error);
    const message =
      error instanceof Error ? error.message : '短文生成發生錯誤，請稍後再試';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}