import { test } from "node:test";
import assert from "node:assert/strict";
import { isReminderPushDue } from "./reminder-push";

const now = new Date("2026-11-19T12:00:00Z");
test("due, open, never pushed → push", () => assert.equal(isReminderPushDue({ due_at: "2026-11-19T11:59:00Z", done: false, pushed_at: null }, now), true));
test("not yet due → no push", () => assert.equal(isReminderPushDue({ due_at: "2026-11-19T12:01:00Z", done: false, pushed_at: null }, now), false));
test("already pushed → never twice", () => assert.equal(isReminderPushDue({ due_at: "2026-11-19T11:00:00Z", done: false, pushed_at: "2026-11-19T11:00:30Z" }, now), false));
test("done → no push", () => assert.equal(isReminderPushDue({ due_at: "2026-11-19T11:00:00Z", done: true, pushed_at: null }, now), false));
test("over 24h late → no push", () => assert.equal(isReminderPushDue({ due_at: "2026-11-18T11:00:00Z", done: false, pushed_at: null }, now), false));
