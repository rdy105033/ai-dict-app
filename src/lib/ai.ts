interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface CallAiJsonOptions {
  messages: ChatMessage[];
  temperature?: number;
  maxRetries?: number;
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function callAiForJson<T = unknown>({
  messages,
  temperature = 0.7,
  maxRetries = 2,
}: CallAiJsonOptions): Promise<T> {
  const baseUrl = process.env.AI_BASE_URL;
  const apiKey = process.env.AI_API_KEY;
  const primaryModel = process.env.AI_MODEL;
  const fallbackModel = process.env.AI_FALLBACK_MODEL; // 選填：可在 .env 設定備援模型

  let lastStatus = 500;
  let lastRawError = '';

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    // 若已重試到最後一次且有設定備援模型，自動切換過去
    const modelToUse =
      attempt === maxRetries && fallbackModel ? fallbackModel : primaryModel;

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelToUse,
        response_format: { type: 'json_object' },
        temperature,
        messages,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      const rawContent: string = data.choices?.[0]?.message?.content || '{}';
      const cleaned = rawContent
        .replace(/^```json\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();
      return JSON.parse(cleaned) as T;
    }

    lastStatus = response.status;
    lastRawError = await response.text();

    // 遇到 503 伺服器忙碌或 429 頻率限制時，等待後自動重試
    if (RETRYABLE_STATUS.has(response.status) && attempt < maxRetries) {
      const delayMs = 1500 * (attempt + 1); // 第 1 次等 1.5 秒，第 2 次等 3 秒
      await sleep(delayMs);
      continue;
    }

    break;
  }

  if (lastStatus === 503) {
    throw new Error('AI 伺服器目前尖峰忙碌中（503），請稍候幾秒再試一次');
  }
  if (lastStatus === 429) {
    throw new Error('AI 請求次數過於頻繁（429），請稍候再試');
  }

  throw new Error(`AI 服務暫時異常 (${lastStatus})，請稍後再試`);
}
