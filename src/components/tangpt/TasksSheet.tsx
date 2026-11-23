import { useCallback, useEffect, useState } from "react";
import { Bell, BellRing, Check, Trash2, X } from "lucide-react";
import { enablePush, pushState, type PushState } from "@/lib/push-client";
import { useProfile } from "@/lib/tangpt-profile";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { QUICK_REMINDERS } from "@/lib/chat-extras";
import { useLang } from "./Language";

export type Reminder = { id: string; title: string; due_at: string; done: boolean };

export function TasksSheet({ companionId, name, onClose }: { companionId: string; name: string; onClose: () => void }) {
  const { t, lang } = useLang();
  const [items, setItems] = useState<Reminder[] | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from("companion_reminders").select("id,title,due_at,done")
      .eq("companion_id", companionId).order("done").order("due_at").limit(50);
    setItems((data as Reminder[]) ?? []);
  }, [companionId]);
  useEffect(() => { void load(); }, [load]);
  const profile = useProfile();
  const [push, setPush] = useState<PushState | null>(null);
  useEffect(() => { void pushState().then(setPush).catch(() => setPush("unsupported")); }, []);
  async function turnOnPush() {
    if (!profile?.userId) return;
    try { const next = await enablePush(profile.userId); setPush(next); if (next === "on") toast.success(t("Đã bật thông báo trên điện thoại", "Phone alerts are on")); }
    catch { toast.error(t("Chưa bật được thông báo, thử lại nhé.", "Couldn't turn on alerts, try again.")); }
  }

  async function add(title: string, minutes: number) {
    const { error } = await supabase.from("companion_reminders").insert({ companion_id: companionId, title, due_at: new Date(Date.now() + minutes * 60000).toISOString() });
    if (error) { toast.error(t("Chưa lưu được, thử lại nhé.", "Couldn't save, try again.")); return; }
    toast.success(t(`${name} sẽ nhắc bạn`, `${name} will remind you`));
    void load();
  }
  async function toggle(item: Reminder) {
    setItems((list) => list?.map((r) => r.id === item.id ? { ...r, done: !r.done } : r) ?? null);
    await supabase.from("companion_reminders").update({ done: !item.done }).eq("id", item.id);
  }
  async function remove(item: Reminder) {
    setItems((list) => list?.filter((r) => r.id !== item.id) ?? null);
    await supabase.from("companion_reminders").delete().eq("id", item.id);
  }
  const fmt = (iso: string) => new Date(iso).toLocaleString(lang === "vi" ? "vi-VN" : "en-US", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });

  return <div className="tasks-sheet" role="dialog" aria-label={t("Lời nhắc", "My reminders")}>
    <header className="tasks-head">
      <button type="button" className="icon-pill" onClick={onClose} aria-label={t("Đóng", "Close")}><X size={18} /></button>
      <strong>{t("Lời nhắc", "My reminders")}</strong>
      <span />
    </header>
    <p className="tasks-intro">{t(`Nhắn “nhắc anh uống nước sau 30 phút” hoặc chọn bên dưới — ${name} sẽ chủ động hỏi han khi đến giờ.`,
      `Text “remind me to drink water in 30 minutes” or pick one below — ${name} will check in when it's time.`)}</p>
    {push && push !== "unsupported" && <div className="push-card">
      {push === "on" ? <><BellRing size={18} /><span>{t("Thông báo điện thoại đang bật — bạn sẽ nhận nhắc kể cả khi đóng app.", "Phone alerts are on — you'll be reminded even with the app closed.")}</span></>
        : push === "ios-install" ? <><Bell size={18} /><span>{t("Trên iPhone: bấm Chia sẻ → “Thêm vào MH chính”, rồi mở TánGPT từ màn hình chính để bật thông báo.", "On iPhone: tap Share → “Add to Home Screen”, then open TánGPT from your home screen to turn on alerts.")}</span></>
        : push === "denied" ? <><Bell size={18} /><span>{t("Thông báo đang bị chặn. Hãy bật lại trong cài đặt trình duyệt.", "Alerts are blocked. Turn them back on in your browser settings.")}</span></>
        : <><Bell size={18} /><span>{t("Nhận nhắc trên điện thoại kể cả khi đóng app.", "Get reminders on your phone even when the app is closed.")}</span><button type="button" className="chat-pill" onClick={() => void turnOnPush()}>{t("Bật", "Turn on")}</button></>}
    </div>}
    <div className="tasks-quick">
      {QUICK_REMINDERS.map((q) => <button key={q.emoji} type="button" className="chat-pill" onClick={() => void add(t(...q.text), q.minutes)}>
        <span aria-hidden>{q.emoji}</span>{t(...q.text)}
      </button>)}
    </div>
    {items === null ? null : items.length === 0
      ? <div className="tasks-empty">
          <div className="tasks-empty-art" aria-hidden><i /><i /><i /></div>
          <b>{t("Chưa có lời nhắc nào", "No reminders yet")}</b>
          <small>{t("Nhờ người ấy nhắc bạn điều gì đó.", "Ask them to remind you about something.")}</small>
        </div>
      : <ul className="tasks-list">{items.map((item) => <li key={item.id} className={item.done ? "done" : ""}>
          <button type="button" className="task-check" aria-pressed={item.done} aria-label={t("Đánh dấu xong", "Mark done")} onClick={() => void toggle(item)}>{item.done && <Check size={14} />}</button>
          <div><span>{item.title}</span><small>{fmt(item.due_at)}</small></div>
          <button type="button" className="icon-pill" aria-label={t("Xóa", "Delete")} onClick={() => void remove(item)}><Trash2 size={15} /></button>
        </li>)}</ul>}
  </div>;
}
