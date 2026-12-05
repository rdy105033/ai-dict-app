export type ChatContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | ChatContentPart[];
}

interface CallAiJsonOptions {
  messages: ChatMessage[];
  temperature?: number;
  maxRetries?: number;
  timeoutMs?: number;
  maxTokens?: number;
}

const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function callAiForJson<T = unknown>({
  messages,
  temperature = 0.7,
  maxRetries = 2,
  timeoutMs = 15000,
  maxTokens,
}: CallAiJsonOptions): Promise<T> {
  const baseUrl = process.env.AI_BASE_URL?.trim();
  const apiKey = process.env.AI_API_KEY?.trim();
  const primaryModel = process.env.AI_MODEL?.trim();
  const fallbackModel = process.env.AI_FALLBACK_MODEL?.trim();

  if (!baseUrl || !apiKey || !primaryModel) {
    throw new Error('缺少 AI_BASE_URL、AI_API_KEY 或 AI_MODEL 環境變數設定');
  }

  const hasDistinctFallback = Boolean(fallbackModel && fallbackModel !== primaryModel);
  let lastStatus = 500;
  let lastErrorText = '';

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const modelToUse =
      attempt >= 1 && hasDistinctFallback ? fallbackModel! : primaryModel;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const payload: Record<string, unknown> = {
        model: modelToUse,
        response_format: { type: 'json_object' },
        temperature,
        messages,
      };
      if (typeof maxTokens === 'number' && maxTokens > 0) {
        payload.max_tokens = maxTokens;
      }

      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      clearTimeout(timer);

      if (response.ok) {
        const data = await response.json();
        const rawContent: string = data.choices?.[0]?.message?.content || '{}';
        const cleaned = rawContent
          .replace(/^```json\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim();
        const firstBrace = cleaned.indexOf('{');
        const lastBrace = cleaned.lastIndexOf('}');
        const jsonSlice =
          firstBrace !== -1 && lastBrace > firstBrace
            ? cleaned.slice(firstBrace, lastBrace + 1)
            : cleaned;
        return JSON.parse(jsonSlice) as T;
      }

      lastStatus = response.status;
      lastErrorText = await response.text();

      if (response.status === 404) {
        if (attempt === 0 && hasDistinctFallback) {
          continue;
        }
        throw new Error(
          `模型「${modelToUse}」已下線或不存在 (404)，請更新 Vercel 的 AI_MODEL 環境變數`
        );
      }

      if (RETRYABLE_STATUS.has(response.status) && attempt < maxRetries) {
        const jitter = Math.floor(Math.random() * 250);
        await sleep(450 * (attempt + 1) + jitter);
        continue;
      }

      break;
    } catch (err) {
      clearTimeout(timer);
      const isTimeout =
        err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError');

      if (isTimeout) {
        lastStatus = 503;
        lastErrorText = 'Upstream model timeout';
        if (attempt < maxRetries) {
          continue;
        }
        break;
      }

      if (attempt < maxRetries) {
        await sleep(450 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }

  if (lastStatus === 503) {
    throw new Error('AI 伺服器目前尖峰忙碌中（503），請稍候幾秒再試一次');
  }
  if (lastStatus === 429) {
    throw new Error('AI 請求次數過於頻繁（429），請稍候再試');
  }

  throw new Error(`AI 服務異常 (${lastStatus})：${lastErrorText.slice(0, 120)}`);
}
