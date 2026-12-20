/**
 * Telegram Bot for Cloudflare Workers
 * 主入口檔案 - 模組化版本
 */

// ===== 配置模組 =====
import { ENV, initEnv, API_GUARD, WORKER_ENV, setExecutionContext } from './config/env.js';

// ===== Telegram 模組 =====
import {
  sendMessageToTelegram,
  sendPhotoToTelegram,
  sendChatActionToTelegram,
  bindTelegramWebHook,
  getBot
} from './telegram/telegram.js';

import {
  msgInitChatContext,
  msgSaveLastMessage,
  msgCheckEnvIsReady,
  msgFilterWhiteList,
  msgHandleGroupMessage,
  msgHandleCommand,
  msgSmartWeatherDetection,
  handleMessage
} from './telegram/message.js';

import { msgChatWithLLM } from './agent/llm.js';
import { executeCommand, bindCommandForTelegram, commandsDocument } from './telegram/commands.js';
import { createTelegramContext, Context } from './telegram/context.js';
import { handleA2ARequest, handleAgentDiscovery } from './features/a2a.js';

// ===== 工具模組 =====
import { Router } from './utils/router.js';
import {
  renderHTML,
  makeResponse200,
  buildKeyNotFoundHTML,
  escapeHTML,
  footer,
  initLink,
  timingSafeEqual
} from './utils/utils.js';

