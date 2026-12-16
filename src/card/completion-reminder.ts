import type { CompletionReminderOutcome } from '../config/schema';
import { COMPLETION_REMINDER_COPY } from './completion-reminder-copy';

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
  const copy = COMPLETION_REMINDER_COPY[input.outcome];
  const variants = input.cardUpdated ? copy.updated : copy.updateFailed;
  const template = variants[Math.floor(Math.random() * variants.length)]!;
  const message = template.replace(/\{任务\}|\{耗时\}/g, (placeholder) => placeholder === '{任务}' ? task : elapsed);
  const separator = message.startsWith('「') ? '' : ' ';

  const content = [
    [
      { tag: 'at', user_id: input.requesterOpenId },
      { tag: 'text', text: ` ${copy.icon}${separator}${message}` },
    ],
  ];
  const footer = typeof input.successFooter === 'string' ? input.successFooter.trim() : '';
  if (input.outcome === 'done' && footer) {
    // 用不换行空格保留空白段落，避免飞书客户端折叠空段。
    content.push([{ tag: 'text', text: '\u00a0' }], [{ tag: 'text', text: footer }]);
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
