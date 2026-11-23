import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { signalingFrameMetadata } from './signaling-diagnostics';

test('signaling diagnostics expose protocol metadata, not conversation or credentials', () => {
  const metadata = signalingFrameMetadata(JSON.stringify({ type: 2, token: 'private', payload: { conn_init_ack: { success: true, token: 'private' }, transcription: { text: 'private conversation' } } }));
  assert.deepEqual(metadata, { encoding: 'json', type: 2, ackSuccess: true });
});
test('unparseable and binary frames never appear in diagnostics', () => {
  assert.deepEqual(signalingFrameMetadata('private unparseable content'), { encoding: 'non-json' });
  assert.deepEqual(signalingFrameMetadata(new Uint8Array([1, 2])), { encoding: 'binary' });
});