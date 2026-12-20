import test from 'node:test';
import assert from 'node:assert/strict';

import worker from '../src/index.js';
import { tableToLegacyHtml, buildRichButtons } from '../src/telegram/rich.js';
import { markdownToTelegramHtml } from '../src/utils/md2tgmd.js';
import { generateInlineKeyboard, handleFollowUpCallback } from '../src/agent/command-invoker.js';
import { handleA2ARequest } from '../src/features/a2a.js';
import { commandWeatherAlert } from '../src/features/weather.js';
import { commandDnsLookup } from '../src/features/network.js';
import { commandSortList } from '../src/telegram/commands.js';
import { timingSafeEqual } from '../src/utils/utils.js';

test('Regression: tableToLegacyHtml bullet-list fallback does not throw ReferenceError', () => {
  const html = tableToLegacyHtml({
    caption: '測試標題',
    headers: ['欄A', '欄B'],
    rows: [['値1', '値2']]
  });
  assert.ok(html.length > 0);
  // Trigger fallback explicitly with empty/malformed tableInput edge
  const emptyHtml = tableToLegacyHtml({ caption: '空表', headers: [], rows: [] });
  assert.match(emptyHtml, /<b>空表<\/b>/);
});

test('Regression: buildRichButtons enforces style allowlist, disabled stripping, and 8-button row cap', () => {
  const buttons = Array.from({ length: 10 }, (_, i) => ({
    text: `Btn${i}`,
    callback_data: `cb_${i}`,
    style: i === 0 ? 'primary' : 'bogus-style',
    disabled: i === 1
  }));
  const block = buildRichButtons(buttons);
  assert.equal(block.buttons[0].length, 8);
  assert.equal(block.buttons[0][0].style, 'primary');
  assert.equal(block.buttons[0][1].style, undefined);
  assert.deepEqual(block.buttons[0][1].disabled, {});
  assert.equal(block.buttons[0][1].callback_data, undefined);
});

test('Regression: markdownToTelegramHtml does not nest <code> inside <pre><code> table cells', () => {
  const md = '| 指令 | 說明 |\n| --- | --- |\n| `/wt` | 查天氣 |';
  const html = markdownToTelegramHtml(md);
  assert.doesNotMatch(html, /<pre><code>[\s\S]*<code>/);
  assert.match(html, /\/wt/);
});

test('Regression: generateInlineKeyboard skips cmd: buttons exceeding 64 UTF-8 bytes', () => {
  const markup = generateInlineKeyboard([
    { command: '/wt', args: '台北' },
    { command: '/web', args: '這是一段超級超級超級超級超級超級長的中文查詢內容測試超過位元組上限' }
  ], ['續問問題']);
  assert.equal(markup.inline_keyboard.length, 2);
  assert.equal(markup.inline_keyboard[0][0].callback_data, 'cmd:/wt 台北');
  assert.equal(markup.inline_keyboard[1][0].callback_data, 'ask:0');
});

test('Regression: handleFollowUpCallback answers callback query on missing questionText', async () => {
  let answered = false;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes('answerCallbackQuery')) {
      answered = true;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };
  try {
    await handleFollowUpCallback(
      { id: 'cb_missing', data: 'ask:99', message: { reply_markup: { inline_keyboard: [] } } },
      { SHARE_CONTEXT: { currentBotToken: 'tok' }, CURRENT_CHAT_CONTEXT: { chat_id: 1 } }
    );
    assert.equal(answered, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Regression: /a2a and /a2ahub/poll fail closed when secrets are unset', async () => {
  const reqA2A = new Request('https://bot.example/a2a', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: '1', method: 'message/send', params: {} })
  });
  const resA2A = await handleA2ARequest(reqA2A, {});
  assert.equal(resA2A.status, 503);

  const pollGet = await worker.fetch(new Request('https://bot.example/a2ahub/poll', { method: 'GET' }), {
    TELEGRAM_AVAILABLE_TOKENS: '123:test',
    DATABASE: { async get() { return null; }, async put() {} }
  }, {});
  assert.equal(pollGet.status, 404);

  const pollPost = await worker.fetch(new Request('https://bot.example/a2ahub/poll', { method: 'POST' }), {
    TELEGRAM_AVAILABLE_TOKENS: '123:test',
    DATABASE: { async get() { return null; }, async put() {} }
  }, {});
  assert.equal(pollPost.status, 503);
});

test('Regression: commandWeatherAlert fails cleanly when CWA_API_KEY is unset', async () => {
  let sentText = '';
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes('api.telegram.org')) {
      sentText = JSON.parse(opts.body).text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    throw new Error('Should not call CWA API without key');
  };
  try {
    await commandWeatherAlert({}, '/weatheralert', '', {
      SHARE_CONTEXT: { currentBotToken: 'tok' },
      CURRENT_CHAT_CONTEXT: { chat_id: 1 },
      env: {}
    });
    assert.match(sentText, /尚未設定中央氣象署 API 金鑰/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Regression: commandDnsLookup handles NOERROR response without Answer array', async () => {
  let sentText = '';
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes('dns-query')) {
      return new Response(JSON.stringify({ Status: 0, Question: [{ name: 'empty.example' }] }), { status: 200 });
    }
    if (String(url).includes('api.telegram.org')) {
      sentText = JSON.parse(opts.body).text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return originalFetch(url, opts);
  };
  try {
    await commandDnsLookup({}, '/dns', 'empty.example', {
      SHARE_CONTEXT: { currentBotToken: 'tok' },
      CURRENT_CHAT_CONTEXT: { chat_id: 1 }
    });
    assert.match(sentText, /查無記錄/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Regression: commandSortList has no duplicates and GET / escapes HTML + GET /init renders secret field', async () => {
  assert.equal(commandSortList.length, new Set(commandSortList).size);

  const indexRes = await worker.fetch(new Request('https://bot.example/'), {
    TELEGRAM_AVAILABLE_TOKENS: '123:test',
    DATABASE: { async get() { return null; }, async put() {} }
  }, {});
  const indexHtml = await indexRes.text();
  assert.match(indexHtml, /^<!DOCTYPE html>/);
  assert.match(indexHtml, /<html lang="zh-TW">/);
  assert.match(indexRes.headers.get('Content-Type') || '', /charset=utf-8/i);
  assert.equal(indexRes.headers.get('X-Frame-Options'), 'DENY');

  const initRes = await worker.fetch(new Request('https://bot.example/init'), {
    TELEGRAM_AVAILABLE_TOKENS: '123:test',
    INIT_SECRET: 'top-secret',
    DATABASE: { async get() { return null; }, async put() {} }
  }, {});
  const initHtml = await initRes.text();
  assert.match(initHtml, /type="password"\s+name="secret"/);

  assert.equal(timingSafeEqual('abc', 'abc'), true);
  assert.equal(timingSafeEqual('abc', 'abd'), false);
  assert.equal(timingSafeEqual('abc', 'ab'), false);
});
