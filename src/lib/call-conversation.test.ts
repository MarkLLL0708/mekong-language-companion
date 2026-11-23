import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { CallConversationPacer } from './call-conversation';
import { buildSystemPrompt, type CompanionPersona } from './companion.prompt';

test('one opening, first silence check-in at 12 seconds', () => {
  const p = new CallConversationPacer(1000);
  assert.equal(p.next(1000), 'opening');
  p.assistantActivity(2000, true); p.assistantActivity(3000, false);
  assert.equal(p.next(14999), null);
  assert.equal(p.next(15000), 'pause');
});
test('back off until 40 seconds, stop after two attempts', () => {
  const p = new CallConversationPacer(1000);
  p.next(1000); p.assistantActivity(3000, false);
  p.next(15000); p.assistantActivity(17000, false);
  assert.equal(p.next(40999), null);
  assert.equal(p.next(41000), 'presence');
  p.assistantActivity(68000, false);
  assert.equal(p.next(180000), null);
});
test('user activity resets silence and assistant speaking suppresses prompts', () => {
  const p = new CallConversationPacer(1000);
  p.next(1000); p.assistantActivity(3000, false);
  p.userActivity(19000);
  assert.equal(p.next(21000), null);
  p.assistantActivity(22000, true);
  assert.equal(p.next(60000), null);
  p.assistantActivity(61000, false);
  assert.equal(p.next(72999), null);
  assert.equal(p.next(73000), 'pause');
});
test('call personality composition receives persisted mood, habits, relationship and memory', () => {
  const companion: CompanionPersona = { name: 'Linh', region: 'bac', city: 'Hà Nội', job: 'designer', age_vibe: '24', personality: 'playful', persona_gender: 'female', persona_style: '', address_self: 'em', address_other: 'anh', memory_summary: 'Likes coffee', mode: 'companion', chat_language: 'vi', character_romance_style: 'warm' };
  const prompt = buildSystemPrompt(companion, 'male', { facts: ['meeting tomorrow'], weekday: 'Thursday', date: '22/10', partOfDay: 'afternoon', gap: '1 hour' }, { habits: { sends_multiple: false }, emoji: '', mood: 'happy', energy: 83, affection: 62, stage: 4, romanceIntensity: 3, imageCategories: [] });
  assert.ok(prompt.includes('mood happy, năng lượng 83/100, mức thân thiết 62/100'));
  assert.ok(prompt.includes('GIAI ĐOẠN QUAN HỆ: 4'));
  assert.ok(prompt.includes('meeting tomorrow'));
  assert.ok(prompt.includes('Bạn thường gộp ý vào một tin'));
});
import { callModeDelivery } from './call-conversation';
test('intimate and normal calls use distinct delivery', () => {
  assert.match(callModeDelivery(true), /THÂN MẬT ĐÊM KHUYA/);
  assert.doesNotMatch(callModeDelivery(false), /THÂN MẬT ĐÊM KHUYA/);
  assert.match(callModeDelivery(false), /GỌI VIDEO BÌNH THƯỜNG/);
});
