import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const {
      category = 'spelling',
      excludeTitles = [],
      randomLetters = [],
      randomAngle = '',
      randomSeed,
    } = (await request.json()) as {
      category?: 'spelling' | 'phrasal';
      excludeTitles?: string[];
      randomLetters?: string[];
      randomAngle?: string;
      randomSeed?: number;
    };

    const topicDesc =
      category === 'phrasal'
        ? '台灣大學學測高頻「同一動詞搭配不同介系詞／副詞的動詞片語組」（例如 call off / call for / call on / call up、make up / make out / make up for、break down / break out / break into 等）'
        : '台灣大學學測詞彙題與克漏字高頻「拼法或字根極為相似的易混淆英文單字組」（例如 principal / principle、conscience / conscious、stationary / stationery、assure / ensure / insure、intense / intensive 等）';

    const excludeText =
      excludeTitles.length > 0 ? excludeTitles.slice(-30).join(' | ') : '無';

    const randomParts: string[] = [];
    if (randomAngle) {
      randomParts.push(`本次出題切入角度為「${randomAngle}」`);
    }
    if (randomLetters.length > 0) {
      randomParts.push(
        `請優先從英文字母「${randomLetters.join('、')}」開頭的單字或核心動詞中發想題組`
      );
    }
    const randomInstruction =
      randomParts.length > 0
        ? `\n6. 本次隨機命題條件（隨機種子 #${randomSeed ?? 1}）：${randomParts.join('；')}，請勿直接使用上方括號內的舉例題組。`
        : '';

    const prompt = `請針對台灣高中生準備大學學測，設計 1 組全新的「${topicDesc}」。

規則：
1. 絕對不可重複以下已出現過的題組：${excludeText}
2. 每組包含 3 個最常考的成員（items），提供精準台灣繁體中文常考釋義、高頻搭配詞（collocation）與自然學測級例句。
3. tip_zh 提供一句幽默好記的「台灣高中生秒懂辨析口訣或字根心法」。
4. quizzes 提供 2 題四選一情境填空測驗題，選項必須就是本組的易混淆字彙（可加上 1 個干擾項湊滿 4 個），explanation_zh 用繁體中文清楚說明為何選該字。
5. 嚴格回傳合法 JSON，結構如下：
{
  "category": "${category}",
  "title": "word1 / word2 / word3",
  "tip_zh": "口訣：...",
  "items": [
    {
      "word": "單字或片語",
      "pos": "v. / adj. / phr.",
      "meaning_zh": "台灣繁體中文常考釋義",
      "collocation": "常見搭配詞",
      "example_en": "英文例句",
      "example_zh": "繁體中文翻譯"
    }
  ],
  "quizzes": [
    {
      "sentence": "包含 ______ 空格的英文句子",
      "options": ["選項1", "選項2", "選項3", "選項4"],
      "answer": "正確選項（必須與 options 其中一項完全相同）",
      "explanation_zh": "繁體中文解析"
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
              '你是專精於台灣大學學測（GSAT）詞彙題與克漏字命題分析的英語名師，只輸出合法 JSON。',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json({ error: `AI 生成錯誤: ${errText}` }, { status: 502 });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    const parsed = JSON.parse(content);

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Confusable API error:', error);
    return NextResponse.json({ error: '易混淆字組生成失敗，請稍後再試' }, { status: 500 });
  }
}
