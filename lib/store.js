/**
 * A small durable JSON vocabulary store. All reads and writes go through one
 * promise chain, and writes publish a new file atomically.
 */
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import {
  LIMITS,
  WordbookError,
  cleanText,
  normalizeInline,
  normalizeTerm,
  readContext,
  readSource,
} from './core.js';

export const STORE_VERSION = 1;

function optionalText(value, label, max) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new WordbookError('INVALID_INPUT', `${label}必须是文本。`);
  const text = cleanText(value);
  if (text.length > max) throw new WordbookError('TEXT_TOO_LONG', `${label}过长，最多 ${max} 字符。`);
  return text;
}

function requiredText(value, label, max) {
  const text = optionalText(value, label, max);
  if (text === '') throw new WordbookError('INVALID_INPUT', `${label}不能为空。`);
  return text;
}

/** Convert a create request into the stored shape, rejecting invalid fields. */
export function normalizeNewEntry(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new WordbookError('INVALID_INPUT', '词条数据格式无效。');
  }
  const term = normalizeTerm(requiredText(input.term, '单词或短语', LIMITS.term));
  return {
    term,
    termKey: term.toLocaleLowerCase('en-US'),
    translation: requiredText(input.translation, '释义', LIMITS.translation),
    generalMeaning: optionalText(input.generalMeaning, '常用释义', LIMITS.generalMeaning),
    partOfSpeech: normalizeInline(optionalText(input.partOfSpeech, '词性', LIMITS.partOfSpeech)),
    note: optionalText(input.note, '语境说明', LIMITS.note),
    context: readContext(input.context),
    source: readSource(input.source),
    sourceType: normalizeInline(input.sourceType ?? 'text').slice(0, 20) || 'text',
  };
}

/** Patch normalization; undefined means "keep", missing optional fields still validate. */
export function normalizeEntryPatch(patch) {
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new WordbookError('INVALID_INPUT', '修改内容格式无效。');
  }
  const out = {};
  if ('term' in patch) {
    out.term = normalizeTerm(requiredText(patch.term, '单词或短语', LIMITS.term));
    out.termKey = out.term.toLocaleLowerCase('en-US');
  }
  if ('translation' in patch) out.translation = requiredText(patch.translation, '释义', LIMITS.translation);
  if ('generalMeaning' in patch) out.generalMeaning = optionalText(patch.generalMeaning, '常用释义', LIMITS.generalMeaning);
  if ('partOfSpeech' in patch) {
    out.partOfSpeech = normalizeInline(optionalText(patch.partOfSpeech, '词性', LIMITS.partOfSpeech));
  }
  if ('note' in patch) out.note = optionalText(patch.note, '语境说明', LIMITS.note);
  return out;
}

function cloneEntry(entry) {
  return { ...entry };
}

/** Durable local vocabulary. `filePath` is injected so tests can use a temp directory. */
export class WordbookStore {
  constructor(filePath) {
    if (typeof filePath !== 'string' || filePath.trim() === '') throw new Error('WordbookStore needs a file path');
    this.filePath = path.resolve(filePath);
    this.items = null;
    this.queue = Promise.resolve();
  }

  /** Serialize every operation so concurrent UI requests cannot interleave writes. */
  run(operation) {
    const result = this.queue.then(operation, operation);
    this.queue = result.then(() => undefined, () => undefined);
    return result;
  }

