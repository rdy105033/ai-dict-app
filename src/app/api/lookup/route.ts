import { NextResponse } from 'next/server';
import { callAiForJson } from '@/lib/ai';

export const maxDuration = 30;
export const preferredRegion = ['hnd1', 'icn1', 'sin1'];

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
    const { word, force = false } = (await request.json()) as {
      word?: string;
      force?: boolean;
    };
    const cleanWord = word?.trim();

    if (!cleanWord) {
      return NextResponse.json({ error: '請輸入要查詢的英文單字或片語' }, { status: 400 });
    }

    const cacheKey = `v5:${cleanWord.toLowerCase()}`;
    if (!force) {
      const cached = serverWordCache.get(cacheKey);
      if (cached) {
        return NextResponse.json(cached);
      }
    }

    const prompt = `請為台灣高中生（準備大學學測 GSAT 與大考中心 7000 單字）深度解析英文單字或片語：「${cleanWord}」。
請嚴格依照以下 5 大架構與最少數量規範輸出內容，務必完整豐富：

1. 基本資訊：
   - word：正確單字（若使用者輸入拼寫有誤，自動糾正並於 corrected_from 記錄原錯字；沒錯則 corrected_from 填 null）。
   - lemma：單字原型（片語則填原片語）。
   - phonetic_kk：標準 KK 音標（如 /əˈdɪktɪd/）。
   - ceec_level：大考中心分級（如 "Level 3"、"Level 4"、"Level 5" 或 "核心片語"）。
   - word_forms：完整提供「詞性變化」（若是動詞必含三態：過去式/過去分詞/現在分詞；若是名詞必含複數型態或可數性；並列出常用衍生名詞、形容詞、副詞與簡短中文）。
   - definitions：列出高中考試最常考的 1～3 個中文釋義（含熟詞僻義），標註詞性（如 vt. / vi. / n. / adj.）。

2. 常見搭配詞 (Collocations) — 寫作與克漏字重點：
   - 務必列出 4～5 個最道地的動賓、形名或介系詞搭配（例如：make a decision, be addicted to + N/V-ing），附上簡短繁體中文翻譯與簡短英文搭配範例（example_en）。

3. 同意字與反義字 (Synonyms & Antonyms)：
   - synonyms：務必列出 3 個高中程度（Level 3–5）的作文替換同意字，附中文意思（meaning_zh）、Level 標籤（level），並用一句清楚的話說明語氣或用法上的細微差異（nuance）。
   - antonyms：務必列出 2 個常見反義字（若實在沒有明顯反義詞才酌減），附中文意思（meaning_zh）與簡短對比說明（nuance）。

4. 核心文法與句型 (Grammar & Usage)：
   - 務必列出 3～4 條具體文法與辨析考點（涵蓋：後面要接 V-ing 還是 to V、及物/不及物動詞用法、常搭配的介系詞、主詞指人或指物限制、或與其他易混淆單字的辨析）。
   - 請包含至少 1 條「❌ 常見誤用（bad_example）→ ✅ 正確寫法（good_example）」。

5. 學測級例句 (Example Sentences)：
   - 務必提供 2～3 個貼近生活或大考閱讀測驗風格的英文例句（長度適中，自然融入上述搭配詞或文法），附上自然流暢的繁體中文翻譯。

請嚴格回傳合法 JSON，結構如下（請依規範填滿每個陣列）：
{
  "word": "正確英文單字",
  "lemma": "單字原型",
  "corrected_from": null,
  "phonetic_kk": "/.../",
  "ceec_level": "Level 4",
  "word_forms": "過去式 ... / 過去分詞 ... / 現在分詞 ...；衍生詞：n. ...（中文）/ adj. ...（中文）",
  "definitions": [
    { "pos": "vt.", "meaning_zh": "高中常考釋義 1", "usage_tip": "考點或語境補充" },
    { "pos": "n.", "meaning_zh": "高中常考釋義 2" }
  ],
  "collocations": [
    { "phrase": "搭配詞 1", "meaning_zh": "簡短中文翻譯", "example_en": "short example phrase" },
    { "phrase": "搭配詞 2", "meaning_zh": "簡短中文翻譯", "example_en": "short example phrase" },
    { "phrase": "搭配詞 3", "meaning_zh": "簡短中文翻譯", "example_en": "short example phrase" },
    { "phrase": "搭配詞 4", "meaning_zh": "簡短中文翻譯", "example_en": "short example phrase" }
  ],
  "synonyms": [
    { "word": "同意字1", "level": "Level 4", "meaning_zh": "中文", "nuance": "語氣與用法細微差異說明" },
    { "word": "同意字2", "level": "Level 5", "meaning_zh": "中文", "nuance": "語氣與用法細微差異說明" },
    { "word": "同意字3", "level": "Level 3", "meaning_zh": "中文", "nuance": "語氣與用法細微差異說明" }
  ],
  "antonyms": [
    { "word": "反義字1", "meaning_zh": "中文", "nuance": "對比說明" },
    { "word": "反義字2", "meaning_zh": "中文", "nuance": "對比說明" }
  ],
  "grammar_usage": [
    { "tag": "動詞接法 / 介系詞", "rule": "文法規則說明", "bad_example": "錯誤句子", "good_example": "正確句子" },
    { "tag": "及物/不及物或句型", "rule": "文法規則說明", "bad_example": "", "good_example": "正確示範句" },
    { "tag": "易混淆字辨析", "rule": "與其他易混淆單字的辨析說明", "bad_example": "", "good_example": "" }
  ],
  "examples": [
    { "tag": "生活／克漏字", "en": "包含上述搭配詞或文法的英文例句 1", "zh": "自然流暢的繁體中文翻譯 1" },
    { "tag": "閱讀測驗／寫作", "en": "貼近大考閱讀測驗風格的英文例句 2", "zh": "自然流暢的繁體中文翻譯 2" }
  ]
}`;

    const parsed = await callAiForJson<Record<string, unknown>>({
      temperature: 0.35,
      maxRetries: 2,
      timeoutMs: 22000,
      messages: [
        {
          role: 'system',
          content:
            '你是專精於台灣大學學測（GSAT）與大考中心 7000 單字教學的英語辭典專家。請嚴格按照 5 大架構與最少項目數量要求輸出，確保搭配詞、Level 3-5 同意字差異、反義字、文法與易混淆辨析皆完整呈現，只輸出合法 JSON。',
        },
        { role: 'user', content: prompt },
      ],
    });

    if (parsed && typeof parsed.word === 'string') {
      setServerCache(cacheKey, parsed);
      setServerCache(`v5:${parsed.word.toLowerCase()}`, parsed);
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Lookup API error:', error);
    const message =
      error instanceof Error ? error.message : '單字查詢失敗，請稍後再試';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
