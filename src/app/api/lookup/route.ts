import { NextResponse } from 'next/server';
import { callAiForJson } from '@/lib/ai';

export const maxDuration = 60;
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

interface ExpandExistingPayload {
  collocations?: string[];
  synonyms?: string[];
  antonyms?: string[];
  grammar?: string[];
  prepositions?: string[];
}

export async function POST(request: Request) {
  try {
    const {
      word,
      force = false,
      mode = 'full',
      existing = {},
    } = (await request.json()) as {
      word?: string;
      force?: boolean;
      mode?: 'full' | 'quick' | 'details' | 'expand';
      existing?: ExpandExistingPayload;
    };
    const cleanWord = word?.trim();

    if (!cleanWord) {
      return NextResponse.json({ error: '請輸入要查詢的英文單字或片語' }, { status: 400 });
    }

    const cacheKey = `v7:${cleanWord.toLowerCase()}`;

    // ==================== 0. 二次擴充模式 ====================
    if (mode === 'expand') {
      const expandPrompt = `使用者正在複習英文單字或片語「${cleanWord}」，希望能針對台灣高中學測獲得「更多額外補充」。
請避開以下已經顯示過的內容，再多補充新的項目：
- 已有的搭配詞：${(existing.collocations || []).join(' | ') || '無'}
- 已有的同意字：${(existing.synonyms || []).join(', ') || '無'}
- 已有的反義字：${(existing.antonyms || []).join(', ') || '無'}
- 已有的介系詞對照：${(existing.prepositions || []).join(' | ') || '無'}
- 已有的文法規則：${(existing.grammar || []).slice(0, 6).join(' | ') || '無'}

請嚴格回傳合法 JSON，新增以下不重複的高價值內容：
{
  "collocations": [
    { "category": "寫作句型 / 介系詞搭配", "phrase": "新的搭配詞", "meaning_zh": "中文", "example_en": "英文短句", "example_zh": "中文" }
  ],
  "synonyms": [
    { "word": "新同意字", "level": "Level 4", "pos": "v./adj.", "meaning_zh": "中文", "register": "正式書面", "nuance": "與原字的細微語氣及用法差異", "example_en": "替換例句" }
  ],
  "antonyms": [
    { "word": "新反義字", "level": "Level 4", "meaning_zh": "中文", "nuance": "對比語境說明" }
  ],
  "preposition_matrix": [
    { "pattern": "單字 + 新介系詞 + 受詞類型", "object_type": "後接人／事／V-ing", "meaning_zh": "中文意思", "example_en": "例句", "example_zh": "翻譯" }
  ],
  "grammar_usage": [
    { "tag": "進階考點 / 寫作誤區", "rule": "新的文法補充規則", "pattern": "句型公式", "bad_example": "常見錯句", "good_example": "正確寫法" }
  ]
}
數量要求：collocations 3～4 組、synonyms 3～4 個、antonyms 2～3 個、preposition_matrix 2 組（若無額外介系詞差異才給 []）、grammar_usage 2～3 條。`;

      const expanded = await callAiForJson<Record<string, unknown>>({
        temperature: 0.45,
        maxRetries: 1,
        timeoutMs: 22000,
        messages: [
          {
            role: 'system',
            content:
              '你是台灣大學學測（GSAT）英語詞彙與文法名師，專門幫學生補充不重複的高階同反義詞、搭配詞與大考文法陷阱，只輸出合法 JSON。',
          },
          { role: 'user', content: expandPrompt },
        ],
      });

      return NextResponse.json(expanded);
    }

    // ==================== 1. 第一軌：極速核心模式 (1-2秒顯示) ====================
    if (mode === 'quick') {
      if (!force) {
        const cachedFull = serverWordCache.get(cacheKey);
        if (cachedFull) {
          return NextResponse.json({ ...cachedFull, _isFull: true });
        }
      }

      const quickPrompt = `請快速為台灣高中生解析英文單字或片語「${cleanWord}」的「核心基本資訊與 2 句精選例句」（追求精準與極速輸出）：
1. word / lemma / corrected_from（拼寫有誤自動糾正於 word 並於 corrected_from 記原錯字，沒錯填 null）。
2. syllables（音節切分如 "in‧ev‧i‧ta‧ble"）、phonetic_kk（KK 音標）、ceec_level（如 "Level 4"）、importance（1-5 整數）。
3. word_forms（完整三態／複數與詞性變化）、word_family（2～4 個衍生字含 word/pos/meaning_zh）、word_roots（字首字根拆解記憶法）。
4. definitions（2～4 個高中常考詞性與繁體中文釋義，標註 vt./vi./n.[C]/n.[U]，有熟詞僻義請設 is_secondary_meaning: true）。
5. examples（先提供 2 句最核心的學測級例句與中文翻譯）。

嚴格回傳合法 JSON：
{
  "word": "正確英文單字或片語",
  "lemma": "原型",
  "corrected_from": null,
  "syllables": "音‧節‧切‧分",
  "phonetic_kk": "/.../",
  "ceec_level": "Level 4",
  "importance": 5,
  "word_forms": "三態／複數／衍生詞完整說明",
  "word_family": [
    { "word": "...", "pos": "n.", "meaning_zh": "..." }
  ],
  "word_roots": "字根記憶法...",
  "definitions": [
    { "pos": "vt.", "meaning_zh": "...", "usage_tip": "...", "is_secondary_meaning": false }
  ],
  "examples": [
    { "tag": "生活／核心用法", "en": "...", "zh": "..." },
    { "tag": "學測閱讀", "en": "...", "zh": "..." }
  ]
}`;

      const quickParsed = await callAiForJson<Record<string, unknown>>({
        temperature: 0.25,
        maxRetries: 1,
        timeoutMs: 12000,
        messages: [
          {
            role: 'system',
            content:
              '你是台灣高中英語辭典編纂專家，請以最精簡清晰的結構快速輸出單字核心基本資訊與雙例句，只輸出合法 JSON。',
          },
          { role: 'user', content: quickPrompt },
        ],
      });

      return NextResponse.json(quickParsed);
    }

    // ==================== 2. 第二軌：背景進階文法／搭配／同反義補充 ====================
    if (mode === 'details') {
      if (!force) {
        const cachedFull = serverWordCache.get(cacheKey);
        if (cachedFull) {
          return NextResponse.json(cachedFull);
        }
      }

      const detailsPrompt = `請針對台灣高中生（準備大學學測 GSAT 與 7000 單字），為英文單字或片語「${cleanWord}」（若拼寫有誤請針對其正確原型）編寫「進階搭配、同反義詞、文法陷阱與隨堂測驗」：

請嚴格滿足以下豐富數量規範：
1. collocations（務必列出 6～8 組）：涵蓋動賓、介系詞、副修、片語與寫作句型（含 category、phrase、meaning_zh、example_en、example_zh）。
2. synonyms（務必列出 5～6 個）：涵蓋 Level 2–6 替換字（word、level、pos、meaning_zh、register、nuance、example_en）。
3. antonyms（務必列出 4～5 個）：涵蓋直接反義與語境對比詞（word、level、meaning_zh、nuance）。
4. confusables（列出 2～3 個）：形近／音近／義近易混字（word、pos、meaning_zh、difference_zh），沒有可填 []。
5. grammar_usage（務必列出 5～7 條）：全面解析 V-ing vs to V、vt./vi.、被動限制、可數性、特殊句型，含 tag、rule、pattern，至少 2～3 條附上 bad_example（❌ 錯句）與 good_example（✅ 正確寫法）。
6. preposition_matrix（務必列出 2～5 組）：整理這個字（或其詞族）搭配不同介系詞的語意與受詞差異，或 to V vs to V-ing 對照（pattern、object_type、meaning_zh、example_en、example_zh）。
7. phrasal_separability：
   - 若為動詞片語，填寫 type（「可拆及物」「不可拆及物」「三字片語（不可拆）」「不及物片語」）、summary_zh、noun_examples、pronoun_good、pronoun_bad、passive_note。
   - 若為高頻核心動詞（如 take / put / turn / make / call / give / look / get / break / bring），以衍生常考片語為例填 type: "延伸片語拆合規則"。
   - 若完全無動詞片語關聯，填 null。
8. usage_notes（2～3 條）：語氣、主受詞限制與中式英文避坑提醒。
9. examples（額外提供 1～2 句「作文高分句」或「中譯英常考」例句，含 tag、en、zh）。
10. exam_focus（1～2 句學測出題焦點）與 mini_quiz（1 題四選一學測仿題，含 sentence、options 4 項、answer、explanation_zh）。

嚴格回傳合法 JSON：
{
  "collocations": [{ "category": "動賓搭配", "phrase": "...", "meaning_zh": "...", "example_en": "...", "example_zh": "..." }],
  "synonyms": [{ "word": "...", "level": "Level 4", "pos": "v.", "meaning_zh": "...", "register": "正式書面", "nuance": "...", "example_en": "..." }],
  "antonyms": [{ "word": "...", "level": "Level 4", "meaning_zh": "...", "nuance": "..." }],
  "confusables": [{ "word": "...", "pos": "v.", "meaning_zh": "...", "difference_zh": "..." }],
  "grammar_usage": [{ "tag": "動詞接法", "rule": "...", "pattern": "...", "bad_example": "...", "good_example": "..." }],
  "preposition_matrix": [{ "pattern": "...", "object_type": "...", "meaning_zh": "...", "example_en": "...", "example_zh": "..." }],
  "phrasal_separability": {
    "type": "可拆及物",
    "summary_zh": "...",
    "noun_examples": ["..."],
    "pronoun_good": "...",
    "pronoun_bad": "...",
    "passive_note": "..."
  },
  "usage_notes": ["..."],
  "examples": [{ "tag": "作文高分句", "en": "...", "zh": "..." }],
  "exam_focus": "...",
  "mini_quiz": { "sentence": "...", "options": ["A", "B", "C", "D"], "answer": "A", "explanation_zh": "..." }
}`;

      const detailsParsed = await callAiForJson<Record<string, unknown>>({
        temperature: 0.35,
        maxRetries: 1,
        timeoutMs: 26000,
        messages: [
          {
            role: 'system',
            content:
              '你是台灣頂尖高中英文名師與雙語辭典主編，請專注編寫極為詳盡的搭配詞、同反義詞辨析、介系詞變化對照、片語拆合規則、文法誤區與學測隨堂測驗，只輸出合法 JSON。',
          },
          { role: 'user', content: detailsPrompt },
        ],
      });

      return NextResponse.json(detailsParsed);
    }

    // ==================== 3. 完整單次模式 (供背景批量補齊使用) ====================
    if (!force) {
      const cached = serverWordCache.get(cacheKey);
      if (cached) {
        return NextResponse.json(cached);
      }
    }

    const fullPrompt = `請針對台灣高中生（準備大學學測 GSAT、分科測驗與大考中心 7000 單字），為英文單字或片語「${cleanWord}」編寫一份「百科級完整學習詳解」。
請嚴格遵守以下 5 大架構與數量規範：
1. 基本資訊：word、lemma、corrected_from（沒錯填 null）、syllables、phonetic_kk、ceec_level、importance(1-5)、word_forms、word_family(2-5個)、word_roots、definitions(2-4個，有熟詞僻義設 is_secondary_meaning: true)。
2. collocations（6-8組）：含 category、phrase、meaning_zh、example_en、example_zh。
3. synonyms（5-6個含 level/pos/meaning_zh/register/nuance/example_en）、antonyms（4-5個含 level/meaning_zh/nuance）、confusables（2-3個）。
4. grammar_usage（5-7條含 tag/rule/pattern 及至少 2 條 bad_example/good_example）、preposition_matrix（2-5組介系詞變化對照）、phrasal_separability（動詞片語拆合規則，純非動詞形容詞/名詞可填 null）、usage_notes（2-3條）。
5. examples（3-4句含 tag/en/zh）、exam_focus、mini_quiz（四選一學測仿題）。
只輸出合法 JSON。`;

    const parsed = await callAiForJson<Record<string, unknown>>({
      temperature: 0.35,
      maxRetries: 1,
      timeoutMs: 28000,
      messages: [
        {
          role: 'system',
          content:
            '你是台灣頂尖高中英文名師與雙語學習辭典主編，請輸出完整詳盡的 JSON 辭典條目。',
        },
        { role: 'user', content: fullPrompt },
      ],
    });

    if (parsed && typeof parsed.word === 'string') {
      setServerCache(cacheKey, parsed);
      setServerCache(`v7:${parsed.word.toLowerCase()}`, parsed);
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Lookup API error:', error);
    const message =
      error instanceof Error ? error.message : '單字查詢失敗，請稍後再試';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
