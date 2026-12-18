/**
 * The Host half's single authenticated HTTP endpoint. The browser calls this
 * same-origin route with its existing DSH session; no model key or account
 * token is ever exposed to the Client.
 */
import {
  LIMITS,
  WordbookError,
  buildTranslationRequest,
  cleanText,
  llmFailure,
  parseTranslation,
  readContext,
  readSource,
  readTerm,
  speechFailure,
  wavFromPcm,
} from './core.js';

export const ROUTE = '/api/dsh-wordbook';

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

async function readJsonObject(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    throw new WordbookError('INVALID_REQUEST', '请求内容不是有效的 JSON。', 400);
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new WordbookError('INVALID_REQUEST', '请求内容格式无效。', 400);
  }
  return body;
}

function modelSelection(host) {
  try {
    const selection = host.agentDefaultModel.currentSelection();
    if (selection === null || typeof selection !== 'object') return undefined;
    const provider = String(selection.provider ?? '');
    const model = String(selection.model ?? '');
    if (provider === '' || model === '') return undefined;
    return {
      provider,
      model,
      ...(selection.reasoningEffort === undefined ? {} : { reasoningEffort: String(selection.reasoningEffort) }),
    };
  } catch {
    return undefined;
  }
}

function ttsStatus(host) {
  let snapshot;
  try {
    snapshot = host.textToSpeech.snapshot();
  } catch {
    return { ready: false, state: 'unavailable', message: '内置语音服务当前不可用。' };
  }
  const provider = snapshot.providers.find(candidate => candidate.id === snapshot.selected);
  if (provider === undefined) {
    return { ready: false, state: 'unavailable', message: '内置语音服务尚未注册。' };
  }
  const phase = provider.availability?.phase ?? 'ready';
  let message = '';
  if (phase === 'unavailable' && provider.availability?.reason === 'sign-in-required') {
    message = '需要先登录 DeepSeek 或配置 API Key。';
  } else if (phase === 'failed') {
    message = '语音配置不可用，请检查 DSH 的语音设置。';
  } else if (phase !== 'ready') {
    message = '内置语音服务当前不可用。';
  }
  return {
    ready: phase === 'ready',
    state: phase,
    provider: String(provider.id),
    providerName: provider.name,
    voice: provider.voice,
    voices: Array.isArray(provider.voices) ? [...provider.voices] : [],
    sampleRate: provider.audio?.sampleRate,
    message,
  };
}

function statusPayload(host, count) {
  const selection = modelSelection(host);
  return {
    tts: ttsStatus(host),
    model: selection ? { provider: selection.provider, model: selection.model } : null,
    count,
  };
}

/**
 * Ask the configured DSH model for a contextual meaning. The call goes through
 * ctx.llm, so the profile's provider, credential, and adapter are reused.
 */
async function translateSelection(host, term, context, signal) {
  const selection = modelSelection(host);
  if (selection === undefined) {
    throw new WordbookError('LLM_UNAVAILABLE', '未找到已配置的默认模型，请先在 DSH 中选择模型。', 503);
  }
  const prompt = buildTranslationRequest(term, context);
  let deltas = '';
  let blocks = '';
  let failure;
  try {
    for await (const chunk of host.llm.stream({
      provider: selection.provider,
      model: selection.model,
      ...(selection.reasoningEffort === undefined ? {} : { reasoningEffort: selection.reasoningEffort }),
      ...prompt,
      signal,
    })) {
      if (chunk?.type === 'text-delta') {
        deltas += chunk.text;
      } else if (chunk?.type === 'block-end' && chunk.block?.type === 'text') {
        blocks += chunk.block.text;
      } else if (chunk?.type === 'finish') {
        if (chunk.reason?.kind === 'error' || chunk.reason?.kind === 'aborted') {
          failure = chunk.reason.failure ?? { code: chunk.reason.kind, message: '' };
        }
      }
    }
  } catch (error) {
    if (signal?.aborted) throw new WordbookError('CANCELLED', '翻译已取消。', 499);
    throw llmFailure(error);
  }
  if (signal?.aborted) throw new WordbookError('CANCELLED', '翻译已取消。', 499);
  if (failure !== undefined) throw llmFailure(failure);
  const raw = deltas.trim() !== '' ? deltas : blocks;
  if (raw.trim() === '') throw new WordbookError('TRANSLATION_FAILED', '模型没有返回释义，请重试。', 502);
  return {
    ...parseTranslation(raw),
    model: { provider: selection.provider, model: selection.model },
  };
}

