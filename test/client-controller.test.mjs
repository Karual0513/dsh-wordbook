import assert from 'node:assert/strict';
import test from 'node:test';

let definition;
globalThis.window = {
  __ModuleLoader__: {
    load(value) {
      definition = value;
    },
  },
};
await import('../client.js');
const plugin = definition.factory(name => {
  if (name !== 'react') throw new Error(`unexpected module: ${name}`);
  return { createElement() {}, useEffect() {}, useState() {}, useSyncExternalStore() {} };
});
const { controller } = plugin.__test;

function json(payload) {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

test('duplicate saves are detected before translating and never claim to overwrite', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  const existing = {
    id: 'existing-throughput',
    term: 'throughput',
    translation: '吞吐量（人工修订）',
    generalMeaning: '',
    partOfSpeech: 'noun',
    note: '',
    context: 'Higher throughput is better.',
    source: 'test',
    sourceType: 'text',
    createdAt: '2026-12-18T08:52:08.648Z',
    updatedAt: '2026-12-18T09:01:52.164Z',
  };
  const added = {
    ...existing,
    id: 'new-attention',
    term: 'attention',
    termKey: 'attention',
    translation: '注意力（语境义）',
    createdAt: '2026-12-18T09:10:00.000Z',
    updatedAt: '2026-12-18T09:10:00.000Z',
  };
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    if (body.action === 'lookup') {
      return json({ ok: true, item: body.term === 'throughput' ? existing : null });
    }
    if (body.action === 'translate') {
      return json({
        ok: true,
        translation: '注意力（语境义）',
        generalMeaning: '',
        partOfSpeech: 'noun',
        note: '',
        model: { provider: 'test-provider', model: 'test-model' },
      });
    }
    if (body.action === 'add') {
      return json({ ok: true, created: true, item: added, status: { count: 1 } });
    }
    if (body.action === 'list') {
      return json({ ok: true, items: [existing, added], status: { count: 2, tts: { ready: true }, model: null } });
    }
    throw new Error(`unexpected action ${body.action}`);
  };
  try {
    const info = { text: 'throughput', context: 'Higher throughput is better.', source: 'test', sourceType: 'text', x: 100, y: 100 };
    controller.openMenu(info);
    await controller.addFromMenu();
    assert.deepEqual(calls.map(call => call.action), ['lookup'], 'a duplicate must not invoke translation or add');
    assert.equal(controller.state.menu, null);
    assert.equal(controller.state.card.status, 'duplicate');
    assert.equal(controller.state.card.existing.id, existing.id);
    assert.equal(controller.state.card.saved, false);
    assert.equal(controller.state.vocab.items.length, 0);

    controller.closeCard();
    controller.setState(state => ({
      ...state,
      card: {
        id: 7,
        status: 'success',
        text: 'throughput',
        context: 'A different context.',
        source: 'test',
        sourceType: 'text',
        x: 100,
        y: 100,
        translation: '新的语境义',
        generalMeaning: '',
        partOfSpeech: 'noun',
        note: '',
        model: null,
        error: '',
        saved: false,
        saving: false,
        saveError: '',
        existing: null,
      },
    }));
    calls.length = 0;
    await controller.addFromCard();
    assert.deepEqual(calls.map(call => call.action), ['lookup'], 'the card also checks before writing');
    assert.equal(controller.state.card.status, 'duplicate');
    assert.equal(controller.state.card.existing.translation, existing.translation);
    assert.equal(controller.state.card.saved, false);

    controller.closeCard();
    calls.length = 0;
    const attention = {
      text: 'attention', context: 'The attention mechanism weighs tokens.', source: 'test', sourceType: 'text', x: 120, y: 120,
    };
    controller.openMenu(attention);
    await controller.addFromMenu();
    await new Promise(resolve => setTimeout(resolve, 30));
    assert.deepEqual(calls.map(call => call.action), ['lookup', 'translate', 'add', 'list']);
    const add = calls.find(call => call.action === 'add');
    assert.equal(add.term, 'attention');
    assert.equal(add.translation, '注意力（语境义）');
    assert.equal(add.context, 'The attention mechanism weighs tokens.');
    assert.equal(controller.state.card, null, 'a successful menu save does not open a duplicate card');
    assert.equal(controller.state.vocab.loaded, true);
    assert.deepEqual(controller.state.vocab.items.map(item => item.id), ['existing-throughput', 'new-attention']);
    assert.match(controller.state.toast.message, /已入库：attention — 注意力（语境义）/);
    assert.equal(controller.state.toast.tone, 'success');
  } finally {
    controller.dispose();
    globalThis.fetch = originalFetch;
  }
});
