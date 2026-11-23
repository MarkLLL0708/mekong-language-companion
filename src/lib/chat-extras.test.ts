import { test } from "node:test";
import assert from "node:assert/strict";
import { parseReminder, scenarioById, SCENARIOS } from "./chat-extras";

const now = new Date("2026-11-19T10:00:00");

test("reminder without a time is due one hour later", () => {
  const r = parseReminder("Nhắc anh uống nước nha", now)!;
  assert.equal(r.title, "uống nước");
  assert.equal(r.dueAt.getTime() - now.getTime(), 60 * 60000);
});

test("'in 30 minutes' is due in 30 minutes", () => {
  const r = parseReminder("remind me to stretch in 30 minutes", now)!;
  assert.equal(r.title, "stretch");
  assert.equal(r.dueAt.getTime() - now.getTime(), 30 * 60000);
});

test("'tomorrow' is due at 9:00 next day", () => {
  const r = parseReminder("nhắc em gọi mẹ ngày mai", now)!;
  assert.equal(r.dueAt.getDate(), 20);
  assert.equal(r.dueAt.getHours(), 9);
});

test("normal messages are not reminders", () => {
  assert.equal(parseReminder("hôm nay vui ghê", now), null);
});

test("there are five roleplay scenarios plus free chat", () => {
  assert.equal(SCENARIOS.length, 6);
  assert.equal(scenarioById("nope").id, "free");
});
