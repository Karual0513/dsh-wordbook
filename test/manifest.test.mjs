import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = relative => readFile(path.join(root, relative), 'utf8');

test('manifest declares exports, bundle patch, and a compatible DSH engine', async () => {
  const pkg = JSON.parse(await read('package.json'));
  assert.equal(pkg.name, 'dsh-wordbook');
  assert.equal(pkg.version, '0.2.0');
  assert.equal(pkg.engines.dsh, '^0.4.0-alpha.1');
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
  assert.equal(pkg.dsh.client.platform, 'web');
  assert.equal(pkg.exports['.'], './index.js');
  assert.equal(pkg.exports['./client'], './client.js');
  assert.equal(pkg.exports['./icon'], './icon.svg');
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json');
  for (const required of ['index.js', 'client.js', 'lib', 'cordis.patch.yml', 'locale/*.json', 'icon.svg', 'README.md', 'LICENSE']) {
    assert.ok(pkg.files.includes(required), `files should include ${required}`);
  }
});

test('localized display metadata exists in Chinese and English', async () => {
  for (const [file, title] of [['locale/zh.json', '词汇库'], ['locale/en.json', 'Vocabulary']]) {
    const locale = JSON.parse(await read(file));
    assert.ok(locale.meta.title.includes(title));
    assert.ok(locale.meta.description.length > 60);
    assert.equal(locale.meta.detail, undefined, 'README fallback is intentional; no preview document is declared');
  }
});

test('icon is self-contained original SVG within the size limit', async () => {
  const icon = await read('icon.svg');
  assert.ok((await stat(path.join(root, 'icon.svg'))).size < 256 * 1024);
  assert.match(icon, /^<svg[^>]+viewBox="0 0 36 36"/);
  assert.doesNotMatch(icon, /<(script|style|text|image|foreignObject)\b/i);
  assert.doesNotMatch(icon, /\son\w+=/i);
});

test('README documents limitations and links a verification record', async () => {
  const readme = await read('README.md');
  assert.match(readme, /OCR/);
  assert.match(readme, /docs\/VERIFICATION\.md/);
  assert.ok((await stat(path.join(root, 'docs', 'VERIFICATION.md'))).isFile());
});
