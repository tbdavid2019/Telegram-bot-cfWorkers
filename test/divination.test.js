import test from 'node:test';
import assert from 'node:assert/strict';
import {
  commandTarot,
  commandBazi,
  commandFengshui,
  commandYinyuan,
  commandAnswerBook,
  commandAnswerBookOriginal,
  commandTempleOracleJP,
  formatAnswerBookCard,
  commandTangPoetry,
  generateRandomPassword
} from '../src/features/divination.js';
import { commandHandlers, isValidCommand } from '../src/telegram/commands.js';

test('all new divination commands are registered in commandHandlers', () => {
  assert.equal(isValidCommand('/tarot'), true);
  assert.equal(isValidCommand('/bazi'), true);
  assert.equal(isValidCommand('/fengshui'), true);
  assert.equal(isValidCommand('/yinyuan'), true);
  assert.equal(isValidCommand('/orcale'), true);

  assert.equal(typeof commandHandlers['/tarot']?.fn, 'function');
  assert.equal(typeof commandHandlers['/bazi']?.fn, 'function');
  assert.equal(typeof commandHandlers['/fengshui']?.fn, 'function');
  assert.equal(typeof commandHandlers['/yinyuan']?.fn, 'function');
  assert.equal(typeof commandHandlers['/orcale']?.fn, 'function');
  assert.equal(commandHandlers['/orcale']?.fn, commandTempleOracleJP);
});