/** Synthesize a selection with the configured built-in provider and configured voice. */
async function speakSelection(host, input, signal) {
  const speech = cleanText(input).replace(/\s+/g, ' ').trim();
  if (speech === '') throw new WordbookError('INVALID_INPUT', '没有可朗读的文字。');
  if (speech.length > LIMITS.speech) {
    throw new WordbookError('TEXT_TOO_LONG', `选中的文字过长（${speech.length} 字符），一次最多朗读 ${LIMITS.speech} 字符。`);
  }
  let snapshot;
  try {
    snapshot = host.textToSpeech.snapshot();
  } catch {
    throw speechFailure({ code: 'service-unavailable' });
  }
  const provider = snapshot.providers.find(candidate => candidate.id === snapshot.selected);
  if (provider === undefined) throw speechFailure({ code: 'service-unavailable' });
  if (provider.availability?.phase === 'unavailable') {
    throw speechFailure({ code: provider.availability.reason ?? 'sign-in-required' });
  }
  if (provider.availability?.phase === 'failed') throw speechFailure({ code: 'service-unavailable' });
  if (speech.length > provider.maxCharacters) {
    throw new WordbookError('TEXT_TOO_LONG', `选中的文字过长，内置语音一次最多朗读 ${provider.maxCharacters} 字符。`);
  }
  let spec;
  try {
    spec = host.textToSpeech.resolve({ text: speech });
  } catch (error) {
    throw speechFailure(error);
  }
  if (spec.provider.info.audio.encoding !== 'pcm-s16le') {
    throw new WordbookError('UNSUPPORTED_AUDIO', '内置语音返回了不受支持的音频格式。', 500);
  }
  const chunks = [];
  try {
    for await (const chunk of host.textToSpeech.synthesize(spec, signal)) {
      if (chunk.byteLength > 0) chunks.push(chunk);
    }
  } catch (error) {
    if (signal?.aborted) throw new WordbookError('CANCELLED', '朗读已取消。', 499);
    throw speechFailure(error);
  }
  return wavFromPcm(chunks, spec.provider.info.audio.sampleRate);
}

/**
 * Build the route handler. `host` is the injected Host context; the optional
 * logger only receives unexpected diagnostics, never request bodies.
 */
export function createWordbookFetch({ host, store, logger = console }) {
  async function listWithStatus() {
    const items = await store.list();
    return { items, status: statusPayload(host, items.length) };
  }

  return async function fetchWordbook(request) {
    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: '仅支持 POST 请求。' } }, 405);
    }
    try {
      const body = await readJsonObject(request);
      const action = body.action;
      if (action === 'list') {
        const { items, status } = await listWithStatus();
        return jsonResponse({ ok: true, items, status });
      }
      if (action === 'status') {
        const items = await store.list();
        return jsonResponse({ ok: true, status: statusPayload(host, items.length) });
      }
      if (action === 'translate') {
        const term = readTerm(body.term);
        const context = readContext(body.context);
        const result = await translateSelection(host, term, context, request.signal);
        return jsonResponse({ ok: true, ...result });
      }
      if (action === 'speak') {
        const wav = await speakSelection(host, body.text, request.signal);
        return new Response(wav, {
          status: 200,
          headers: {
            'content-type': 'audio/wav',
            'content-length': String(wav.byteLength),
            'cache-control': 'no-store',
          },
        });
      }
      if (action === 'lookup') {
        const item = await store.find(readTerm(body.term));
        return jsonResponse({ ok: true, item });
      }
      if (action === 'add') {
        const result = await store.add({
          term: readTerm(body.term),
          translation: body.translation,
          generalMeaning: body.generalMeaning,
          partOfSpeech: body.partOfSpeech,
          note: body.note,
          context: readContext(body.context),
          source: readSource(body.source),
          sourceType: body.sourceType,
        });
        return jsonResponse({ ok: true, ...result, status: statusPayload(host, (await store.list()).length) });
      }
      if (action === 'update') {
        if (typeof body.id !== 'string' || body.id === '') throw new WordbookError('INVALID_INPUT', '缺少要修改的词条 id。');
        const item = await store.update(body.id, body.patch);
        return jsonResponse({ ok: true, item });
      }
      if (action === 'delete') {
        if (typeof body.id !== 'string' || body.id === '') throw new WordbookError('INVALID_INPUT', '缺少要删除的词条 id。');
        const removed = await store.remove(body.id);
        return jsonResponse({ ok: true, removed, status: statusPayload(host, (await store.list()).length) });
      }
      throw new WordbookError('UNKNOWN_ACTION', '未知操作。', 400);
    } catch (error) {
      if (error instanceof WordbookError) {
        return jsonResponse({ ok: false, error: { code: error.code, message: error.message } }, error.status);
      }
      try {
        logger.error?.('[dsh-wordbook] unexpected request failure', error);
      } catch {
        // Logging must never replace the response.
      }
      return jsonResponse({ ok: false, error: { code: 'INTERNAL_ERROR', message: '词汇库服务内部错误，请稍后重试。' } }, 500);
    }
  };
}