// ===== i18n 多語言支援 =====
const i18nData = {
  'zh-cn': {
    env: { system_init_message: '你是一个得力的助手' },
    command: {
      help: {
        summary: '当前支持以下命令:\n',
        wt: '查询天气 - 使用: /wt [城市名称]',
        weatheralert: '天气特报警报',
        stock: '台湾股市查询 - 使用: /stock [股票代码]',
        stock2: '美国/国际股市查询 - 使用: /stock2 [股票代码]',
        fund: 'AI 对冲基金投资分析 - 使用: /fund [股票代码]',
        dictcn: '中文字典查询 - 使用: /dictcn [中文字]',
        dicten: '英文字典查询 - 使用: /dicten [英文单词]',
        qi: '奇门遁甲占卜',
        mei: '梅花易数占卜',
        tarot: '塔罗占卜 - 使用: /tarot [问题]',
        bazi: '生辰八字排盘 - 使用: /bazi [出生日期] [男/女] [问题]',
        fengshui: '八宅风水与流年飞星 - 使用: /fengshui [座向] [问题]',
        yinyuan: '月老姻缘与感情测算 - 使用: /yinyuan [问题]',
        oracle: '浅草签诗',
        poetry: '唐诗欣赏',
        boa: '解答之书',
        bo: '解答之书(原版)',
        password: '生成随机密码',
        law: '法律问答',
        ip: 'IP 地址查询 - 使用: /ip [IP地址]',
        dns: 'DNS 查询 - 使用: /dns [域名]',
        dns2: 'DNS 详细查询 - 使用: /dns2 [域名]',
        web: '网络即时搜索与网页解析 - 使用: /web [关键字或网址]',
        read: '网页与文件解析阅读 - 使用: /read [网址]',
        box: '888box 资产转存与管理 - 使用: /box [网址 或 回复媒体]',
        boxlist: '888box 资产列表 - 使用: /boxlist [type] [page]',
        boxsearch: '888box 资产搜索 - 使用: /boxsearch [关键字]',
        boxstats: '888box 存储统计',
        wiki: 'David888 Wiki 长文发布与整理 - 使用: /wiki <路径> <长文> 或 回复消息',
        wikiread: '读取 David888 Wiki 页面 - 使用: /wikiread <路径/网址>',
        img: '生成图片 - 使用: /img [描述]',
        img2: '生成图片(多模型) - 使用: /img2 [描述]',
        setimg: '设置图片生成模型',
        gps: '查询附近设施 - 使用: /gps',
        model: '查看或切换聊天模型',
        llmchange: '切换 LLM 模型（旧指令）',
        help: '显示此帮助信息',
        new: '开始新对话',
        start: '开始使用机器人',
        setenv: '设置环境变量',
        setenvs: '批量设置环境变量',
        delenv: '删除环境变量',
        clearenv: '清除所有用户设置',
        version: '显示版本信息',
        system: '显示系统状态',
        redo: '重新生成上一条回复'
      },
      new: { new_chat_start: '新的对话已经开始' }
    }
  },
  'zh-tw': {
    env: { system_init_message: '你是一個得力的助手' },
    command: {
      help: {
        summary: '當前支持的命令如下：\n',
        wt: '查詢天氣 - 使用: /wt [城市名稱]',
        weatheralert: '天氣特報警報',
        stock: '台灣股市查詢 - 使用: /stock [股票代碼]',
        stock2: '美國/國際股市查詢 - 使用: /stock2 [股票代碼]',
        fund: 'AI 對沖基金投資分析 - 使用: /fund [股票代碼]',
        dictcn: '中文字典查詢 - 使用: /dictcn [中文字]',
        dicten: '英文字典查詢 - 使用: /dicten [英文單詞]',
        qi: '奇門遁甲占卜',
        mei: '梅花易數占卜',
        tarot: '塔羅占卜 - 使用: /tarot [問題]',
        bazi: '生辰八字排盤 - 使用: /bazi [出生日期] [男/女] [問題]',
        fengshui: '八宅風水與流年飛星 - 使用: /fengshui [座向] [問題]',
        yinyuan: '月老姻緣與感情測算 - 使用: /yinyuan [問題]',
        oracle: '淺草籤詩',
        poetry: '唐詩欣賞',
        boa: '解答之書',
        bo: '解答之書(原版)',
        password: '產生隨機密碼',
        law: '法律問答',
        ip: 'IP 位址查詢 - 使用: /ip [IP位址]',
        dns: 'DNS 查詢 - 使用: /dns [網域名稱]',
        dns2: 'DNS 詳細查詢 - 使用: /dns2 [網域名稱]',
        web: '網路即時搜尋與網頁解析 - 使用: /web [關鍵字或網址]',
        read: '網頁與文件解析閱讀 - 使用: /read [網址]',
        box: '888box 資產轉存與管理 - 使用: /box [網址 或 回覆媒體]',
        boxlist: '888box 資產列表 - 使用: /boxlist [type] [page]',
        boxsearch: '888box 資產搜尋 - 使用: /boxsearch [關鍵字]',
        boxstats: '888box 儲存統計',
        wiki: 'David888 Wiki 長文發布與整理 - 使用: /wiki <路徑> <長文> 或 回覆訊息',
        wikiread: '讀取 David888 Wiki 頁面 - 使用: /wikiread <路徑/網址>',
        img: '產生圖片 - 使用: /img [描述]',
        img2: '產生圖片(多模型) - 使用: /img2 [描述]',
        setimg: '設定圖片生成模型',
        gps: '查詢附近設施 - 使用: /gps',
        model: '查看或切換聊天模型',
        llmchange: '切換 LLM 模型（舊指令）',
        help: '顯示此幫助訊息',
        new: '開始新對話',
        start: '開始使用機器人',
        setenv: '設定環境變數',
        setenvs: '批次設定環境變數',
        delenv: '刪除環境變數',
        clearenv: '清除所有使用者設定',
        version: '顯示版本資訊',
        system: '顯示系統狀態',
        redo: '重新產生上一條回覆',
        menu: '功能總覽選單導航',
        memory: '查看個人長期記憶',
        memoryclear: '清除個人長期記憶',
        memoryglobal: '管理全域共享記憶',
        soul: '切換人格 Soul',
        voicereply: '設定語音回覆模式',
        getid: '取得使用者 ID',
        getgroupid: '取得群組 ID'
      },
      new: { new_chat_start: '新的對話已經開始' }
    }
  },
  'en': {
    env: { system_init_message: 'You are a helpful assistant' },
    command: {
      help: {
        summary: 'The following commands are currently supported:\n',
        wt: 'Weather query - Usage: /wt [city name]',
        weatheralert: 'Weather alerts',
        stock: 'Taiwan stock query - Usage: /stock [stock code]',
        stock2: 'US/International stock query - Usage: /stock2 [stock code]',
        fund: 'AI Hedge Fund investment analysis - Usage: /fund [ticker]',
        dictcn: 'Chinese dictionary - Usage: /dictcn [Chinese character]',
        dicten: 'English dictionary - Usage: /dicten [English word]',
        qi: 'Qimen Dunjia divination',
        mei: 'Mei Hua Yi Shu divination',
        tarot: 'Tarot divination - Usage: /tarot [question]',
        bazi: 'Bazi chart & interpretation - Usage: /bazi [birth date] [sex] [question]',
        fengshui: 'Eight Mansions Fengshui - Usage: /fengshui [facing] [question]',
        yinyuan: 'Marriage & relationship fortune - Usage: /yinyuan [question]',
        oracle: 'Asakusa fortune slip',
        poetry: 'Tang poetry',
        boa: 'Book of Answers',
        bo: 'Book of Answers (original)',
        password: 'Generate random password',
        law: 'Legal Q&A',
        ip: 'IP address lookup - Usage: /ip [IP address]',
        dns: 'DNS lookup - Usage: /dns [domain]',
        dns2: 'Detailed DNS lookup - Usage: /dns2 [domain]',
        web: 'Live web search & page reader - Usage: /web [query or url]',
        read: 'Web page & document reader - Usage: /read [url]',
        box: '888box Asset Storage & Management - Usage: /box [url or reply media]',
        boxlist: '888box Asset List - Usage: /boxlist [type] [page]',
        boxsearch: '888box Search Assets - Usage: /boxsearch [query]',
        boxstats: '888box Storage Statistics',
        wiki: 'David888 Wiki Publisher - Usage: /wiki <path> <markdown> or reply',
        wikiread: 'Read David888 Wiki Page - Usage: /wikiread <path/url>',
        img: 'Generate image - Usage: /img [description]',
        img2: 'Generate image (multi-model) - Usage: /img2 [description]',
        setimg: 'Set image generation model',
        gps: 'Find nearby places - Usage: /gps',
        model: 'Show or switch chat model',
        llmchange: 'Switch LLM model (legacy command)',
        help: 'Show this help message',
        new: 'Start new conversation',
        start: 'Start using the bot',
        setenv: 'Set environment variable',
        setenvs: 'Batch set environment variables',
        delenv: 'Delete environment variable',
        clearenv: 'Clear all user settings',
        version: 'Show version info',
        system: 'Show system status',
        redo: 'Regenerate last response',
        menu: 'Open quick navigation menu',
        memory: 'View personal long-term memory',
        memoryclear: 'Clear personal long-term memory',
        memoryglobal: 'Manage global shared memory',
        soul: 'Switch Soul persona',
        voicereply: 'Configure voice reply mode',
        getid: 'Get user ID',
        getgroupid: 'Get group ID'
      },
      new: { new_chat_start: 'A new conversation has started' }
    }
  }
};

