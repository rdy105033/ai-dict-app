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

    const cacheKey = `v6:${cleanWord.toLowerCase()}`;
    if (!force) {
      const cached = serverWordCache.get(cacheKey);
      if (cached) {
        return NextResponse.json(cached);
      }
    }

    const prompt = `請針對台灣高中生（準備大學學測 GSAT、分科測驗與大考中心 7000 單字），為英文單字或片語「${cleanWord}」編寫一份「百科級完整學習詳解」。
務必資料非常全面、詳盡，切勿精簡省略！

請嚴格遵守以下 5 大架構與數量規範：

1. 基本資訊：
   - word：正確單字（拼寫有誤自動糾正並於 corrected_from 記錄原錯字；沒錯填 null）。
   - lemma：單字原型（片語填原片語）。
   - syllables：音節切分（用圓點分隔，例如 "in‧ev‧i‧ta‧ble"，片語或單音節字可直接填原字）。
   - phonetic_kk：標準 KK 音標（如 /ɪnˈɛvətəbəl/）。
   - ceec_level：大考中心分級（如 "Level 3"、"Level 4"、"Level 5"、"Level 6" 或 "核心片語"）。
   - importance：學測重要度評分（1 到 5 的整數，5 代表極高頻必考）。
   - word_forms：完整列出詞性變化（若是動詞必寫過去式、過去分詞、現在分詞；若是名詞必寫複數變化與可數/不可數 [C]/[U]；並整理名詞/動詞/形容詞/副詞變化）。
   - word_family（2～5 個）：列出同家族衍生字，每項含 word、pos、meaning_zh。
   - word_roots：字首／字根／字尾拆解記憶法（片語則說明核心動詞與介系詞的語意邏輯）。
   - definitions（2～4 個）：列出高中考試最常考的詞性與繁體中文釋義（含詞性與可數/及物標註如 vt. / vi. / n.[C] / n.[U]），若有閱讀測驗常考的「熟詞僻義」務必列出並設 is_secondary_meaning: true，附上 usage_tip。

2. 常見搭配詞與慣用語 (Collocations & Idioms) — 寫作與克漏字重點：
   - collocations（務必列出 6～8 組）：涵蓋動賓搭配、介系詞搭配、形容詞/副詞修飾、固定片語或寫作句型。
   - 每組提供 category（如 "動賓搭配" / "介系詞搭配" / "常考片語" / "寫作句型"）、phrase、meaning_zh、example_en、example_zh。

3. 同意字、反義字與易混淆字 (Synonyms, Antonyms & Confusables)：
   - synonyms（務必列出 5～6 個）：涵蓋高中 Level 2–6 替換字。每字提供 word、level、pos、meaning_zh、register（如 "正式書面" / "中性通用" / "語氣較強"）、nuance（詳細說明與本字的語氣強弱、正式度、主受詞搭配或不可互換的情況）、example_en。
   - antonyms（務必列出 4～5 個）：涵蓋直接反義與語境對比詞（僅極少數純具象名詞才可酌減）。每字提供 word、level、meaning_zh、nuance（說明對應本字哪個意思及使用差異）。
   - confusables（列出 2～3 個）：高中生最常搞混的形近字、音近字或近義字（若真的完全沒有可回傳 []），含 word、pos、meaning_zh、difference_zh。

4. 核心文法、句型與大考陷阱 (Grammar & Usage)：
   - grammar_usage（務必列出 5～7 條）：全面解析特殊文法規則（後接 V-ing 還是 to V、vt./vi. 及物與否、被動語態限制、介系詞搭配差異、可數/不可數限制、倒裝或假設用法、與其他字辨析）。
   - 每條含 tag、rule、pattern（可套用的萬用句型公式，沒有可填 ""），至少 2～3 條必須附上 bad_example（❌ 常見錯句）與 good_example（✅ 正確寫法）。
   - usage_notes（務必列出 2～3 條）：具體提醒寫作／中譯英時的使用情境（指人或指物、正面或負面語氣、台灣學生常見中式英文誤區）。

5. 學測級例句與隨堂驗收 (Examples, Exam Focus & Quiz)：
   - examples（務必列出 3～4 個）：涵蓋不同功能 tag（"閱讀測驗" / "作文高分句" / "中譯英常考" / "克漏字經典"），自然融入前述搭配詞或文法，附流暢中文翻譯。
   - exam_focus：1～2 句總結本字在學測最常考的出題方式。
   - mini_quiz：設計 1 題貼近學測詞彙題或克漏字的四選一單選題，測試本字的文法陷阱或搭配詞，含 sentence（含 ______ 空格）、options（4 個選項）、answer（必須與 options 之一完全相同）、explanation_zh。

請嚴格回傳合法 JSON，結構範例如下（務必依規範填滿各陣列數量）：
{
  "word": "正確英文單字",
  "lemma": "單字原型",
  "corrected_from": null,
  "syllables": "音‧節‧切‧分",
  "phonetic_kk": "/.../",
  "ceec_level": "Level 4",
  "importance": 5,
  "word_forms": "三態／複數／衍生詞完整說明",
  "word_family": [
    { "word": "衍生字1", "pos": "n.", "meaning_zh": "中文" },
    { "word": "衍生字2", "pos": "adj.", "meaning_zh": "中文" }
  ],
  "word_roots": "字首字根拆解記憶法...",
  "definitions": [
    { "pos": "vt.", "meaning_zh": "最常考意思 1", "usage_tip": "搭配或語境提醒", "is_secondary_meaning": false },
    { "pos": "n.[C]", "meaning_zh": "第二常考或熟詞僻義", "usage_tip": "閱讀測驗常考此義", "is_secondary_meaning": true }
  ],
  "collocations": [
    { "category": "動賓搭配", "phrase": "...", "meaning_zh": "...", "example_en": "...", "example_zh": "..." },
    { "category": "介系詞搭配", "phrase": "...", "meaning_zh": "...", "example_en": "...", "example_zh": "..." }
  ],
  "synonyms": [
    { "word": "同意字1", "level": "Level 4", "pos": "v.", "meaning_zh": "中文", "register": "正式書面", "nuance": "詳細用法與語氣差異", "example_en": "示範句" }
  ],
  "antonyms": [
    { "word": "反義字1", "level": "Level 4", "meaning_zh": "中文", "nuance": "對比說明" }
  ],
  "confusables": [
    { "word": "易混淆字1", "pos": "v.", "meaning_zh": "中文", "difference_zh": "與本字的關鍵差異" }
  ],
  "grammar_usage": [
    { "tag": "動詞接法", "rule": "詳細規則說明", "pattern": "S + V + to V / V-ing", "bad_example": "錯句", "good_example": "正確句" }
  ],
  "usage_notes": [
    "使用情境與主受詞限制提醒 1",
    "寫作語氣與中式英文避坑提醒 2"
  ],
  "examples": [
    { "tag": "作文高分句", "en": "...", "zh": "..." },
    { "tag": "閱讀測驗", "en": "...", "zh": "..." },
    { "tag": "中譯英常考", "en": "...", "zh": "..." }
  ],
  "exam_focus": "本字在學測詞彙題與克漏字的核心考法總結...",
  "mini_quiz": {
    "sentence": "The committee is looking for a practical way to ______ the traffic problem.",
    "options": ["選項A", "選項B", "選項C", "選項D"],
    "answer": "正確選項",
    "explanation_zh": "詳細解析為何選此項"
  }
}`;

    const parsed = await callAiForJson<Record<string, unknown>>({
      temperature: 0.35,
      maxRetries: 1,
      timeoutMs: 28000,
      messages: [
        {
          role: 'system',
          content:
            '你是台灣頂尖高中英文名師與大型雙語學習辭典主編。你產出的單字詳解必須極度豐富全面，嚴格滿足：6-8組搭配詞、5-6個同意字辨析、4-5個反義字、5-7條文法與誤用對照、字根字族、3-4句學測例句與1題隨堂測驗，只輸出合法 JSON。',
        },
        { role: 'user', content: prompt },
      ],
    });

    if (parsed && typeof parsed.word === 'string') {
      setServerCache(cacheKey, parsed);
      setServerCache(`v6:${parsed.word.toLowerCase()}`, parsed);
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Lookup API error:', error);
    const message =
      error instanceof Error ? error.message : '單字查詢失敗，請稍後再試';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
