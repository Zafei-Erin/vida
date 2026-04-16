import type { ChatModelAdapter } from '@assistant-ui/react';
import { useCardStore, type AffirmationData } from '@/store/cards';

type StreamEvent =
  | { type: 'text'; delta: string }
  | { type: 'card'; card: AffirmationData }
  | { type: 'image'; cardId: string | null; url: string }
  | { type: 'image_error'; message: string };

function parseEvent(line: string): StreamEvent | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as StreamEvent;
  } catch (err) {
    console.warn('[chat-adapter] bad NDJSON line:', trimmed, err);
    return null;
  }
}

export const chatAdapter: ChatModelAdapter = {
  async *run({ messages, abortSignal }) {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
      signal: abortSignal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`chat request failed: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';
    let buffer = '';

    const handle = (ev: StreamEvent): boolean => {
      // 返回 true 表示需要向 assistant-ui 推新的内容帧
      if (ev.type === 'text') {
        fullText += ev.delta;
        return true;
      }
      if (ev.type === 'card') {
        useCardStore.getState().addAffirmation(ev.card);
        return false;
      }
      if (ev.type === 'image') {
        useCardStore.getState().addImage(ev.url);
        return false;
      }
      if (ev.type === 'image_error') {
        console.warn('[chat-adapter] image gen error:', ev.message);
        return false;
      }
      return false;
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        let newlineIdx: number;
        let dirty = false;
        while ((newlineIdx = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, newlineIdx);
          buffer = buffer.slice(newlineIdx + 1);
          const ev = parseEvent(line);
          if (ev && handle(ev)) dirty = true;
        }
        if (dirty) {
          yield { content: [{ type: 'text', text: fullText }] };
        }
      }

      // flush decoder tail + 残余 buffer
      buffer += decoder.decode();
      if (buffer.trim()) {
        const ev = parseEvent(buffer);
        if (ev && handle(ev)) {
          yield { content: [{ type: 'text', text: fullText }] };
        }
      }
    } finally {
      reader.releaseLock();
    }
  },
};