function i18n(lang) {
  const normalizedLang = lang.toLowerCase();
  if (normalizedLang.startsWith('zh-cn') || normalizedLang === 'cn') return i18nData['zh-cn'];
  if (normalizedLang.startsWith('zh-tw') || normalizedLang.startsWith('zh-hk')) return i18nData['zh-tw'];
  return i18nData['en'];
}

// ===== 路由處理函數 =====

/**
 * 默認首頁 - 顯示部署狀態和 Webhook 綁定連結
 */
const HTML_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY'
};

async function defaultIndexAction() {
  const HTML = renderHTML(`
    <h1>Telegram-Bot-Workers</h1>
    <p>Deployed successfully.</p>
    <p>Version: <code>ts:${escapeHTML(ENV.BUILD_TIMESTAMP)}, sha:${escapeHTML(ENV.BUILD_VERSION)}</code></p>
    <p><a href="${escapeHTML(initLink)}">Open webhook initialization page</a></p>
    <h2>Available Commands</h2>
    ${commandsDocument().map((item) => `<p><strong>${escapeHTML(item.command)}</strong> - ${escapeHTML(item.description || '')}</p>`).join("")}
    ${(ENV.DEV_MODE || ENV.DEBUG_MODE) ? `<p>Debug endpoint: <code>/telegram/:token/bot</code> (requires valid configured bot token)</p>` : ""}
    ${footer}
  `);
  return new Response(HTML, { status: 200, headers: HTML_HEADERS });
}

/**
 * 綁定 Webhook - 自動為所有 Bot 設定 Webhook 和指令
 */
