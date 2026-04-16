import { Hono } from 'hono';
import { getClient } from '../lib/llm.js';
import { env } from '../lib/env.js';

export const cards = new Hono();

// assistant-ui 发来的消息形状
type IncomingPart = { type: 'text'; text: string } | { type: string; [k: string]: unknown };
type IncomingMessage = {
  role: 'user' | 'assistant' | 'system' | string;
  content: string | IncomingPart[];
};
type IncomingBody = { messages: IncomingMessage[] };

// 提取消息中的纯文本
function extractText(content: string | IncomingPart[]): string {
  if (typeof content === 'string') return content;
  return content
    .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
    .map((p) => p.text)
    .join('\n');
}

// 判断情绪卡片生成的 Prompt
const CARDS_GENERATION_PROMPT = `你是一位擅长情感分析和心理疗愈的专家。
请分析以下用户和助手的对话记录，判断是否能够明确识别出用户的情绪状态。

**判断标准：**
- 对话中用户表达了具体的情绪体验（开心、难过、焦虑、平静、愤怒、迷茫等）
- 对话轮次 ≥ 3 条
- 情绪表达足够明确，可以生成针对性的肯定语

**如果能识别情绪：**
返回以下 JSON 格式（单个卡片）：
{
  "hasCards": true,
  "card": {
    "title": "简短有力的肯定语（中文，10-20字）",
    "subtitle": "引导语或补充说明（中文，15-30字）",
    "emotion": "情绪关键词（中文，1-3个词）",
    "emotionType": "情绪类型（英文，选一个：calm/joyful/anxious/sad/angry/confused/energetic）"
  }
}

**如果无法识别情绪：**
返回以下 JSON 格式：
{
  "hasCards": false
}

**要求：**
1. 只返回纯 JSON，不要有任何额外文字
2. 肯定语要温暖、简洁、有力
3. emotionType 必须从给定的选项中选择
4. 字数严格控制在要求范围内

**对话记录：**
`;

cards.post('/', async (c) => {
  const body = await c.req.json<IncomingBody>().catch((): IncomingBody => ({ messages: [] }));
  const messages = body.messages ?? [];

  // 过滤出 user 和 assistant 消息，按时间排序
  const chatMessages = messages
    .filter((m) => m.role === 'user' || m.role === 'assistant')
    .map((m) => `${m.role}: ${extractText(m.content)}`)
    .join('\n');

  // 消息太少，直接返回空状态
  if (messages.length < 3) {
    return c.json({ hasCards: false });
  }

  const client = getClient();

  try {
    const response = await client.messages.create({
      model: env.LLM_MODEL,
      max_tokens: 500,
      messages: [
        {
          role: 'user',
          content: CARDS_GENERATION_PROMPT + chatMessages,
        },
      ],
    });

    const content = response.content[0];
    if (content.type === 'text') {
      const text = content.text.trim();

      // 尝试解析 JSON
      try {
        // 移除可能的 markdown 代码块标记
        const cleanText = text.replace(/^```json\s*|\s*```$/g, '').trim();
        const parsed = JSON.parse(cleanText);

        // 验证格式
        if (parsed.hasCards && parsed.card) {
          return c.json({
            hasCards: true,
            card: {
              id: Date.now().toString(),
              ...parsed.card,
            },
          });
        }

        return c.json({ hasCards: false });
      } catch {
        // JSON 解析失败，返回空状态
        return c.json({ hasCards: false });
      }
    }

    return c.json({ hasCards: false });
  } catch (error) {
    console.error('Cards generation error:', error);
    return c.json({ hasCards: false });
  }
});
