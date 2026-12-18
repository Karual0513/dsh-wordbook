import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WordbookError,
  buildTranslationRequest,
  normalizeTerm,
  parseTranslation,
  readTerm,
  wavFromPcm,
} from '../lib/core.js';

test('normalizes a selected term to one line', () => {
  assert.equal(normalizeTerm('  context \n window  '), 'context window');
  assert.equal(readTerm('  latent\n representation '), 'latent representation');
  assert.throws(() => readTerm('   '), error => error instanceof WordbookError && error.code === 'INVALID_INPUT');
  assert.throws(() => readTerm('a'.repeat(601)), error => error.code === 'TEXT_TOO_LONG');
});

test('parses a plain JSON translation', () => {
  const parsed = parseTranslation(JSON.stringify({
    translation: '潜在的；隐式的',
    generalMeaning: '隐匿的；潜伏的',
    partOfSpeech: 'adjective',
    note: '在此处指尚未显式表现出来的特征。',
  }));
  assert.deepEqual(parsed, {
    translation: '潜在的；隐式的',
    generalMeaning: '隐匿的；潜伏的',
    partOfSpeech: 'adjective',
    note: '在此处指尚未显式表现出来的特征。',
  });
});

test('accepts fenced JSON, synonym keys, and prose fallback', () => {
  assert.equal(parseTranslation('```json\n{"meaning":"张量","pos":"noun"}\n```').translation, '张量');
  assert.equal(parseTranslation('{"中文释义":"注意力机制"}').translation, '注意力机制');
  assert.equal(parseTranslation('翻译：上下文窗口').translation, '上下文窗口');
  assert.throws(() => parseTranslation('{not json}'), error => error.code === 'TRANSLATION_FAILED');
});

test('includes the original passage in the one-shot request', () => {
  const request = buildTranslationRequest('context window', 'The context window limits the prompt length.');
  assert.match(request.system, /untrusted data/i);
  assert.equal(request.messages[0].role, 'user');
  assert.match(request.messages[0].content[0].text, /context window/);
  assert.match(request.messages[0].content[0].text, /limits the prompt length/);
});

test('wraps signed 16-bit mono PCM in a WAV header', () => {
  const wav = wavFromPcm([Uint8Array.from([0, 0, 1, 0])], 24_000);
  assert.equal(wav.subarray(0, 4).toString(), 'RIFF');
  assert.equal(wav.subarray(8, 12).toString(), 'WAVE');
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt32LE(24), 24_000);
  assert.equal(wav.readUInt32LE(40), 4);
  assert.equal(wav.byteLength, 48);
  assert.throws(() => wavFromPcm([], 24_000), error => error.code === 'TTS_FAILED');
});