async function bindWebHookAction(request) {
  const origin = request.headers.get('Origin');
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return new Response('Forbidden: Cross-origin request rejected', { status: 403 });
      }
    } catch {
      return new Response('Forbidden: Invalid Origin header', { status: 403 });
    }
  }

  const form = await request.formData().catch(() => null);
  const initSecret = WORKER_ENV?.INIT_SECRET || ENV.INIT_SECRET || ENV.USER_CONFIG?.INIT_SECRET;
  if (initSecret) {
    const authHeader = request.headers.get('Authorization') || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const authKey = request.headers.get('X-Init-Secret') || bearer || String(form?.get('secret') || '');
    if (!timingSafeEqual(authKey, String(initSecret))) {
      return new Response('Unauthorized: Invalid or missing initialization secret', { status: 401 });
    }
  }

  if (form?.get('confirm') !== 'update') {
    return new Response('Confirmation required', { status: 400 });
  }

  const result = {};
  const domain = new URL(request.url).host;
  const hookMode = API_GUARD ? "safehook" : "webhook";
  const webhookSecret = WORKER_ENV?.TELEGRAM_WEBHOOK_SECRET || ENV.TELEGRAM_WEBHOOK_SECRET || null;

  for (const token of ENV.TELEGRAM_AVAILABLE_TOKENS) {
    const url = `https://${domain}/telegram/${token.trim()}/${hookMode}`;
    const id = token.split(":")[0];
    result[id] = {
      webhook: await bindTelegramWebHook(token, url, webhookSecret).catch((e) => ({ ok: false, error: e?.message || 'Webhook bind failed' })),
      command: await bindCommandForTelegram(token).catch((e) => ({ ok: false, error: e?.message || 'Command bind failed' }))
    };
  }

  const HTML = renderHTML(`
    <h1>Telegram-Bot-Workers</h1>
    <h2>${escapeHTML(domain)}</h2>
    ${ENV.TELEGRAM_AVAILABLE_TOKENS.length === 0 ? buildKeyNotFoundHTML("TELEGRAM_AVAILABLE_TOKENS") : ""}
    ${Object.keys(result).map((id) => `
        <h3>Bot ID: ${escapeHTML(id)}</h3>
        <p class="${result[id].webhook?.ok ? "status-ok" : "status-err"}">Webhook:</p>
        <pre><code>${escapeHTML(JSON.stringify(result[id].webhook, null, 2))}</code></pre>
        <p class="${result[id].command?.ok ? "status-ok" : "status-err"}">Command:</p>
        <pre><code>${escapeHTML(JSON.stringify(result[id].command, null, 2))}</code></pre>
        `).join("")}
    ${footer}
  `);
  return new Response(HTML, { status: 200, headers: HTML_HEADERS });
}

/**
 * 顯示初始化確認頁。GET 不得修改 Telegram 設定。
 */
async function bindWebHookConfirmationAction() {
  const initSecret = WORKER_ENV?.INIT_SECRET || ENV.INIT_SECRET || ENV.USER_CONFIG?.INIT_SECRET;
  const secretField = initSecret
    ? `<label for="init-secret">Initialization secret</label><input id="init-secret" type="password" name="secret" autocomplete="off" required>`
    : '';
  const HTML = renderHTML(`
    <h1>Telegram-Bot-Workers</h1>
    <h2>Update Telegram webhook and command menu</h2>
    <p>This action updates ${ENV.TELEGRAM_AVAILABLE_TOKENS.length} configured bot(s) in this Worker.</p>
    <form method="post" action="/init">
      <input type="hidden" name="confirm" value="update">
      ${secretField}
      <div><button type="submit">Update Webhooks &amp; Commands</button></div>
    </form>
    ${footer}
  `);
  return new Response(HTML, { status: 200, headers: HTML_HEADERS });
}

/**
 * 載入 Bot 資訊 - 顯示指定且已註冊 Bot 的資訊
 */
async function loadBotInfo(request) {
  const reqToken = request?.params?.token;
  if (!reqToken || !ENV.TELEGRAM_AVAILABLE_TOKENS.some((t) => timingSafeEqual(t.trim(), reqToken.trim()))) {
    return new Response('Unauthorized', { status: 401 });
  }
  const result = {};
  for (const token of ENV.TELEGRAM_AVAILABLE_TOKENS) {
    const id = token.split(":")[0];
    result[id] = await getBot(token);
  }

  const HTML = renderHTML(`
    <h1>Telegram-Bot-Workers</h1>
    <h2>Environment About Bot</h2>
    <p><strong>GROUP_CHAT_BOT_ENABLE:</strong> ${escapeHTML(ENV.GROUP_CHAT_BOT_ENABLE)}</p>
    <p><strong>GROUP_CHAT_BOT_SHARE_MODE:</strong> ${escapeHTML(ENV.GROUP_CHAT_BOT_SHARE_MODE)}</p>
    <p><strong>TELEGRAM_BOT_NAME:</strong> ${escapeHTML(ENV.TELEGRAM_BOT_NAME.join(","))}</p>
    ${Object.keys(result).map((id) => `
        <h3>Bot ID: ${escapeHTML(id)}</h3>
        <pre class="${result[id].ok ? "status-ok" : "status-err"}"><code>${escapeHTML(JSON.stringify(result[id], null, 2))}</code></pre>
        `).join("")}
    ${footer}
  `);
  return new Response(HTML, { status: 200, headers: HTML_HEADERS });
}

/**
 * Telegram Webhook 處理
 */
