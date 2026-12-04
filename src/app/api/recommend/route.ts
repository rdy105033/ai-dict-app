import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const {
      levelGroup,
      excludeWords = [],
      randomLetters = [],
      randomTheme = '',
      randomSeed,
    } = (await request.json()) as {
      levelGroup?: string;
      excludeWords?: string[];
      randomLetters?: string[];
      randomTheme?: string;
      randomSeed?: number;
    };

    const targetLevel = levelGroup || '4';
    const levelInstruction =
      targetLevel === '1-2'
        ? '台灣大考中心（CEEC）高中英文參考詞彙表 Level 1 至 Level 2 的基礎核心高頻單字'
        : `台灣大考中心（CEEC）高中英文參考詞彙表 Level ${targetLevel} 的學測高頻核心單字`;

    const excludeListText =
      excludeWords.length > 0 ? excludeWords.slice(-80).join(', ') : '無';

    const randomParts: string[] = [];
    if (randomLetters.length > 0) {
      randomParts.push(
        `優先挑選以英文字母「${randomLetters.join('、')}」開頭的單字（可平均分配在這些字母中）`
      );
    }
    if (randomTheme) {
      randomParts.push(`優先挑選常見於「${randomTheme}」學測閱讀測驗或克漏字文章中的核心字彙`);
    }
    const randomInstruction =
      randomParts.length > 0
        ? `\n5. 本次隨機抽樣條件（隨機種子 #${randomSeed ?? 1}）：${randomParts.join('；')}，避免每次都只挑參考書最常見的入門範例字。`
        : '';

    const prompt = `請從「${levelInstruction}」中，精選 10 個歷屆大學學測最常考、或最適合台灣高中生提升閱讀與寫作能力的英文單字（原型）。

規則：
1. 絕對不可重複以下已出現過的單字：${excludeListText}
2. 必須嚴格符合台灣大考中心詞彙分級表該 Level 的難度定位，不可過於冷僻。
3. tag 請從「學測高頻」「作文替換字」「克漏字重點」「易混淆字」「一字多義」「閱讀關鍵」中擇一最適合的標籤。
4. 嚴格回傳合法 JSON，格式如下：
{
  "words": [
    {
      "word": "英文單字原型",
      "pos": "v. / adj. / n. 等詞性縮寫",
      "meaning_zh": "精準台灣繁體中文常考釋義",
      "exactLevel": 4,
      "tag": "學測高頻"
    }
  ]
}${randomInstruction}`;

    const response = await fetch(`${process.env.AI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL,
        response_format: { type: 'json_object' },
        temperature: 0.75,
        messages: [
          {
            role: 'system',
            content:
              '你是專精於台灣大考中心（CEEC）7000 單字分級表與學測英語命題分析的詞彙專家，只輸出合法 JSON。',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json({ error: `AI 推薦服務錯誤: ${errText}` }, { status: 502 });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    const parsed = JSON.parse(content);

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Recommend error:', error);
    return NextResponse.json({ error: '單字推薦生成失敗，請稍後再試' }, { status: 500 });
  }
}
