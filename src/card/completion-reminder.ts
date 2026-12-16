import type { CompletionReminderOutcome } from '../config/schema';

/** Payload inputs for the extra Feishu reply emitted after a run card settles. */
export interface CompletionReminderPost {
  requesterOpenId: string;
  outcome: Extract<CompletionReminderOutcome, 'done' | 'error' | 'idle_timeout'>;
  elapsedMs: number;
  /** Short, user-authored task summary. Empty/whitespace falls back to “本轮任务”. */
  summary?: string;
  /** False when the terminal CardKit update exhausted its retries. */
  cardUpdated: boolean;

  /** 成功提醒末尾追加的文字。 */
  successFooter?: string;
}

/** Human-readable wall-clock duration, rounded down to whole seconds. */
export function formatCompletionElapsed(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} 小时`);
  if (minutes > 0) parts.push(`${minutes} 分`);
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds} 秒`);
  return parts.join(' ');
}

/**
 * Build a native Feishu `post` body. The requester is a structured `at` node,
 * not markdown text, so this extra reply enters Feishu's real mention/message
 * notification path. The returned value is ready for `im.v1.message.reply`'s
 * `content` field.
 */
export function buildCompletionReminderContent(input: CompletionReminderPost): string {
  const task = compactSummary(input.summary);
  const elapsed = formatCompletionElapsed(input.elapsedMs);
  const messageByOutcome = {
    done: input.cardUpdated
      ? ` ✅「${task}」搞定了，花了我 ${elapsed}。喏，结果在上面。`
      : ` ✅「${task}」花了我 ${elapsed}，活儿已经做完了。卡片没刷上，先看上面的输出，省得再跑一遍。`,
    error: input.cardUpdated
      ? ` ⚠️「${task}」忙活了 ${elapsed}，这回碰壁了。报错在上面，先看看卡在哪儿，别急着重来。`
      : ` ⚠️「${task}」试了 ${elapsed}，没跑成。卡片也没刷上，先看看上面的输出，兴许线索还在。`,
    idle_timeout: input.cardUpdated
      ? ` ⏱「${task}」等了 ${elapsed}，超时停下来了。先看看上面做到哪儿了，想接着做就说一声。`
      : ` ⏱「${task}」等了 ${elapsed}，超时停了，卡片也没刷上。先看看上面已经发出来的内容，能接着做就省点力气。`,
  };

  const content = [
    [
      { tag: 'at', user_id: input.requesterOpenId },
      { tag: 'text', text: messageByOutcome[input.outcome] },
    ],
  ];
  const footer = typeof input.successFooter === 'string' ? input.successFooter.trim() : '';
  if (input.outcome === 'done' && footer) {
    content.push([{ tag: 'text', text: footer }]);
  }

  return JSON.stringify({
    zh_cn: {
      title: '',
      content,
    },
  });
}

function compactSummary(summary?: string): string {
  const clean = (summary ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return '本轮任务';
  return clean.length > 32 ? `${clean.slice(0, 31)}…` : clean;
}