  async loadFromDisk() {
    if (this.items !== null) return this.items;
    let raw;
    try {
      raw = await readFile(this.filePath, 'utf8');
    } catch (error) {
      if (error?.code === 'ENOENT') {
        this.items = [];
        return this.items;
      }
      throw new WordbookError('STORE_READ_FAILED', '无法读取词汇库文件，请检查数据目录权限。', 500);
    }
    let document;
    try {
      document = JSON.parse(raw);
    } catch {
      throw new WordbookError('STORE_CORRUPT', '词汇库文件不是有效的 JSON；为避免覆盖原数据，当前未写入。', 500);
    }
    if (document === null || typeof document !== 'object' || document.version !== STORE_VERSION || !Array.isArray(document.items)) {
      throw new WordbookError('STORE_CORRUPT', '词汇库文件版本不受支持；为避免覆盖原数据，当前未写入。', 500);
    }
    const seenIds = new Set();
    const seenTerms = new Set();
    const items = [];
    for (const rawItem of document.items) {
      if (rawItem === null || typeof rawItem !== 'object') continue;
      let normalized;
      try {
        normalized = normalizeNewEntry(rawItem);
      } catch {
        continue;
      }
      const id = typeof rawItem.id === 'string' && rawItem.id !== '' ? rawItem.id : randomUUID();
      const createdAt = validIso(rawItem.createdAt) ?? new Date().toISOString();
      const updatedAt = validIso(rawItem.updatedAt) ?? createdAt;
      if (seenIds.has(id) || seenTerms.has(normalized.termKey)) continue;
      seenIds.add(id);
      seenTerms.add(normalized.termKey);
      items.push({ id, ...normalized, createdAt, updatedAt });
    }
    this.items = items;
    return items;
  }

  async persist() {
    const dir = path.dirname(this.filePath);
    await mkdir(dir, { recursive: true });
    const document = { version: STORE_VERSION, updatedAt: new Date().toISOString(), items: this.items };
    const temp = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    try {
      await writeFile(temp, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
      await rename(temp, this.filePath);
    } catch (error) {
      await rm(temp, { force: true }).catch(() => {});
      throw new WordbookError('STORE_WRITE_FAILED', '写入词汇库失败，请检查数据目录权限或磁盘空间。', 500);
    }
  }

  /** Return every entry, newest first. */
  list() {
    return this.run(async () => {
      const items = await this.loadFromDisk();
      return items.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(cloneEntry);
    });
  }

  /** Find one entry by spelling, ignoring case and surrounding whitespace. */
  find(term) {
    return this.run(async () => {
      const items = await this.loadFromDisk();
      const key = normalizeTerm(term).toLocaleLowerCase('en-US');
      const item = items.find(entry => entry.termKey === key);
      return item ? cloneEntry(item) : null;
    });
  }

  /** Save a new entry. A repeated term (case-insensitive) returns the existing entry untouched. */
  add(input) {
    return this.run(async () => {
      const items = await this.loadFromDisk();
      const entry = normalizeNewEntry(input);
      const existing = items.find(item => item.termKey === entry.termKey);
      if (existing) return { item: cloneEntry(existing), created: false };
      const now = new Date().toISOString();
      const item = { id: randomUUID(), ...entry, createdAt: now, updatedAt: now };
      items.push(item);
      await this.persist();
      return { item: cloneEntry(item), created: true };
    });
  }

  /** Apply a human or automatic correction. */
  update(id, patch) {
    return this.run(async () => {
      const items = await this.loadFromDisk();
      const index = items.findIndex(item => item.id === id);
      if (index === -1) throw new WordbookError('NOT_FOUND', '这个词条已不在词汇库中。', 404);
      const changes = normalizeEntryPatch(patch);
      const current = items[index];
      if (changes.termKey !== undefined) {
        const duplicate = items.find((item, other) => other !== index && item.termKey === changes.termKey);
        if (duplicate) throw new WordbookError('DUPLICATE_TERM', `词汇库中已有「${duplicate.term}」，请换一个拼写，或直接修改已有词条。`, 409);
      }
      const changed = Object.keys(changes).filter(key => changes[key] !== current[key]);
      if (changed.length === 0) return cloneEntry(current);
      const next = { ...current, ...changes, updatedAt: new Date().toISOString() };
      items[index] = next;
      await this.persist();
      return cloneEntry(next);
    });
  }

  /** Remove one entry; a missing id is not an error for an idempotent delete. */
  remove(id) {
    return this.run(async () => {
      const items = await this.loadFromDisk();
      const index = items.findIndex(item => item.id === id);
      if (index === -1) return false;
      items.splice(index, 1);
      await this.persist();
      return true;
    });
  }
}

function validIso(value) {
  if (typeof value !== 'string') return undefined;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : undefined;
}
