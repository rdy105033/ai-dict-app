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
      mode?: 'full' | 'expand';
      existing?: ExpandExistingPayload;
    };
    const cleanWord = word?.trim();

    if (!cleanWord) {
      return NextResponse.json({ error: '請輸入要查詢的英文單字或片語' }, { status: 400 });
    }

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

    const cacheKey = `v7:${cleanWord.toLowerCase()}`;
    if (!force) {
      const cached = serverWordCache.get(cacheKey);
      if (cached) {
        return NextResponse.json(cached);
      }
    }

    const prompt = `請針對台灣高中生（準備大學學測 GSAT、分科測驗與大考中心 7000 單字），為英文單字或片語「${cleanWord}」編寫一份「百科級完整學習詳解」。
務必資料全面、詳盡，切勿精簡省略！

請嚴格遵守以下 5 大架構與數量規範：

1. 基本資訊：
   - word：正確單字（拼寫有誤自動糾正並於 corrected_from 記錄原錯字；沒錯填 null）。
   - lemma：單字原型（片語填原片語）。
   - syllables：音節切分（如 "in‧ev‧i‧ta‧ble"，片語或單音節字可直接填原字）。
   - phonetic_kk：標準 KK 音標（如 /ɪnˈɛvətəbəl/）。
   - ceec_level：大考中心分級（如 "Level 3"、"Level 4"、"Level 5"、"Level 6" 或 "核心片語"）。
   - importance：學測重要度評分（1 到 5 的整數）。
   - word_forms：完整列出詞性變化（若是動詞必寫三態；若是名詞必寫複數變化與可數/不可數 [C]/[U]；並整理衍生詞性）。
   - word_family（2～5 個）：列出同家族衍生字（word、pos、meaning_zh）。
   - word_roots：字首／字根／字尾拆解記憶法（片語則說明核心動詞與介系詞的語意邏輯）。
   - definitions（2～4 個）：列出高中常考詞性與釋義（標註 vt. / vi. / n.[C] / n.[U]），若有「熟詞僻義」請設 is_secondary_meaning: true。

2. 常見搭配詞與慣用語 (Collocations & Idioms) — 寫作與克漏字重點：
   - collocations（務必列出 6～8 組）：涵蓋動賓、介系詞、副修、片語或寫作句型（含 category、phrase、meaning_zh、example_en、example_zh）。

3. 同意字、反義字與易混淆字 (Synonyms, Antonyms & Confusables)：
   - synonyms（務必列出 5～6 個）：涵蓋 Level 2–6 替換字（word、level、pos、meaning_zh、register、nuance、example_en）。
   - antonyms（務必列出 4～5 個）：涵蓋直接反義與語境對比詞（word、level、meaning_zh、nuance）。
   - confusables（列出 2～3 個）：形近／音近／義近易混字（word、pos、meaning_zh、difference_zh）。

4. 核心文法、介系詞對照與動詞片語拆合規則 (Grammar, Prepositions & Phrasal Rules)：
   - grammar_usage（務必列出 5～7 條）：全面解析特殊文法規則（V-ing vs to V、vt./vi.、被動限制、可數性、特殊句型），含 tag、rule、pattern，至少 2～3 條附上 bad_example（❌ 錯句）與 good_example（✅ 正確寫法）。
   - preposition_matrix（務必列出 2～5 組）：整理這個字（或其核心詞族）「搭配不同介系詞的語意與受詞差異」或「常考介系詞／to V vs to V-ing 對照」（如 agree with / to / on、die of / from、be used to V-ing / used to V、adapt to + N/V-ing）。每組含 pattern、object_type（後接人／計畫／V-ing）、meaning_zh、example_en、example_zh。若完全無介系詞變化才回傳 []。
   - phrasal_separability：
     * 若查詢本身是「動詞片語」（如 turn down / put off / look after / put up with / break down），務必判斷並填寫 type（「可拆及物」「不可拆及物」「三字片語（不可拆）」「不及物片語」）、summary_zh、noun_examples（名詞受詞位置示範陣列）、pronoun_good（代名詞正確寫法，如 "turn it down"）、pronoun_bad（代名詞錯誤寫法，如 "turn down it"，若無填 ""）、passive_note（被動用法說明）。
     * 若查詢是「高頻核心動詞」（如 take / put / turn / make / call / give / look / get / break / bring），也請以衍生常考片語為例（type 填 "延伸片語拆合規則"）說明哪些衍生片語可拆、哪些不可拆，並給 pronoun_good / pronoun_bad 對照。
     * 若完全不涉及動詞片語（如純名詞、純形容詞），此欄位填 null。
   - usage_notes（2～3 條）：語氣、主受詞限制與中式英文避坑提醒。

5. 學測級例句與隨堂驗收 (Examples, Exam Focus & Quiz)：
   - examples（務必列出 3～4 個）：含 tag、en、zh。
   - exam_focus：1～2 句總結學測出題焦點。
   - mini_quiz：1 題四選一學測仿題（sentence 含 ______、options 4 項、answer、explanation_zh）。

請嚴格回傳合法 JSON，結構如下：
{
  "word": "正確英文單字或片語",
  "lemma": "原型",
  "corrected_from": null,
  "syllables": "音‧節‧切‧分",
  "phonetic_kk": "/.../",
  "ceec_level": "Level 4",
  "importance": 5,
  "word_forms": "...",
  "word_family": [{ "word": "...", "pos": "n.", "meaning_zh": "..." }],
  "word_roots": "...",
  "definitions": [{ "pos": "vt.", "meaning_zh": "...", "usage_tip": "...", "is_secondary_meaning": false }],
  "collocations": [{ "category": "動賓搭配", "phrase": "...", "meaning_zh": "...", "example_en": "...", "example_zh": "..." }],
  "synonyms": [{ "word": "...", "level": "Level 4", "pos": "v.", "meaning_zh": "...", "register": "正式書面", "nuance": "...", "example_en": "..." }],
  "antonyms": [{ "word": "...", "level": "Level 4", "meaning_zh": "...", "nuance": "..." }],
  "confusables": [{ "word": "...", "pos": "v.", "meaning_zh": "...", "difference_zh": "..." }],
  "grammar_usage": [{ "tag": "動詞接法", "rule": "...", "pattern": "...", "bad_example": "...", "good_example": "..." }],
  "preposition_matrix": [
    { "pattern": "word + with + sb", "object_type": "後接人", "meaning_zh": "...", "example_en": "...", "example_zh": "..." },
    { "pattern": "word + to + sth", "object_type": "後接計畫／事物", "meaning_zh": "...", "example_en": "...", "example_zh": "..." }
  ],
  "phrasal_separability": {
    "type": "可拆及物",
    "summary_zh": "名詞受詞可放中間或後面；代名詞（it / them）必須夾在動詞與副詞中間。",
    "noun_examples": ["turn down the offer ✅", "turn the offer down ✅"],
    "pronoun_good": "turn it down",
    "pronoun_bad": "turn down it",
    "passive_note": "可用於被動語態（be turned down）。"
  },
  "usage_notes": ["..."],
  "examples": [{ "tag": "作文高分句", "en": "...", "zh": "..." }],
  "exam_focus": "...",
  "mini_quiz": { "sentence": "...", "options": ["A", "B", "C", "D"], "answer": "A", "explanation_zh": "..." }
}`;

    const parsed = await callAiForJson<Record<string, unknown>>({
      temperature: 0.35,
      maxRetries: 1,
      timeoutMs: 28000,
      messages: [
        {
          role: 'system',
          content:
            '你是台灣頂尖高中英文名師與雙語學習辭典主編。你編寫的條目必須滿足：6-8組搭配詞、5-6個同意字、4-5個反義字、5-7條文法考點、2-5組介系詞變化對照表、動詞片語拆合規則、3-4句學測例句與1題隨堂測驗，只輸出合法 JSON。',
        },
        { role: 'user', content: prompt },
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
