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

    const cacheKey = `v3:${cleanWord.toLowerCase()}`;
    if (!force) {
      const cached = serverWordCache.get(cacheKey);
      if (cached) {
        return NextResponse.json(cached);
      }
    }

    const prompt = `請為準備台灣大學學測（GSAT）與大考中心 7000 單字的高中生，深度解析英文單字或片語：「${cleanWord}」。

規則（文字精準切中台灣大考考點，搭配詞、文法用法、同義字與反義字必須盡量豐富完整）：
1. 若輸入有拼寫錯誤，自動糾正為正確單字放在 word，並在 corrected_from 記錄原錯誤拼法；無拼錯則 corrected_from 填 null。
2. lemma 填寫單字原型（片語則填原片語），phonetic_kk 填寫標準 KK 音標（如 /əˈdɪktɪd/）。
3. word_forms 完整列出常見衍生詞性變化（如：名詞：... / 動詞：... / 形容詞：... / 副詞：...）。
4. word_roots 提供一句簡明實用的「字首／字根／字尾拆解與聯想記憶法」（若為短片語則說明核心動詞＋介系詞的空間/語意邏輯）。
5. definitions 列出 1～4 個學測最常考詞性與台灣繁體中文常考釋義（特別標註「熟詞僻義」或一字多義考點）。
6. collocations 提供 4～6 個學測寫作、中譯英與克漏字高頻搭配詞或句型結構（包含常用介系詞、動詞受詞搭配與一句簡短英文範例）。
7. synonyms 提供 3～5 個大考中心 Level 3–6 作文與閱讀替換同意字，包含該字中文意思（meaning_zh），並在 nuance 具體比較語氣強弱、正式程度、搭配對象或用法差異。
8. antonyms 提供 2～4 個學測常考反義字（若實在沒有明顯反義字才酌減），除了 meaning_zh，也請補充 nuance 說明兩者對比語境。
9. grammar_usage 提供 4～5 條學測常考文法陷阱、介系詞搭配、主動被動用法、V-ing/to V 區別、假設或倒裝句型，並包含至少 1 條「❌ 常見誤用 → ✅ 正確寫法」。
10. examples 提供 2～3 句貼近台灣學測閱讀測驗、綜合測驗或中譯英難度的自然英文例句與流暢繁體中文翻譯。
11. 嚴格回傳合法 JSON，結構如下：
{
  "word": "正確英文單字",
  "lemma": "單字原型",
  "corrected_from": null,
  "phonetic_kk": "/.../",
  "word_forms": "名詞：... / 動詞：... / 形容詞：... / 副詞：...",
  "word_roots": "字根字首或片語核心邏輯記憶法",
  "definitions": [
    { "pos": "adj.", "meaning_zh": "繁體中文常考釋義" }
  ],
  "collocations": [
    {
      "phrase": "be addicted to + N/V-ing",
      "meaning_zh": "對……上癮／沉迷於",
      "example_en": "be addicted to scrolling on social media"
    }
  ],
  "synonyms": [
    {
      "word": "obsessed",
      "meaning_zh": "著迷的",
      "nuance": "語氣比 addicted 更強調心理執念，常搭配介系詞 with，可用於形容對人或目標的過度專注。"
    }
  ],
  "antonyms": [
    {
      "word": "indifferent",
      "meaning_zh": "漠不關心的",
      "nuance": "常搭配介系詞 to（be indifferent to），表示對事物毫無興趣或情感投入。"
    }
  ],
  "grammar_usage": [
    "be addicted to 中的 to 為介系詞，後方必須接名詞或動名詞（V-ing），不可接原形動詞。",
    "❌ 常見誤用：He is addicted to play games. → ✅ 正確寫法：He is addicted to playing games."
  ],
  "examples": [
    {
      "en": "英文例句",
      "zh": "繁體中文翻譯"
    }
  ]
}`;

    const parsed = await callAiForJson<Record<string, unknown>>({
      temperature: 0.35,
      maxRetries: 2,
      timeoutMs: 20000,
      messages: [
        {
          role: 'system',
          content:
            '你是專精於台灣大學學測（GSAT）與大考中心 7000 單字教學的英語辭典編纂專家。輸出內容必須完整涵蓋豐富搭配詞、多組 Level 3-6 同意字辨析、反義字對照、文法考點與例句，只輸出合法 JSON。',
        },
        { role: 'user', content: prompt },
      ],
    });

    if (parsed && typeof parsed.word === 'string') {
      setServerCache(cacheKey, parsed);
      setServerCache(`v3:${parsed.word.toLowerCase()}`, parsed);
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Lookup API error:', error);
    const message =
      error instanceof Error ? error.message : '單字查詢失敗，請稍後再試';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}