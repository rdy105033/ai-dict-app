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

    const cacheKey = `v4:${cleanWord.toLowerCase()}`;
    if (!force) {
      const cached = serverWordCache.get(cacheKey);
      if (cached) {
        return NextResponse.json(cached);
      }
    }

    const prompt = `請為準備台灣大學學測（GSAT）與大考中心 7000 單字的高中生，製作「深度完整版」單字／片語解析：「${cleanWord}」。

【強制數量與深度要求 — 不可偷懶縮減項目數量】：
1. 基本與拼寫：
   - 若拼錯請自動糾正於 word，原拼法記於 corrected_from；無拼錯則 corrected_from 為 null。
   - lemma 填單字原型；phonetic_kk 填標準 KK 音標（如 /əˈdɪktɪd/）。
   - word_forms 盡可能列出完整詞族變化（名詞 / 動詞 / 形容詞 / 副詞 / 分詞形容詞，附簡短中文）。
   - word_roots 用字首、字根、字尾拆解記憶法（若是片語，說明核心動詞＋介系詞的空間/語意邏輯）。
2. definitions（1～4 條）：列出台灣學測最常考詞性與精準繁體中文釋義（含熟詞僻義、引申義）。
3. collocations（必須提供 6～8 組）：學測高頻搭配詞或句型（動賓搭配、介系詞搭配、副詞修飾），每組皆須附上 phrase、meaning_zh、example_en 與 example_zh。
4. usage_notes（必須提供 4 條）：使用情境與寫作指南，例如：
   - 語域與文體（正式作文 / 學術閱讀 / 日常口語）
   - 語意色彩（正面 / 負面 / 中性）與常見搭配主詞或受詞限制（人 vs 事物）
   - 學測英文作文／中譯英高分替換建議
   - 特殊生活或文化慣用細節
5. grammar_usage（必須提供 5～6 條）：學測文法考點與陷阱（介系詞 vs 不定詞 to、接 V-ing/to V、主動/被動分詞構句、時態或可數不可數限制）。其中「至少 2 條」必須明確寫成「❌ 常見誤用：... → ✅ 正確寫法：...（說明原因）」格式。
6. synonyms（必須提供 5～6 個）：涵蓋大考中心 Level 3–6 的近義替換字。每項包含 word、pos、level（如 "Level 4"）、meaning_zh、nuance（具體說明語氣強弱、正式度與搭配詞差異）、example_en（1 句簡短自然例句）。
7. antonyms（必須提供 3～4 個）：精準反義字或對比概念表達。每項包含 word、pos、meaning_zh、nuance（說明反義對比語境）、example_en。
8. confusables（提供 1～3 個）：形近、音近或中文翻譯相近而台灣高中生極易搞混的字詞對照（含 word、pos、meaning_zh、difference_zh）。
9. examples（必須提供 3～4 句）：貼近台灣學測閱讀測驗、中譯英或英文作文水準的雙語例句，每句標註 tag（如「學測作文佳句」「克漏字高頻」「中譯英實戰」「閱讀測驗長句」）。

嚴格輸出合法 JSON（不可有多餘說明文字），結構如下（請依各項規定數量填滿）：
{
  "word": "adapt",
  "lemma": "adapt",
  "corrected_from": null,
  "phonetic_kk": "/əˈdæpt/",
  "word_forms": "n. adaptation 適應、改編本 / adj. adaptable 有適應力的、adaptive 適應性的",
  "word_roots": "ad-（朝向）+ apt（適合、適當）→ 使自己朝環境變得適合 → 適應、改編。",
  "definitions": [
    { "pos": "vi.", "meaning_zh": "適應（新環境、情況）" },
    { "pos": "vt.", "meaning_zh": "修改、改編（書籍、劇本等）；使適應" }
  ],
  "collocations": [
    { "phrase": "adapt (oneself) to + N/V-ing", "meaning_zh": "使自己適應……", "example_en": "adapt quickly to college life", "example_zh": "迅速適應大學生活" },
    { "phrase": "be adapted from + 原著", "meaning_zh": "改編自……", "example_en": "be adapted from a bestselling novel", "example_zh": "改編自暢銷小說" },
    { "phrase": "adapt ... for + 對象/用途", "meaning_zh": "為……改寫／改裝", "example_en": "adapt the textbook for beginners", "example_zh": "為初學者改編教材" },
    { "phrase": "adapt to changing circumstances", "meaning_zh": "適應變動的環境", "example_en": "learn to adapt to changing circumstances", "example_zh": "學會適應不斷變化的處境" },
    { "phrase": "fail to adapt", "meaning_zh": "無法適應", "example_en": "species that fail to adapt to climate change", "example_zh": "無法適應氣候變遷的物種" },
    { "phrase": "highly adaptable", "meaning_zh": "適應力極強的", "example_en": "a highly adaptable workforce", "example_zh": "適應力極強的勞動力" }
  ],
  "usage_notes": [
    "【語域與文體】屬於中性偏正式用字，在學測閱讀測驗（生物演化、科技衝擊、跨文化適應）與英文作文中皆極高頻。",
    "【搭配對象差異】表示「適應環境」時多作不及物動詞並接 to；表示「改編作品」時必為及物動詞，常用被動語態 be adapted from。",
    "【寫作替換加分】在作文寫「面對挑戰或改變」時，用 adapt to 取代普通的 get used to，更能展現高中進階字彙力。",
    "【正向演化語意】在科普文章中常帶「主動調整以求生存」的正面含義。"
  ],
  "grammar_usage": [
    "adapt to 中的 to 是介系詞而非不定詞，後方必須接名詞、代名詞或動名詞（V-ing）。",
    "作「使自己適應」用及物用法時，受詞常接反身代名詞：adapt oneself to + N。",
    "「由原著改編」介系詞固定用 from（be adapted from）；「改編成新形式」介系詞用 into（adapt A into B）。",
    "❌ 常見誤用：Freshmen need time to adapt to live alone. → ✅ 正確寫法：Freshmen need time to adapt to living alone.（to 為介系詞，須接 V-ing）",
    "❌ 常見誤用：We should adopt to the new schedule. → ✅ 正確寫法：We should adapt to the new schedule.（adopt 為「採納／領養」，適應環境須用 adapt）"
  ],
  "synonyms": [
    { "word": "adjust", "pos": "v.", "level": "Level 3", "meaning_zh": "調整、適應", "nuance": "語氣比 adapt 更日常、幅度較小，常用於微調細節或適應時差、溫度等具體改變。", "example_en": "It took me a week to adjust to the time difference." },
    { "word": "accommodate", "pos": "v.", "level": "Level 4", "meaning_zh": "順應、容納", "nuance": "偏正式，強調主動配合他人的需求或條件而作出調整，亦可指提供住宿或空間。", "example_en": "The schedule was changed to accommodate students' needs." },
    { "word": "conform", "pos": "v.", "level": "Level 5", "meaning_zh": "遵從、順應規範", "nuance": "常搭配 to，帶有「被動順從社會規範、制度或主流標準」的意味，而非創意轉化。", "example_en": "Employees are expected to conform to company policies." },
    { "word": "modify", "pos": "v.", "level": "Level 4", "meaning_zh": "修改、調整", "nuance": "對應 adapt「改編／修改」義，指為了改善功能或符合新條件而局部修改計畫或設計。", "example_en": "We need to modify our plan due to the bad weather." },
    { "word": "acclimate", "pos": "v.", "level": "Level 6", "meaning_zh": "使適應（氣候／新環境）", "nuance": "較進階的學術用字，原指生物適應新氣候或高海拔，現也可用於職場或異國文化適應。", "example_en": "Hikers should acclimate to high altitudes gradually." }
  ],
  "antonyms": [
    { "word": "resist", "pos": "v.", "meaning_zh": "抗拒、抵制", "nuance": "指拒絕做出改變或反抗新制度／新環境，與 adapt 的順應調整完全相反。", "example_en": "Some traditional businesses resist digital transformation." },
    { "word": "preserve", "pos": "v.", "meaning_zh": "保存、維持原貌", "nuance": "對應 adapt「改編／改變」義，強調保留原本的結構與傳統不加以修改。", "example_en": "The town works hard to preserve its historical buildings." },
    { "word": "rigid", "pos": "adj.", "meaning_zh": "僵化的、不知變通的", "nuance": "與衍生形容詞 adaptable（有彈性的）相反，常形容規則或思考過於死板。", "example_en": "A rigid mindset makes it difficult to solve new problems." }
  ],
  "confusables": [
    { "word": "adopt", "pos": "v.", "meaning_zh": "採納（政策/方法）、領養", "difference_zh": "adopt 是及物動詞，直接接受詞（adopt a policy），不接介系詞 to；adapt 才是「適應」。" },
    { "word": "adept", "pos": "adj.", "meaning_zh": "熟練的、擅長的", "difference_zh": "為形容詞，常搭配介系詞 at（be adept at + N/V-ing），字中字母為 e。" }
  ],
  "examples": [
    { "tag": "學測作文佳句", "en": "Those who can quickly adapt to technological changes will stand a better chance of succeeding.", "zh": "能夠迅速適應科技變遷的人，將更有成功機會。" },
    { "tag": "閱讀測驗長句", "en": "Many animals have evolved unique physical traits to adapt to extreme temperatures in the desert.", "zh": "許多動物演化出獨特的身體特徵，以適應沙漠中的極端氣溫。" },
    { "tag": "中譯英實戰", "en": "This popular TV series was adapted from a classic Taiwanese novel written in the 1980s.", "zh": "這部受歡迎的電視劇改編自一部寫於 1980 年代的台灣經典小說。" }
  ]
}`;

    const parsed = await callAiForJson<Record<string, unknown>>({
      temperature: 0.35,
      maxRetries: 1,
      timeoutMs: 26000,
      maxTokens: 4096,
      messages: [
        {
          role: 'system',
          content:
            '你是台灣大學學測（GSAT）與大考中心 7000 單字權威辭典編纂專家。你必須提供極為詳盡、高密度的文法考點（含誤用對照）、6組以上搭配詞、4條使用情境指南、5個以上同義詞辨析、3個以上反義詞對照與易混淆字比較。嚴禁縮減各項陣列數量，只輸出合法 JSON。',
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
