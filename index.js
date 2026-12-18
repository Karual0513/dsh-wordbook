/**
 * Host half of dsh-wordbook.
 *
 * It registers one same-origin route on DSH's authenticated connection. Speech
 * uses ctx.textToSpeech (the built-in read-aloud voice configured in DSH);
 * translation uses ctx.llm with the profile's current default model.
 */
import os from 'node:os';
import path from 'node:path';
import { createWordbookFetch, ROUTE } from './lib/handler.js';
import { WordbookStore } from './lib/store.js';

export const name = 'dsh-wordbook';

/** Default file: $DSH_HOME/wordbook/vocabulary.json (or ~/.dsh/...). */
export function resolveStorePath(env = process.env) {
  if (typeof env.DSH_WORDBOOK_HOME === 'string' && env.DSH_WORDBOOK_HOME.trim() !== '') {
    return path.join(path.resolve(env.DSH_WORDBOOK_HOME), 'vocabulary.json');
  }
  const home = typeof env.DSH_HOME === 'string' && env.DSH_HOME.trim() !== ''
    ? env.DSH_HOME
    : path.join(os.homedir(), '.dsh');
  return path.join(home, 'wordbook', 'vocabulary.json');
}

export function apply(ctx) {
  // Optional composition: the row activates once DSH's transport, speech
  // registry, LLM runtime, and live default-model selection are all present.
  ctx.inject(['connection', 'textToSpeech', 'llm', 'agentDefaultModel'], (host) => {
    const store = new WordbookStore(resolveStorePath());
    const fetch = createWordbookFetch({ host, store });
    host.connection.fetch.register({
      path: ROUTE,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch,
    });
  });
}

