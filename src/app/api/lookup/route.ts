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

    // 使用 full: 前綴確保不會讀到先前精簡版的記憶體快取
    const cacheKey = `full:${cleanWord.toLowerCase()}`;
    const cached = serverWordCache.get(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    const prompt = `請為準備台灣大學學測（GSAT）的高中生深度解析英文單字或片語：「${cleanWord}」。

規則（文字精煉直擊考點、不寫客套廢話，但考點數量必須完整不可省略）：
1. 若輸入有拼寫錯誤，自動糾正為正確單字放在 word，並在 corrected_from 記錄原錯誤拼法；無拼錯則 corrected_from 填 null。
2. lemma 填寫單字原型（片語則填原片語），phonetic_kk 填寫標準 KK 音標（如 /əˈdɪktɪd/）。
3. word_forms 完整列出常見詞性變化（如：名詞：... / 動詞：... / 形容詞：... / 副詞：...）。
4. definitions 列出 1～3 個學測最常考詞性與精準台灣繁體中文釋義（含熟詞僻義或一字多義考點）。
5. collocations 提供 3～4 個學測寫作與克漏字高頻搭配詞（含常見介系詞或句型結構）。
6. synonyms 提供 2～3 個大考中心 Level 3–5 作文加分替換同意字，nuance 具體說明語氣強弱、搭配對象或用法差異。
7. antonyms 提供 1～2 個學測常考反義字（若無明顯反義字才回傳 []）。
8. grammar_usage 提供 2～3 條學測常考文法陷阱、介系詞搭配、主動被動用法或特殊句型。
9. examples 提供 2 句貼近台灣學測閱讀測驗或中譯英難度的自然英文例句與精準繁體中文翻譯。
10. 嚴格回傳合法 JSON，結構如下：
{
  "word": "正確英文單字",
  "lemma": "單字原型",
  "corrected_from": null,
  "phonetic_kk": "/.../",
  "word_forms": "名詞：... / 形容詞：... / 副詞：...",
  "definitions": [
    { "pos": "adj.", "meaning_zh": "繁體中文常考釋義" }
  ],
  "collocations": [
    { "phrase": "be addicted to + N/V-ing", "meaning_zh": "對……上癮" }
  ],
  "synonyms": [
    { "word": "obsessed", "nuance": "語氣較強，指著迷到無法自拔，常與 with 連用" }
  ],
  "antonyms": [
    { "word": "indifferent", "meaning_zh": "漠不關心的" }
  ],
  "grammar_usage": [
    "be addicted to 中的 to 為介系詞，後方須接名詞或動名詞（V-ing），不可接原形動詞。"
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
      maxRetries: 1,
      timeoutMs: 12000,
      messages: [
        {
          role: 'system',
          content:
            '你是專精於台灣大學學測（GSAT）與大考中心 7000 單字教學的英語辭典編纂專家。輸出內容必須完整涵蓋搭配詞、Level 3-5 同意字辨析、反義字、文法考點與雙例句，只輸出合法 JSON。',
        },
        { role: 'user', content: prompt },
      ],
    });

    if (parsed && typeof parsed.word === 'string') {
      setServerCache(cacheKey, parsed);
      setServerCache(`full:${parsed.word.toLowerCase()}`, parsed);
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Lookup API error:', error);
    const message =
      error instanceof Error ? error.message : '單字查詢失敗，請稍後再試';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
