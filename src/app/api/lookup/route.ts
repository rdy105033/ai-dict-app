import { NextResponse } from 'next/server';
import { callAiForJson } from '@/lib/ai';

export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const { word } = (await request.json()) as { word?: string };
    const cleanWord = word?.trim();

    if (!cleanWord) {
      return NextResponse.json({ error: '請輸入要查詢的英文單字或片語' }, { status: 400 });
    }

    const prompt = `請為準備台灣大學學測（GSAT）的高中生解析英文單字或片語：「${cleanWord}」。

規則：
1. 若使用者輸入有明顯拼寫錯誤，請自動糾正為最接近的正確單字放在 word 欄位，並在 corrected_from 記錄原本錯誤拼法；若無拼寫錯誤，corrected_from 填 null。
2. lemma 填寫單字原型（若是片語則填原片語）。
3. phonetic_kk 填寫標準 KK 音標（例如 /əˈdɪktɪd/）。
4. definitions 列出 1～3 個學測最常考詞性與台灣繁體中文精準釋義。
5. collocations 提供 2～4 個學測寫作與克漏字高頻搭配詞。
6. synonyms 提供 2～3 個 CEEC Level 3–5 作文替換同意字，nuance 用繁體中文簡述語意或用法差異。
7. antonyms 提供 1～2 個常見反義字（若無明顯反義字可回傳空陣列 []）。
8. grammar_usage 提供 1～2 條學測常考文法陷阱、介系詞搭配或特殊句型。
9. examples 提供 2 句貼近台灣學測閱讀測驗難度的自然英文例句與繁體中文翻譯。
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
    { "word": "obsessed", "nuance": "語氣較強，指著迷到無法自拔" }
  ],
  "antonyms": [
    { "word": "indifferent", "meaning_zh": "漠不關心的" }
  ],
  "grammar_usage": [
    "be addicted to 中的 to 為介系詞，後方須接名詞或動名詞（V-ing）。"
  ],
  "examples": [
    {
      "en": "英文例句",
      "zh": "繁體中文翻譯"
    }
  ]
}`;

    const parsed = await callAiForJson({
      temperature: 0.35,
      timeoutMs: 8000,
      messages: [
        {
          role: 'system',
          content:
            '你是專精於台灣大學學測（GSAT）與大考中心 7000 單字教學的英語辭典編纂專家，只輸出合法 JSON。',
        },
        { role: 'user', content: prompt },
      ],
    });

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Lookup API error:', error);
    const message =
      error instanceof Error ? error.message : '單字查詢失敗，請稍後再試';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
