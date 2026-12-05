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

    const cacheKey = `v4:${cleanWord.toLowerCase()}`;
    if (!force) {
      const cached = serverWordCache.get(cacheKey);
      if (cached) {
        return NextResponse.json(cached);
      }
    }

    const prompt = `請為台灣高中生（準備大學學測 GSAT 與大考中心 7000 單字）深度解析英文單字或片語：「${cleanWord}」。
請務必提供非常豐富、詳盡、貼近台灣大考實戰的內容，不可敷衍精簡！

嚴格欄位要求與最少數量規範：
1. word / lemma / corrected_from / phonetic_kk / ceec_level：
   - 拼寫有誤自動糾正於 word 並於 corrected_from 記下原錯字，沒錯填 null。
   - ceec_level 標明大考中心分級（如 "Level 3"、"Level 4"、"Level 5"、"Level 6" 或 "核心片語"）。
2. exam_focus：用 1～2 句具體說明這個字在台灣學測最常出現在哪種題型（詞彙題、克漏字、文意選填、翻譯或作文）及核心考點。
3. word_forms & word_roots：
   - word_forms 完整列出名詞、動詞、形容詞、副詞等常見衍生字（請附簡短中文）。
   - word_roots 拆解字首／字根／字尾記憶法（片語則說明核心動詞＋介系詞語意延伸）。
4. definitions（2～4 項）：列出常考詞性與繁體中文釋義，若有「熟詞僻義」或第二常用意思務必列出，並在 usage_tip 補充使用說明。
5. collocations（務必列出 5～7 組）：
   - 涵蓋動賓搭配、介系詞搭配、副詞修飾、常見學測片語或固定句型。
   - 每組皆須提供 phrase、meaning_zh、example_en、example_zh。
6. grammar_usage（務必列出 5～6 條）：
   - 結構化列出具體文法規則，tag 可填「介系詞陷阱」「動詞接法」「句型結構」「語態／主詞限制」「常見誤區」。
   - rule 寫出清晰規則，至少 2 條必須附上 bad_example（❌ 常見錯句）與 good_example（✅ 正確寫法）。
7. usage_notes（務必列出 2～3 條）：
   - 具體說明台灣學生寫作或翻譯時的使用差異：指人或指物、正式 vs 口語、可數／不可數、語氣強弱或與中文直譯的陷阱。
8. synonyms（務必列出 4～6 個）：
   - 挑選 Level 3–6 高頻同意／近義字，包含 word、level、meaning_zh、nuance（詳細比較語氣強弱、正式度與何時不可互換）與 example_en（替換示範句）。
9. antonyms（務必列出 3～4 個）：
   - 包含 word、meaning_zh、nuance（說明反義對比語境與常考搭配）。
10. confusables（列出 1～3 個）：
   - 列出拼寫相近、發音相近或常被學生搞混的字（若完全沒有可回傳 []），包含 word、pos、meaning_zh、difference_zh。
11. examples（務必列出 3 句）：
   - 分別提供不同題材／用途（tag 如「閱讀測驗」「作文加分句」「中譯英常考」）的自然英文例句與流暢繁體中文翻譯。

請嚴格回傳合法 JSON，結構範例如下（務必依上述最少數量規範填滿各項陣列）：
{
  "word": "正確英文單字",
  "lemma": "單字原型",
  "corrected_from": null,
  "phonetic_kk": "/.../",
  "ceec_level": "Level 4",
  "exam_focus": "學測克漏字與中譯英高頻考點說明...",
  "word_forms": "n. ...（中文）/ v. ...（中文）/ adj. ...（中文）/ adv. ...（中文）",
  "word_roots": "字根字首拆解與聯想記憶法...",
  "definitions": [
    { "pos": "v.", "meaning_zh": "主要釋義", "usage_tip": "常考語境補充" },
    { "pos": "n.", "meaning_zh": "第二釋義／熟詞僻義", "usage_tip": "可數或搭配提醒" }
  ],
  "collocations": [
    {
      "phrase": "搭配結構 1",
      "meaning_zh": "中文意思",
      "example_en": "short natural example sentence",
      "example_zh": "中文翻譯"
    },
    {
      "phrase": "搭配結構 2",
      "meaning_zh": "中文意思",
      "example_en": "short natural example sentence",
      "example_zh": "中文翻譯"
    }
  ],
  "grammar_usage": [
    {
      "tag": "介系詞陷阱",
      "rule": "具體文法說明",
      "bad_example": "錯誤英文例句",
      "good_example": "正確英文例句"
    },
    {
      "tag": "句型結構",
      "rule": "具體句型用法說明",
      "bad_example": "",
      "good_example": "正確句型例句"
    }
  ],
  "usage_notes": [
    "使用情境與語域提醒 1（例如指人／指物、正式程度）",
    "使用情境與語域提醒 2（例如台灣學生常見中式英文誤用）"
  ],
  "synonyms": [
    {
      "word": "同意字1",
      "level": "Level 4",
      "meaning_zh": "中文",
      "nuance": "詳細比較與原字的語氣、正式度與搭配差異",
      "example_en": "示範英文句子"
    },
    {
      "word": "同意字2",
      "level": "Level 5",
      "meaning_zh": "中文",
      "nuance": "詳細比較差異",
      "example_en": "示範英文句子"
    }
  ],
  "antonyms": [
    {
      "word": "反義字1",
      "meaning_zh": "中文",
      "nuance": "對比語境與搭配說明"
    },
    {
      "word": "反義字2",
      "meaning_zh": "中文",
      "nuance": "對比語境與搭配說明"
    }
  ],
  "confusables": [
    {
      "word": "形近或易混字",
      "pos": "v.",
      "meaning_zh": "中文",
      "difference_zh": "一句話點出與本字的關鍵差異"
    }
  ],
  "examples": [
    { "tag": "閱讀測驗", "en": "英文例句1", "zh": "繁體中文翻譯1" },
    { "tag": "作文加分句", "en": "英文例句2", "zh": "繁體中文翻譯2" },
    { "tag": "中譯英常考", "en": "英文例句3", "zh": "繁體中文翻譯3" }
  ]
}`;

    const parsed = await callAiForJson<Record<string, unknown>>({
      temperature: 0.35,
      maxRetries: 2,
      timeoutMs: 25000,
      messages: [
        {
          role: 'system',
          content:
            '你是台灣最頂尖的大學學測（GSAT）英語名師與學習型辭典總編。你編寫的單字條目以「搭配詞最豐富、文法誤區最精準、使用細節最清楚、同反義詞辨析最深入」著稱。請嚴格遵守每個欄位的最少項目數量要求，只輸出合法 JSON。',
        },
        { role: 'user', content: prompt },
      ],
    });

    if (parsed && typeof parsed.word === 'string') {
      setServerCache(cacheKey, parsed);
      setServerCache(`v4:${parsed.word.toLowerCase()}`, parsed);
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Lookup API error:', error);
    const message =
      error instanceof Error ? error.message : '單字查詢失敗，請稍後再試';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
