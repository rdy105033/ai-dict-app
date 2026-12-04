import { NextResponse } from 'next/server';

const OCR_SYSTEM_PROMPT = `你是一位台灣高中英語教師與學測命題專家。請辨識圖片中的英文考卷、講義、英文雜誌或文章段落，並挑出最值得高中生背誦的重點單字與片語。

嚴格規則：
1. 挑出 5 到 15 個具學習價值的英文單字或片語（優先挑選大考中心 Level 3–6 核心字彙、動詞片語或考題關鍵字；排除過於基礎的國小/國中常見字如 a, the, is, good, student 等）。
2. word 欄位請統一還原為「單字原型（lemma）」（例如圖片中是 adopted，word 請填 adopt，並在 original_in_text 填入 adopted）。
3. context_meaning_zh 請填入該單字在這張圖片文章語境中最貼切的台灣繁體中文釋義。
4. example_from_text 請摘錄圖片中包含該單字的那一句英文原句（若圖片僅為單字表無完整句子，可留空字串 ""）。
5. 必須嚴格回傳合法 JSON，不可包含 Markdown 標記或額外文字，結構如下：
{
  "summary_zh": "用一句繁體中文簡述這張圖片的文章或考題主題",
  "extracted_words": [
    {
      "word": "單字原型",
      "original_in_text": "圖片中出現的原始字形",
      "pos": "詞性縮寫，如 n. / v. / adj. / phr.",
      "ceec_level": "Level 3 / Level 4 / Level 5 / Level 6",
      "context_meaning_zh": "在本文語境中的繁體中文意思",
      "example_from_text": "圖片中的英文原句"
    }
  ]
}`;

export async function POST(request: Request) {
  try {
    const { imageBase64 } = (await request.json()) as { imageBase64?: string };

    if (!imageBase64 || !imageBase64.startsWith('data:image/')) {
      return NextResponse.json({ error: '請提供有效的圖片檔案' }, { status: 400 });
    }

    const response = await fetch(`${process.env.AI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL,
        response_format: { type: 'json_object' },
        temperature: 0.2,
        messages: [
          { role: 'system', content: OCR_SYSTEM_PROMPT },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: '請辨識這張圖片中的英文內容，並萃取出學測核心單字清單：',
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageBase64,
                },
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json({ error: `AI 圖片辨識失敗: ${errText}` }, { status: 502 });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    const parsed = JSON.parse(content);

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('OCR error:', error);
    return NextResponse.json({ error: '圖片辨識發生錯誤，請確認圖片清晰後重試' }, { status: 500 });
  }
}