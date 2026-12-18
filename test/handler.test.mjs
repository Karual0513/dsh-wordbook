import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createWordbookFetch, ROUTE } from '../lib/handler.js';
import { WordbookStore } from '../lib/store.js';

const silentLogger = { error() {} };

function makeHost(overrides = {}) {
  const requests = [];
  const host = {
    agentDefaultModel: {
      currentSelection: () => ({ provider: 'test-provider', model: 'test-model', reasoningEffort: 'low' }),
    },
    llm: {
      stream(options) {
        requests.push(options);
        return (async function* reply() {
          yield { type: 'text-delta', index: 0, text: '{"translation":"上下文窗口","generalMeaning":"上下文的长度范围","partOfSpeech":"noun","note":"指模型一次能处理的文本范围。"}' };
          yield { type: 'finish', reason: { kind: 'stop' } };
        })();
      },
    },
    textToSpeech: {
      snapshot: () => ({
        selected: 'deepseek-tts',
        providers: [{
          id: 'deepseek-tts',
          name: 'DeepSeek',
          availability: { phase: 'ready' },
          voice: 'stella',
          voices: ['stella', 'tide'],
          audio: { encoding: 'pcm-s16le', sampleRate: 24_000 },
          maxCharacters: 5000,
        }],
      }),
      resolve: ({ text }) => ({
        text,
        voice: 'stella',
        provider: {
          info: { audio: { encoding: 'pcm-s16le', sampleRate: 24_000 } },
          synthesize: async function* fake() {
            yield Uint8Array.from([0, 0, 1, 0, 2, 0, 3, 0]);
          },
        },
      }),
      synthesize: async function* fakeSynth() {
        yield Uint8Array.from([0, 0, 1, 0, 2, 0, 3, 0]);
      },
    },
    ...overrides,
  };
  return { host, requests };
}

async function call(handler, payload, init = {}) {
  return handler(new Request(`http://127.0.0.1${ROUTE}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    ...init,
  }));
}

async function withHandler(run, hostOverrides) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-wordbook-handler-'));
  try {
    const store = new WordbookStore(path.join(dir, 'vocabulary.json'));
    const { host, requests } = makeHost(hostOverrides);
    await run({ handler: createWordbookFetch({ host, store, logger: silentLogger }), store, requests, host });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test('translates through ctx.llm, speaks via ctx.textToSpeech, and persists CRUD', async () => {
  await withHandler(async ({ handler, requests }) => {
    let response = await call(handler, { action: 'list' });
    let body = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(body.items, []);
    assert.equal(body.status.tts.ready, true);
    assert.equal(body.status.tts.voice, 'stella');
    assert.equal(body.status.model.provider, 'test-provider');

    response = await call(handler, { action: 'translate', term: 'context window', context: 'A larger context window helps.' });
    body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.translation, '上下文窗口');
    assert.equal(body.model.model, 'test-model');
    assert.equal(requests.length, 1);
    assert.equal(requests[0].provider, 'test-provider');
    assert.equal(requests[0].model, 'test-model');
    assert.equal(requests[0].reasoningEffort, 'low');
    assert.match(requests[0].messages[0].content[0].text, /A larger context window helps\./);

    response = await call(handler, { action: 'speak', text: 'context window' });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'audio/wav');
    const wav = Buffer.from(await response.arrayBuffer());
    assert.equal(wav.subarray(0, 4).toString(), 'RIFF');
    assert.equal(wav.byteLength, 44 + 8);

    response = await call(handler, {
      action: 'add',
      term: 'context window',
      translation: body.translation,
      generalMeaning: body.generalMeaning,
      partOfSpeech: body.partOfSpeech,
      note: body.note,
      context: 'A larger context window helps.',
      source: 'test page',
      sourceType: 'text',
    });
    body = await response.json();
    assert.equal(body.created, true);
    const id = body.item.id;
    assert.equal(body.status.count, 1);
    response = await call(handler, { action: 'list' });
    body = await response.json();
    assert.equal(body.items.length, 1);
    assert.equal(body.items[0].term, 'context window');
    response = await call(handler, { action: 'lookup', term: ' CONTEXT   window ' });
    body = await response.json();
    assert.equal(body.ok, true);
    assert.equal(body.item.id, id);
    response = await call(handler, { action: 'lookup', term: 'not saved' });
    assert.equal((await response.json()).item, null);

    response = await call(handler, { action: 'update', id, patch: { translation: '上下文窗口（人工修订）' } });
    body = await response.json();
    assert.equal(body.item.translation, '上下文窗口（人工修订）');
    response = await call(handler, { action: 'add', term: 'Context Window', translation: '重复', context: '', source: '', sourceType: '' });
    body = await response.json();
    assert.equal(body.created, false);
    assert.equal(body.item.id, id);

    response = await call(handler, { action: 'delete', id });
    body = await response.json();
    assert.equal(body.removed, true);
    assert.equal((await call(handler, { action: 'list' }).then(r => r.json())).items.length, 0);
  });
});

test('reports classified TTS, LLM, and input failures clearly', async () => {
  await withHandler(async ({ handler, host }) => {
    let response = await call(handler, { action: 'speak', text: 'word' });
    assert.equal(response.status, 200);

    host.textToSpeech.snapshot = () => ({
      selected: 'deepseek-tts',
      providers: [{ id: 'deepseek-tts', availability: { phase: 'unavailable', reason: 'sign-in-required' } }],
    });
    response = await call(handler, { action: 'speak', text: 'word' });
    let body = await response.json();
    assert.equal(response.status, 502);
    assert.equal(body.error.code, 'TTS_FAILED');
    assert.match(body.error.message, /登录 DeepSeek/);

    host.llm.stream = () => (async function* failed() {
      yield { type: 'finish', reason: { kind: 'error', failure: { code: 'RATE_LIMIT', message: 'busy' } } };
    })();
    response = await call(handler, { action: 'translate', term: 'word', context: 'A word.' });
    body = await response.json();
    assert.equal(response.status, 502);
    assert.equal(body.error.code, 'LLM_FAILED');
    assert.match(body.error.message, /限流|额度/);

    response = await call(handler, { action: 'translate', term: '   ' });
    body = await response.json();
    assert.equal(response.status, 400);
    assert.equal(body.error.code, 'INVALID_INPUT');

    response = await call(handler, { action: 'nope' });
    assert.equal(response.status, 400);
    response = await call(handler, { action: 'update', id: 'missing', patch: { translation: 'x' } });
    assert.equal(response.status, 404);
    response = await handler(new Request(`http://127.0.0.1${ROUTE}`, { method: 'GET' }));
    assert.equal(response.status, 405);
    response = await handler(new Request(`http://127.0.0.1${ROUTE}`, { method: 'POST', body: '{oops' }));
    assert.equal(response.status, 400);
  });
});
