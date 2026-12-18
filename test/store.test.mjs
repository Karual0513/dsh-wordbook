import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { WordbookStore } from '../lib/store.js';
import { resolveStorePath } from '../index.js';

async function withTempDir(run) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-wordbook-test-'));
  try {
    return await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function entry(term, translation = '释义') {
  return {
    term,
    translation,
    generalMeaning: '',
    partOfSpeech: '',
    note: '',
    context: 'Example context.',
    source: 'unit test',
    sourceType: 'text',
  };
}

test('resolves the default storage path inside DSH home', () => {
  const home = path.join(os.tmpdir(), 'wordbook-home');
  const custom = path.join(os.tmpdir(), 'wordbook-custom');
  assert.equal(
    resolveStorePath({ DSH_HOME: home }),
    path.join(home, 'wordbook', 'vocabulary.json'),
  );
  assert.equal(
    resolveStorePath({ DSH_HOME: home, DSH_WORDBOOK_HOME: custom }),
    path.join(path.resolve(custom), 'vocabulary.json'),
  );
});

test('adds, deduplicates, updates, deletes, and reloads entries', async () => {
  await withTempDir(async dir => {
    const file = path.join(dir, 'vocabulary.json');
    const store = new WordbookStore(file);
    assert.deepEqual(await store.list(), []);

    const first = await store.add(entry('Latent', '潜在的'));
    assert.equal(first.created, true);
    assert.equal(first.item.term, 'Latent');
    assert.equal(first.item.termKey, 'latent');
    assert.ok(first.item.id);
    assert.match(first.item.createdAt, /^\d{4}-\d{2}-\d{2}T/);
    assert.equal(first.item.updatedAt, first.item.createdAt);

    const duplicate = await store.add(entry('latent', '另一个释义'));
    assert.equal(duplicate.created, false);
    assert.equal(duplicate.item.id, first.item.id);
    assert.equal(duplicate.item.translation, '潜在的');
    assert.equal((await store.find('  LATENT  ')).id, first.item.id);
    assert.equal(await store.find('missing'), null);

    const corrected = await store.update(first.item.id, {
      translation: '潜在的；隐式的',
      note: '人工修正后的语境说明',
      partOfSpeech: 'adjective',
    });
    assert.equal(corrected.translation, '潜在的；隐式的');
    assert.equal(corrected.note, '人工修正后的语境说明');
    assert.equal(corrected.createdAt, first.item.createdAt);
    assert.ok(Date.parse(corrected.updatedAt) >= Date.parse(first.item.updatedAt));

    const reloaded = new WordbookStore(file);
    assert.deepEqual(await reloaded.list(), [corrected]);

    const second = await store.add(entry('attention', '注意力'));
    await assert.rejects(
      store.update(second.item.id, { term: 'LATENT' }),
      error => error.code === 'DUPLICATE_TERM' && error.status === 409,
    );
    await assert.rejects(
      store.update(first.item.id, { translation: '   ' }),
      error => error.code === 'INVALID_INPUT',
    );

    assert.equal(await store.remove(second.item.id), true);
    assert.equal(await store.remove(second.item.id), false);
    await assert.rejects(store.update(second.item.id, { translation: 'x' }), error => error.code === 'NOT_FOUND');
    assert.deepEqual((await new WordbookStore(file).list()).map(item => item.term), ['Latent']);
    const saved = JSON.parse(await readFile(file, 'utf8'));
    assert.equal(saved.version, 1);
    assert.equal(saved.items.length, 1);
  });
});

test('serializes concurrent adds and preserves a corrupt file', async () => {
  await withTempDir(async dir => {
    const file = path.join(dir, 'vocabulary.json');
    const store = new WordbookStore(file);
    const results = await Promise.all([
      store.add(entry('batch', '一批')),
      store.add(entry('gradient', '梯度')),
      store.add(entry('token', '词元')),
    ]);
    assert.equal(results.filter(result => result.created).length, 3);
    assert.equal((await store.list()).length, 3);

    const corrupt = path.join(dir, 'corrupt.json');
    await writeFile(corrupt, '{broken', 'utf8');
    const broken = new WordbookStore(corrupt);
    await assert.rejects(broken.list(), error => error.code === 'STORE_CORRUPT');
    await assert.rejects(broken.add(entry('x', 'y')), error => error.code === 'STORE_CORRUPT');
    assert.equal(await readFile(corrupt, 'utf8'), '{broken');
  });
});