async function telegramWebhook(request) {
  try {
    const webhookSecret = WORKER_ENV?.TELEGRAM_WEBHOOK_SECRET || ENV.TELEGRAM_WEBHOOK_SECRET || null;
    if (webhookSecret) {
      const provided = request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '';
      if (!timingSafeEqual(provided, String(webhookSecret))) {
        return new Response('Unauthorized', { status: 401 });
      }
    }
    const { token } = request.params;
    const body = await request.json();
    return makeResponse200(await handleMessage(token, body));
  } catch (e) {
    console.error('Telegram webhook error:', e);
    return new Response(JSON.stringify({ ok: false, error: 'Internal webhook error' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Telegram SafeHook 處理 (使用 API_GUARD)
 */
async function telegramSafeHook(request) {
  try {
    if (API_GUARD === undefined || API_GUARD === null) {
      return telegramWebhook(request);
    }
    console.log("API_GUARD is enabled");
    const url = new URL(request.url);
    url.pathname = url.pathname.replace("/safehook", "/webhook");
    request = new Request(url, request);
    return makeResponse200(await API_GUARD.fetch(request));
  } catch (e) {
    console.error('Telegram safehook error:', e);
    return new Response(JSON.stringify({ ok: false, error: 'Internal safehook error' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * 主請求處理函數
 */
async function handleRequest(request) {
  const router = new Router();

  // 路由定義
  router.get('/', defaultIndexAction);
  router.get('/init', bindWebHookConfirmationAction);
  router.post('/init', bindWebHookAction);
  router.post('/telegram/:token/webhook', telegramWebhook);
  router.post('/telegram/:token/safehook', telegramSafeHook);

  // A2A 協議路由
  router.post('/a2a', handleA2ARequest);
  router.get('/.well-known/agent.json', handleAgentDiscovery);
  router.post('/a2ahub/poll', async (req) => {
    const activeEnv = WORKER_ENV || ENV;
    const expectedKeys = [
      activeEnv?.A2A888_HUB_SHARED_KEY,
      activeEnv?.A2A_SECRET,
      activeEnv?.A2A888_AGENT_TOKEN,
      ENV.USER_CONFIG?.A2A888_HUB_SHARED_KEY,
      ENV.USER_CONFIG?.A2A_SECRET,
      ENV.USER_CONFIG?.A2A888_AGENT_TOKEN
    ].filter((k) => typeof k === 'string' && k.length > 0);
    if (expectedKeys.length === 0) {
      return new Response(JSON.stringify({ ok: false, error: 'Poll authentication secret is not configured' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    const hubKey = req.headers.get('X-Hub-Key') || '';
    const authHeader = req.headers.get('Authorization') || '';
    const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
    const authorized = expectedKeys.some((k) => timingSafeEqual(hubKey, k) || timingSafeEqual(bearer, k));
    if (!authorized) {
      return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    const { processHubInbox } = await import('./features/a2a888-hub.js');
    const result = await processHubInbox(activeEnv);
    return new Response(JSON.stringify({ ok: true, result }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  });
  router.all('/a2ahub/callback', async (req) => {
    const { handleA2AHubCallback } = await import('./features/a2a888-hub.js');
    return handleA2AHubCallback(req, WORKER_ENV || ENV);
  });
  router.all('/a2a/callback', async (req) => {
    const { handleA2AHubCallback } = await import('./features/a2a888-hub.js');
    return handleA2AHubCallback(req, WORKER_ENV || ENV);
  });

  // 開發/除錯模式下的路由
  if (ENV.DEV_MODE || ENV.DEBUG_MODE) {
    router.get('/telegram/:token/bot', loadBotInfo);
  }

  // 404 處理
  router.all('*', () => new Response('Not Found', { status: 404 }));

  return router.fetch(request);
}

// ===== Cloudflare Workers 入口 =====
export default {
  /**
   * @param {Request} request 
   * @param {object} env 
   * @param {object} ctx 
   * @returns {Promise<Response>}
   */
  async fetch(request, env, ctx) {
    try {
      // 設置執行上下文
      if (ctx) setExecutionContext(ctx);

      // 初始化環境變數
      initEnv(env, i18n);

      // 處理請求
      return await handleRequest(request);
    } catch (e) {
      return new Response(errorToString(e), { status: 500 });
    }
  },

  /**
   * @param {ScheduledEvent} event 
   * @param {object} env 
   * @param {object} ctx 
   */
  async scheduled(event, env, ctx) {
    try {
      if (ctx) setExecutionContext(ctx);
      const { handleScheduled } = await import('./features/scheduler.js');
      await handleScheduled(event, env, ctx);
    } catch (e) {
      console.error('Scheduled Task Error:', e);
    }
  }
};