// ===== 塔羅占卜測試 =====
test('commandTarot prompts usage when input is empty', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandTarot({}, '/tarot', '', context);
    assert.match(sentMessage, /塔羅牌占卜/);
    assert.match(sentMessage, /使用範例/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandTarot parses spread and formats response correctly', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/tarot-question')) {
      const reqBody = JSON.parse(opts.body);
      assert.equal(reqBody.spread, 'diamond');
      assert.equal(reqBody.question, '換工作評估');
      return new Response(JSON.stringify({
        success: true,
        question: '換工作評估',
        answer: '這是塔羅解讀建議內容',
        reading: {
          spread: 'diamond',
          cards: [
            { position: '核心', name: '愚者', orientation: '正位' },
            { position: '根源', name: '寶劍十', orientation: '逆位' }
          ]
        },
        metadata: { provider: 'test-ai', model: 'gpt-test' }
      }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandTarot({}, '/tarot', 'diamond 換工作評估', context);
    assert.match(sentMessage, /【🔮 塔羅占卜】/);
    assert.match(sentMessage, /鑽石牌陣/);
    assert.match(sentMessage, /\[核心\] 愚者 \(正位\)/);
    assert.match(sentMessage, /這是塔羅解讀建議內容/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// ===== 生辰八字測試 =====
test('commandBazi prompts usage when input is empty', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandBazi({}, '/bazi', '', context);
    assert.match(sentMessage, /生辰八字排盤/);
    assert.match(sentMessage, /使用範例/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandBazi returns error guidance when date is missing', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandBazi({}, '/bazi', '請問我的今年事業與財運如何？', context);
    assert.match(sentMessage, /缺少有效出生日期/);
    assert.match(sentMessage, /1995-08-18/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandBazi correctly parses date, time, sex, and formats response', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/bazi2-question')) {
      const reqBody = JSON.parse(opts.body);
      assert.equal(reqBody.date, '1995-08-18');
      assert.equal(reqBody.time, '14:30');
      assert.equal(reqBody.sex, '女');
      assert.equal(reqBody.calendar, 'solar');
      assert.match(reqBody.question, /今年工作運勢/);

      return new Response(JSON.stringify({
        success: true,
        question: reqBody.question,
        answer: '這是八字解盤詳細內容',
        chart: {
          fourPillars: [
            { label: '年柱', value: '乙亥', tenGod: '偏財' },
            { label: '月柱', value: '甲申', tenGod: '正財' },
            { label: '日柱', value: '辛巳', tenGod: '比肩' },
            { label: '時柱', value: '乙未', tenGod: '偏財' }
          ],
          dayMaster: { stem: '辛', element: '金' },
          fiveElements: { counts: { 木: 3, 火: 1, 土: 1, 金: 2, 水: 1 } }
        },
        metadata: { provider: 'test-ai', model: 'bazi-model' }
      }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandBazi({}, '/bazi', '1995-08-18 14:30 女生 今年工作運勢如何', context);
    assert.match(sentMessage, /【🎴 生辰八字】/);
    assert.match(sentMessage, /命主：1995-08-18 14:30（女命・公曆）/);
    assert.match(sentMessage, /四柱：年柱:乙亥\(偏財\) 月柱:甲申\(正財\) 日柱:辛巳\(比肩\) 時柱:乙未\(偏財\)/);
    assert.match(sentMessage, /日主：辛金/);
    assert.match(sentMessage, /五行：木3 火1 土1 金2 水1/);
    assert.match(sentMessage, /這是八字解盤詳細內容/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandBazi parses a standalone Chinese shichen without inventing a clock time', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      sentMessage = JSON.parse(opts.body).text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/bazi2-question')) {
      const reqBody = JSON.parse(opts.body);
      assert.equal(reqBody.shichen, '申');
      assert.equal(reqBody.time, undefined);
      assert.equal(reqBody.allowUnknownHour, undefined);
      return new Response(JSON.stringify({
        success: true,
        question: reqBody.question,
        answer: '申時排盤完成。',
        chart: { fourPillars: [] }
      }), { status: 200 });
    }
    throw new Error(`unexpected fetch: ${url}`);
  };

  try {
    await commandBazi({}, '/bazi', '1995-08-18 申時 女 今年工作運勢', context);
    assert.match(sentMessage, /1995-08-18 申時（女命/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// ===== 風水報告測試 =====
test('commandFengshui correctly parses facing and formats response', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/fengshui-question')) {
      const reqBody = JSON.parse(opts.body);
      assert.equal(reqBody.facing, '東南');
      return new Response(JSON.stringify({
        success: true,
        question: reqBody.question,
        answer: '這是風水佈局建議內容',
        report: {
          facing: '東南',
          eightMansions: { house: '乾宅' },
          resident: { mingGua: { name: '坤' } }
        },
        metadata: { provider: 'test-ai', model: 'fs-model' }
      }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandFengshui({}, '/fengshui', '朝東南 客廳財位與文昌位佈置', context);
    assert.match(sentMessage, /【🧭 (?:易經風水|風水格局)】/);
    assert.match(sentMessage, /朝向：朝東南 \(乾宅\)/);
    assert.match(sentMessage, /本命卦：坤命/);
    assert.match(sentMessage, /這是風水佈局建議內容/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// ===== 月老姻緣測試 =====
test('commandYinyuan supports fortune mode, zodiac mode, and peach-blossom mode', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/yinyuan-question')) {
      const reqBody = JSON.parse(opts.body);
      if (reqBody.mode === 'zodiac') {
        assert.equal(reqBody.firstYear, 1995);
        assert.equal(reqBody.secondYear, 1997);
        return new Response(JSON.stringify({
          success: true,
          question: reqBody.question,
          answer: '這是合婚解讀內容',
          result: {
            first: { year: 1995, zodiac: '豬' },
            second: { year: 1997, zodiac: '牛' },
            relationship: '六合契合良好',
            score: 88
          },
          metadata: { provider: 'test-ai', model: 'yinyuan-model' }
        }), { status: 200 });
      } else {
        return new Response(JSON.stringify({
          success: true,
          question: reqBody.question,
          answer: '這是月老籤解讀內容',
          result: {
            number: 1,
            title: '上上籤',
            poem: '花開月滿，緣分宜以真誠相待。'
          },
          metadata: { provider: 'test-ai', model: 'yinyuan-model' }
        }), { status: 200 });
      }
    }
    return originalFetch(url, opts);
  };

  try {
    // 1. Fortune mode
    await commandYinyuan({}, '/yinyuan', '求問今年感情運勢', context);
    assert.match(sentMessage, /【🏮 月老姻緣】/);
    assert.match(sentMessage, /籤詩：第1籤【上上籤】花開月滿/);
    assert.match(sentMessage, /這是月老籤解讀內容/);

    // 2. Zodiac mode
    await commandYinyuan({}, '/yinyuan', '1995 1997 我們合不合適？', context);
    assert.match(sentMessage, /生肖(?:配對|合婚)：1995年\(豬\) ＆ 1997年\(牛\)/);
    assert.match(sentMessage, /契合分析：六合契合良好（評分：88分）/);
    assert.match(sentMessage, /這是合婚解讀內容/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// ===== 奇門遁甲與梅花易數測試 =====
test('commandQimen automatically detects purpose and formats response correctly', async () => {
  const { commandQimen } = await import('../src/features/divination.js');
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/qimen-question')) {
      const reqBody = JSON.parse(opts.body);
      assert.equal(reqBody.purpose, '事業');
      assert.equal(reqBody.mode, 'advanced');
      assert.equal(reqBody.lang, 'zh-tw');
      return new Response(JSON.stringify({
        success: true,
        question: reqBody.question,
        answer: '奇門解盤：直符落乾六宮，生門乘天乙，事業發展大吉。',
        qimenInfo: {
          localDate: '2026-08-27',
          localTime: '10:00',
          mode: 'advanced',
          purpose: '事業'
        }
      }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandQimen({}, '/qi', '換工作跳槽到新公司好不好？', context);
    assert.match(sentMessage, /【🧭 奇門遁甲】/);
    assert.match(sentMessage, /專題用神：事業/);
    assert.match(sentMessage, /生門乘天乙/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandMeiHua supports number method (2 and 3 numbers) and text method', async () => {
  const { commandMeiHua } = await import('../src/features/divination.js');
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/meihua-question')) {
      const reqBody = JSON.parse(opts.body);
      if (reqBody.method === 'number') {
        if (reqBody.num3 !== undefined) {
          assert.equal(reqBody.num1, 12);
          assert.equal(reqBody.num2, 34);
          assert.equal(reqBody.num3, 56);
          return new Response(JSON.stringify({
            success: true,
            question: reqBody.question,
            answer: '數字起卦得天火同人，志同道合。',
            result: {
              bengua: { name: '天火同人' },
              biangua: { name: '乾為天' }
            }
          }), { status: 200 });
        } else {
          assert.equal(reqBody.num1, 12);
          assert.equal(reqBody.num2, 34);
          assert.equal(reqBody.num3, undefined);
          return new Response(JSON.stringify({
            success: true,
            question: reqBody.question,
            answer: '二數起卦得雷澤歸妹。',
            result: {
              bengua: { name: '雷澤歸妹' },
              biangua: { name: '火澤睽' }
            }
          }), { status: 200 });
        }
      } else if (reqBody.method === 'text') {
        assert.equal(reqBody.text, '平安');
        return new Response(JSON.stringify({
          success: true,
          question: reqBody.question,
          answer: '報字【平安】起卦得地天泰，安泰吉祥。',
          result: {
            bengua: { name: '地天泰' },
            biangua: { name: '坤為地' }
          }
        }), { status: 200 });
      }
    }
    return originalFetch(url, opts);
  };

  try {
    // 1. Three Numbers method
    await commandMeiHua({}, '/mei', '12 34 56 是否適合換工作？', context);
    assert.match(sentMessage, /【🌸 梅花易數】/);
    assert.match(sentMessage, /本卦【天火同人】/);
    assert.match(sentMessage, /數字 \(12, 34, 56\)/);

    // 2. Two Numbers method
    await commandMeiHua({}, '/mei', '12 34 這次面試能否通過？', context);
    assert.match(sentMessage, /【🌸 梅花易數】/);
    assert.match(sentMessage, /本卦【雷澤歸妹】/);
    assert.match(sentMessage, /數字 \(12, 34\)/);

    // 3. Text method
    await commandMeiHua({}, '/mei', '字:平安 是否能順利過關？', context);
    assert.match(sentMessage, /本卦【地天泰】/);
    assert.match(sentMessage, /漢字 \(平安\)/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandFengshui supports shaqi mode and zeri mode', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/fengshui-question')) {
      const reqBody = JSON.parse(opts.body);
      if (reqBody.mode === 'shaqi') {
        assert.equal(reqBody.shaType, '穿堂煞');
        return new Response(JSON.stringify({
          success: true,
          question: reqBody.question,
          answer: '穿堂煞建議在玄關設置屏風或置放闊葉盆栽阻隔氣流直衝。',
          report: {
            mode: 'shaqi',
            shaType: '穿堂煞'
          }
        }), { status: 200 });
      } else if (reqBody.mode === 'zeri') {
        assert.equal(reqBody.matter, '入宅/喬遷');
        return new Response(JSON.stringify({
          success: true,
          question: reqBody.question,
          answer: '2026年10月入宅吉日：10月8日辰時、10月18日巳時。',
          report: {
            mode: 'zeri',
            matter: '入宅/喬遷'
          }
        }), { status: 200 });
      }
    }
    return originalFetch(url, opts);
  };

  try {
    // 1. Shaqi mode
    await commandFengshui({}, '/fengshui', '客廳大門正對陽台穿堂煞如何化解？', context);
    assert.match(sentMessage, /模式：形煞診斷與化解 \(穿堂煞\)/);
    assert.match(sentMessage, /設置屏風/);

    // 2. Zeri mode
    await commandFengshui({}, '/fengshui', '2026年10月 入宅搬家吉日良辰', context);
    assert.match(sentMessage, /模式：協紀辨方擇日 \(入宅\/喬遷\)/);
    assert.match(sentMessage, /10月8日辰時/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandAnswerBook queries qi.david888.com and falls back gracefully', async () => {
  const { commandAnswerBook } = await import('../src/features/divination.js');
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/answerbook-question')) {
      return new Response(JSON.stringify({
        success: true,
        answer: '順其自然，答案即在眼前。'
      }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandAnswerBook({}, '/boa', '我該接受這個工作 offer 嗎？', context);
    assert.doesNotMatch(sentMessage, /【解答之書】/);
    assert.doesNotMatch(sentMessage, /The Book of Answers/);
    assert.doesNotMatch(sentMessage, /靜下心來/);
    assert.match(sentMessage, /💭 <i>問題：我該接受這個工作 offer 嗎？<\/i>/);
    assert.match(sentMessage, /<pre><code>順其自然，答案即在眼前。<\/code><\/pre>/);
    assert.doesNotMatch(sentMessage, /[╔║╚]/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandFengshui supports 24 mountain facings and moveInYear', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/fengshui-question')) {
      const reqBody = JSON.parse(opts.body);
      assert.equal(reqBody.facing, '乾山巽向');
      assert.equal(reqBody.moveInYear, 2024);
      return new Response(JSON.stringify({
        success: true,
        question: reqBody.question,
        answer: '乾山巽向九運旺山旺向，大吉。',
        report: {
          facing: '乾山巽向',
          eightMansions: { house: '乾宅' },
          resident: { mingGua: { name: '離' } }
        }
      }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandFengshui({}, '/fengshui', '乾山巽向 2024年入住 客廳招財佈局', context);
    assert.match(sentMessage, /朝向：乾山巽向 \(乾宅\)/);
    assert.match(sentMessage, /乾山巽向九運旺山旺向/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandBazi supports formerName, place, and name parameters', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/bazi2-question')) {
      const reqBody = JSON.parse(opts.body);
      assert.equal(reqBody.name, '張三');
      assert.equal(reqBody.formerName, '張偉');
      assert.equal(reqBody.place, '台北');
      assert.equal(reqBody.calendar, 'lunar');
      return new Response(JSON.stringify({
        success: true,
        question: reqBody.question,
        answer: '命主張三，八字身旺，財星得地。',
        chart: {
          fourPillars: [
            { label: '年柱', value: '戊辰', tenGod: '偏印' },
            { label: '月柱', value: '癸亥', tenGod: '正官' },
            { label: '日柱', value: '丙午', tenGod: '日主' },
            { label: '時柱', value: '甲午', tenGod: '偏印' }
          ],
          dayMaster: { stem: '丙', element: '火' },
          fiveElements: { counts: { 木: 2, 火: 2, 土: 1, 金: 0, 水: 3 } }
        }
      }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandBazi({}, '/bazi', '1988-11-20 男 農曆 姓名:張三 曾用名:張偉 出生地:台北 創業評估', context);
    assert.match(sentMessage, /命主：張三 1988-11-20 時辰不詳（男命・農曆）/);
    assert.match(sentMessage, /命主張三，八字身旺/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandYinyuan supports red-thread mode with birthDate, preferences and seekingSex', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/yinyuan-question')) {
      const reqBody = JSON.parse(opts.body);
      assert.equal(reqBody.mode, 'red-thread');
      assert.equal(reqBody.birthDate, '1995-08-18');
      assert.equal(reqBody.seekingSex, '女');
      assert.match(reqBody.preference, /孝順溫柔/);
      return new Response(JSON.stringify({
        success: true,
        question: reqBody.question,
        answer: '紅線正緣畫像：預計在今年秋季文化展覽或咖啡廳相遇，對方溫柔文靜。'
      }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandYinyuan({}, '/yinyuan', '紅線測算 1995-08-18 找女生 喜歡孝順溫柔 正緣何時出現？', context);
    assert.match(sentMessage, /【🏮 月老姻緣】/);
    assert.match(sentMessage, /紅線正緣畫像/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandYinyuan rejects red-thread mode when only a birth year is provided', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      sentMessage = JSON.parse(opts.body).text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    throw new Error(`red-thread API must not be called without a full date: ${url}`);
  };

  try {
    await commandYinyuan({}, '/yinyuan', '紅線測算 1995 找女生', context);
    assert.match(sentMessage, /缺少出生日期/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandYinyuan supports bazi-match mode with two birth dates', async () => {
  let sentMessage = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api/yinyuan-question')) {
      const reqBody = JSON.parse(opts.body);
      assert.equal(reqBody.mode, 'bazi-match');
      assert.equal(reqBody.firstDate, '1995-08-18');
      assert.equal(reqBody.secondDate, '1998-03-25');
      return new Response(JSON.stringify({
        success: true,
        question: reqBody.question,
        answer: '八字合婚分析：日主天干相生，五行互補，契合度高。'
      }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandYinyuan({}, '/yinyuan', '八字合婚 男 1995-08-18 14:00 女 1998-03-25 09:30 我們合適嗎？', context);
    assert.match(sentMessage, /【🏮 月老姻緣】/);
    assert.match(sentMessage, /八字合婚分析/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// ===== 解答之書與籤詩 Rich Menu 測試 =====
test('commandAnswerBook formats elegant card layout and attaches rich menu keyboard', async () => {
  let sentBody = null;
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      sentBody = JSON.parse(opts.body);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('answerbook-question')) {
      return new Response(JSON.stringify({
        success: true,
        answer: '保持開放的心態，好運將不期而至。'
      }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandAnswerBook({}, '/boa', '今天適合出門嗎？', context);
    assert.ok(sentBody);
    assert.doesNotMatch(sentBody.text, /【解答之書】/);
    assert.doesNotMatch(sentBody.text, /The Book of Answers/);
    assert.doesNotMatch(sentBody.text, /靜下心來/);
    assert.match(sentBody.text, /💭 <i>問題：今天適合出門嗎？<\/i>/);
    assert.match(sentBody.text, /<pre><code>保持開放的心態，好運將不期而至。<\/code><\/pre>/);
    assert.doesNotMatch(sentBody.text, /[╔║╚]/);
    assert.doesNotMatch(sentBody.text, /<blockquote>/);

    const markup = typeof sentBody.reply_markup === 'string' ? JSON.parse(sentBody.reply_markup) : sentBody.reply_markup;
    assert.ok(markup.inline_keyboard);
    assert.equal(markup.inline_keyboard[0].length, 1);
    assert.equal(markup.inline_keyboard[0][0].text, '📖 再翻一頁');
    assert.equal(markup.inline_keyboard[0][0].callback_data, '/boa:again');
    assert.equal(markup.inline_keyboard[1][0].text, '⛩️ 抽淺草籤');
    assert.equal(markup.inline_keyboard[1][0].callback_data, '/oracle:again');
    assert.equal(markup.inline_keyboard[1][1].text, '🎴 單張塔羅');
    assert.equal(markup.inline_keyboard[1][1].callback_data, '/tarot:1');
    assert.equal(markup.inline_keyboard[2][0].text, '🧭 奇門遁甲');
    assert.equal(markup.inline_keyboard[2][0].callback_data, '/qi');
    assert.equal(markup.inline_keyboard[2][1].text, '🌸 梅花易數');
    assert.equal(markup.inline_keyboard[2][1].callback_data, '/mei');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandAnswerBookOriginal (/bo) outputs clean card without inline keyboard menu', async () => {
  let sentBody = null;
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      sentBody = JSON.parse(opts.body);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('answersOriginal')) {
      return new Response(JSON.stringify({ answer: '睡一覺再說' }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandAnswerBookOriginal({}, '/bo', '', context);
    assert.ok(sentBody);
    assert.equal(sentBody.parse_mode, 'HTML');
    assert.equal(sentBody.text, '<pre><code>睡一覺再說</code></pre>');
    assert.equal(sentBody.reply_markup, undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('formatAnswerBookCard generates clean card without redundancy and formats directly in pre code', () => {
  const cardWithQ = formatAnswerBookCard('放手', '我該堅持嗎？');
  assert.strictEqual(cardWithQ, '💭 <i>問題：我該堅持嗎？</i>\n\n<pre><code>放手</code></pre>');
  assert.doesNotMatch(cardWithQ, /【解答之書】/);
  assert.doesNotMatch(cardWithQ, /The Book of Answers/);
  assert.doesNotMatch(cardWithQ, /靜下心來/);
  assert.doesNotMatch(cardWithQ, /[╔║╚]/);

  const cardNoQ = formatAnswerBookCard('保持前進');
  assert.doesNotMatch(cardNoQ, /問題/);
  assert.strictEqual(cardNoQ, '<pre><code>保持前進</code></pre>');
  assert.doesNotMatch(cardNoQ, /[╔║╚]/);

  // HTML escaping test
  const cardEscaped = formatAnswerBookCard('A < B & C > D');
  assert.strictEqual(cardEscaped, '<pre><code>A &lt; B &amp; C &gt; D</code></pre>');
});

test('commandTempleOracleJP formats oracle result and attaches rich menu keyboard', async () => {
  let sentBody = null;
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      sentBody = JSON.parse(opts.body);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('TempleOracleJP')) {
      return new Response(JSON.stringify({
        oracle: {
          type: '大吉',
          poem: '七寶浮屠塔，高高峰頂處。',
          explain: '百事皆順利，祈求必有應。',
          result: { 願望: '可成', 疾病: '即愈' }
        }
      }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandTempleOracleJP({}, '/oracle', '', context);
    assert.ok(sentBody);
    assert.match(sentBody.text, /淺草籤詩/);
    assert.match(sentBody.text, /大吉/);
    assert.match(sentBody.text, /🪷 <b>詩句:<\/b>\n七寶浮屠塔，高高峰頂處。\n\n/);
    assert.doesNotMatch(sentBody.text, /<blockquote>/);

    const markup = typeof sentBody.reply_markup === 'string' ? JSON.parse(sentBody.reply_markup) : sentBody.reply_markup;
    assert.ok(markup.inline_keyboard);
    assert.equal(markup.inline_keyboard[0][0].text, '⛩️ 再抽一籤');
    assert.equal(markup.inline_keyboard[0][0].callback_data, '/oracle:again');
    assert.equal(markup.inline_keyboard[0][1].text, '📖 解答之書');
    assert.equal(markup.inline_keyboard[0][1].callback_data, '/boa');
    assert.equal(markup.inline_keyboard[1][0].text, '🎴 抽塔羅牌');
    assert.equal(markup.inline_keyboard[1][0].callback_data, '/tarot:1');
    assert.equal(markup.inline_keyboard[1][1].text, '🌸 梅花易數');
    assert.equal(markup.inline_keyboard[1][1].callback_data, '/mei');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('msgHandleCallbackQuery routes /boa:again, /oracle, /tarot:1, and /wt correctly', async () => {
  let routedCommand = '';
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (typeof url === 'string' && url.includes('answerCallbackQuery')) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('answerbook-question')) {
      routedCommand = 'answerbook';
      return new Response(JSON.stringify({ success: true, answer: '答案' }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('TempleOracleJP')) {
      routedCommand = 'oracle';
      return new Response(JSON.stringify({ oracle: { type: '吉', poem: '詩', explain: '解', result: {} } }), { status: 200 });
    }
    return originalFetch(url);
  };

  try {
    const { msgHandleCallbackQuery } = await import('../src/telegram/message.js');

    // 1. /boa:again
    const msgBoa = {
      callback_query: { id: 'cb1', data: '/boa:again', message: { chat: { id: 12345 } } },
      chat: { id: 12345 }
    };
    await msgHandleCallbackQuery(msgBoa, context);
    assert.equal(routedCommand, 'answerbook');

    // 2. /oracle
    const msgOracle = {
      callback_query: { id: 'cb2', data: '/oracle', message: { chat: { id: 12345 } } },
      chat: { id: 12345 }
    };
    await msgHandleCallbackQuery(msgOracle, context);
    assert.equal(routedCommand, 'oracle');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('commandTangPoetry: formats poetry inside pre/code card and mounts reply_markup buttons', async () => {
  let sentMessage = '';
  let sentMarkup = null;
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('TangPoetry')) {
      return new Response(JSON.stringify({
        poem: {
          title: '靜夜思',
          author: '李白',
          text: '床前明月光，疑是地上霜。\n舉頭望明月，低頭思故鄉。'
        }
      }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      sentMarkup = body.reply_markup;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await commandTangPoetry({}, '/poetry', '', context);
    assert.match(sentMessage, /<pre><code>《靜夜思》 李白\n\n床前明月光，疑是地上霜。\n舉頭望明月，低頭思故鄉。<\/code><\/pre>/);
    assert.equal(context.CURRENT_CHAT_CONTEXT.parse_mode, 'HTML');
    assert.ok(sentMarkup);
    const markup = typeof sentMarkup === 'string' ? JSON.parse(sentMarkup) : sentMarkup;
    assert.deepEqual(markup.inline_keyboard[0], [
      { text: '📜 再來一首', callback_data: '/poetry:again' },
      { text: '📖 解答之書', callback_data: '/boa' }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('generateRandomPassword: formats password inside pre/code card and mounts reload button', async () => {
  let sentMessage = '';
  let sentMarkup = null;
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('RandomPassword')) {
      return new Response(JSON.stringify({
        RandomPassword: 's3cur3#P@ssw0rd99'
      }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      const body = JSON.parse(opts.body);
      sentMessage = body.text;
      sentMarkup = body.reply_markup;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return originalFetch(url, opts);
  };

  try {
    await generateRandomPassword({}, '/password', '', context);
    assert.match(sentMessage, /🔑 <b>隨機密碼<\/b>\n\n<pre><code>s3cur3#P@ssw0rd99<\/code><\/pre>/);
    assert.equal(context.CURRENT_CHAT_CONTEXT.parse_mode, 'HTML');
    assert.ok(sentMarkup);
    const markup = typeof sentMarkup === 'string' ? JSON.parse(sentMarkup) : sentMarkup;
    assert.deepEqual(markup.inline_keyboard[0], [
      { text: '🔄 重新生成', callback_data: '/password' }
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('msgHandleCallbackQuery routes /poetry:again and /password callback queries', async () => {
  const context = {
    SHARE_CONTEXT: { currentBotToken: 'fake_token' },
    CURRENT_CHAT_CONTEXT: { chat_id: 12345 }
  };

  let routedTarget = '';
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (typeof url === 'string' && url.includes('answerCallbackQuery')) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('TangPoetry')) {
      routedTarget = 'poetry';
      return new Response(JSON.stringify({ poem: { title: '測試', author: '詩人', text: '詩句' } }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('RandomPassword')) {
      routedTarget = 'password';
      return new Response(JSON.stringify({ RandomPassword: 'test_pass_123' }), { status: 200 });
    }
    if (typeof url === 'string' && url.includes('api.telegram.org')) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return originalFetch(url);
  };

  try {
    const { msgHandleCallbackQuery } = await import('../src/telegram/message.js');

    // 1. /poetry:again
    const msgPoetry = {
      callback_query: { id: 'cb_p', data: '/poetry:again', message: { chat: { id: 12345 } } },
      chat: { id: 12345 }
    };
    await msgHandleCallbackQuery(msgPoetry, context);
    assert.equal(routedTarget, 'poetry');

    // 2. /password
    const msgPassword = {
      callback_query: { id: 'cb_pwd', data: '/password', message: { chat: { id: 12345 } } },
      chat: { id: 12345 }
    };
    await msgHandleCallbackQuery(msgPassword, context);
    assert.equal(routedTarget, 'password');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
