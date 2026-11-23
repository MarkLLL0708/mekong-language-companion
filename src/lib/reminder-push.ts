/** Pure rules for phone reminder alerts. */
export const PUSH_WINDOW_MS = 24 * 60 * 60 * 1000;

export type PushableReminder = { due_at: string; done: boolean; pushed_at: string | null };

/** A reminder is pushed once: when it is due, not done, not already pushed, and at most 24h late. */
export function isReminderPushDue(r: PushableReminder, now: Date): boolean {
  if (r.done || r.pushed_at) return false;
  const due = new Date(r.due_at).getTime();
  return due <= now.getTime() && now.getTime() - due <= PUSH_WINDOW_MS;
}

export function reminderNotification(name: string, title: string, companionId: string) {
  return { title: `${name} 💬`, body: `Đến giờ rồi nè: ${title}`, url: `/app/chat/${companionId}`, tag: `reminder-${companionId}` };
}
