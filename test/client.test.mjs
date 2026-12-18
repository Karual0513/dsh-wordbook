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
const reactStub = {
  createElement() {},
  useEffect() {},
  useState() {},
  useSyncExternalStore() {},
};
const plugin = definition.factory(name => {
  if (name !== 'react') throw new Error(`unexpected module: ${name}`);
  return reactStub;
});

test('client module registers under its package id and exports an activation', () => {
  assert.equal(definition.id, 'dsh-wordbook');
  assert.equal(typeof plugin.apply, 'function');
  assert.deepEqual(plugin.inject, ['slots']);
});

test('selection context is clipped around the selected term', () => {
  const { normalizeSpace, clipContext } = plugin.__test;
  assert.equal(normalizeSpace('  a\u00a0 b \n\n\n c  '), 'a b\n\nc');
  const long = `${'prefix '.repeat(500)}target term${' suffix'.repeat(500)}`;
  const clipped = clipContext(long, 'target term');
  assert.equal(clipped.length, 2400);
  assert.match(clipped, /target term/);
  assert.equal(clipContext('short context', 'context'), 'short context');
});

test('client formats a saved timestamp for display', () => {
  const label = plugin.__test.formatCardTime('2026-12-18T08:40:50.909Z');
  assert.match(label, /^2026-12-18 \d{2}:\d{2}$/);
  assert.equal(plugin.__test.formatCardTime('not a date'), '');
});

