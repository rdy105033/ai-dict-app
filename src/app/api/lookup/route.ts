import { NextResponse } from 'next/server';
import { callAiForJson } from '@/lib/ai';

export const maxDuration = 30;
// 優先部署在距離台灣最近的東亞節點，降低網路往返延遲
export const preferredRegion = ['hnd1', 'icn1', 'sin1'];

// 伺服器端記憶體快取（溫啟動實例內重複查詢可直接毫秒級回傳）
const serverWordCache = new Map<string, Record<string, unknown>>();
const MAX_SERVER_CACHE_SIZE = 500;

function setServerCache(key: string, value: Record<string, unknown>) {
  if (serverWordCache.size >= MAX_SERVER_CACHE_SIZE) {
    const oldestKey = serverWordCache.keys().next().value;
    if (oldestKey) serverWordCache.delete(oldestKey);
  }
  serverWordCache.set(key, value);
}

export async function POST(request: Request) {
  try {
    const { word } = (await request.json()) as { word?: string };
    const cleanWord = word?.trim();

    if (!cleanWord) {
      return NextResponse.json({ error: '請輸入要查詢的英文單字或片語' }, { status: 400 });
    }

    const cacheKey = cleanWord.toLowerCase();
    const cached = serverWordCache.get(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    // 精簡輸出結構與字數上限，大幅縮短 AI 生成 Token 時間
    const prompt = `為台灣高中生解析學測單字或片語：「${cleanWord}」。
要求：精煉直擊考點、不寫廢話，嚴格回傳合法 JSON：
{
  "word": "正確單字（若有拼錯請自動糾正）",
  "lemma": "單字原型",
  "corrected_from": null,
  "phonetic_kk": "/標準KK音標/",
  "word_forms": "簡列詞性變化，如 n. ... / adj. ...",
  "definitions": [
    { "pos": "詞性", "meaning_zh": "學測常考繁中釋義（最多2組詞性）" }
  ],
  "collocations": [
    { "phrase": "高頻搭配詞（2組）", "meaning_zh": "繁中釋義" }
  ],
  "synonyms": [
    { "word": "Level 3-5 替換字（2組）", "nuance": "15字內語意差異" }
  ],
  "antonyms": [
    { "word": "反義字（1組，無則[]）", "meaning_zh": "繁中釋義" }
  ],
  "grammar_usage": [
    "1條最核心學測文法或介系詞考點（35字內）"
  ],
  "examples": [
    { "en": "1句自然學測級英文例句（20字內）", "zh": "精準繁中翻譯" }
  ]
}`;

    const parsed = await callAiForJson<Record<string, unknown>>({
      temperature: 0.3,
      maxRetries: 1,
      timeoutMs: 7500,
      messages: [
        {
          role: 'system',
          content: '台灣學測英語辭典專家。只輸出精煉合法 JSON，勿加任何解釋文字。',
        },
        { role: 'user', content: prompt },
      ],
    });

    if (parsed && typeof parsed.word === 'string') {
      setServerCache(cacheKey, parsed);
      setServerCache(parsed.word.toLowerCase(), parsed);
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Lookup API error:', error);
    const message =
      error instanceof Error ? error.message : '單字查詢失敗，請稍後再試';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
