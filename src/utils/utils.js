/**
 * Utility Functions
 * 通用工具函數
 */

/**
 * 渲染 HTML 頁面
 * @param {string} body - HTML body 內容
 * @returns {string} 完整的 HTML
 */
export function renderHTML(body) {
  return `<!DOCTYPE html>
<html lang="zh-TW">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Telegram-Bot-Workers</title>
    <meta name="description" content="Telegram-Bot-Workers">
    <meta name="author" content="tbdavid2019">
    <style>
      :root {
        color-scheme: light dark;
        --bg: #ffffff;
        --fg: #1f2328;
        --muted: #59636e;
        --link: #0056b3;
        --link-hover: #003d82;
        --danger: #c92a2a;
        --success: #1b6e2f;
        --surface: #f6f8fa;
        --border: #d0d7de;
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --bg: #0d1117;
          --fg: #e6edf3;
          --muted: #8b949e;
          --link: #6cb6ff;
          --link-hover: #96cbff;
          --danger: #ff7b72;
          --success: #56d364;
          --surface: #161b22;
          --border: #30363d;
        }
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 2rem 1.25rem;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        font-size: 1rem;
        line-height: 1.6;
        color: var(--fg);
        background-color: var(--bg);
      }
      main, footer {
        max-width: 720px;
        margin: 0 auto;
      }
      footer {
        margin-top: 2.5rem;
        padding-top: 1rem;
        border-top: 1px solid var(--border);
        color: var(--muted);
        font-size: 0.9rem;
      }
      h1 { margin: 0 0 0.75rem; font-size: 1.65rem; }
      h2 { margin: 1.25rem 0 0.5rem; font-size: 1.25rem; }
      h3 { margin: 1.25rem 0 0.4rem; font-size: 1.05rem; }
      p { margin: 0 0 0.75rem; }
      a { color: var(--link); text-decoration: none; }
      a:hover { color: var(--link-hover); text-decoration: underline; }
      code, pre {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.875rem;
      }
      pre {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 6px;
        padding: 0.75rem 1rem;
        overflow-x: auto;
      }
      .status-ok { color: var(--success); }
      .status-err { color: var(--danger); }
      label { display: block; margin-bottom: 0.35rem; font-weight: 600; }
      input[type="password"], input[type="text"] {
        width: 100%;
        max-width: 360px;
        padding: 0.5rem 0.65rem;
        margin-bottom: 0.75rem;
        border: 1px solid var(--border);
        border-radius: 6px;
        background: var(--bg);
        color: var(--fg);
        font-size: 0.95rem;
      }
      button {
        padding: 0.5rem 1.1rem;
        border: 1px solid var(--border);
        border-radius: 6px;
        background: var(--link);
        color: #fff;
        font-size: 0.95rem;
        font-weight: 600;
        cursor: pointer;
      }
      button:hover { background: var(--link-hover); }
    </style>
  </head>
  <body>
    <main>
      ${body}
    </main>
  </body>
</html>
`;
}

/** Encode untrusted text before embedding it in an HTML response. */
export function escapeHTML(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Constant-time string comparison for secret/token verification. */
export function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }
  const encoder = new TextEncoder();
  const bufA = encoder.encode(a);
  const bufB = encoder.encode(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.timingSafeEqual === 'function') {
    return crypto.subtle.timingSafeEqual(bufA, bufB);
  }
  let diff = 0;
  for (let i = 0; i < bufA.length; i++) {
    diff |= bufA[i] ^ bufB[i];
  }
  return diff === 0;
}

/**
 * 將錯誤轉換為字串
 * @param {Error} e - 錯誤對象
 * @returns {string} JSON 字串
 */
export function errorToString(e) {
  return JSON.stringify({
    message: e.message,
    stack: e.stack
  });
}

/**
 * 確保回應狀態碼為 200
 * @param {Response|null} resp - 回應對象
 * @returns {Response} 狀態碼為 200 的回應
 */
export function makeResponse200(resp) {
  if (resp === null) {
    return new Response('NOT HANDLED', { status: 200 });
  }
  if (resp.status === 200) {
    return resp;
  } else {
    return new Response(resp.body, {
      status: 200,
      headers: {
        'Original-Status': resp.status,
        ...resp.headers
      }
    });
  }
}

/**
 * 建立「找不到環境變數」的 HTML
 * @param {string} key - 環境變數名稱
 * @returns {string} HTML 字串
 */
export function buildKeyNotFoundHTML(key) {
  return `<p class="status-err">Please set the <strong>${escapeHTML(key)}</strong> environment variable in Cloudflare Workers.</p>`;
}

// 頁面連結常數
export const helpLink = "https://github.com/tbdavid2019/Telegram-bot-cfWorkers";
export const issueLink = "https://github.com/tbdavid2019/Telegram-bot-cfWorkers/issues";
export const initLink = "./init";

/**
 * 頁尾 HTML
 */
export const footer = `
<footer>
  <p>Documentation: <a href="${helpLink}">Telegram-bot-cfWorkers on GitHub</a></p>
  <p>Support: <a href="${issueLink}">GitHub Issues</a></p>
</footer>
`;

/**
 * 隨機選擇陣列中的一個元素
 * @param {Array} array - 陣列
 * @returns {*} 隨機元素
 */
export function randomElement(array) {
  return array[Math.floor(Math.random() * array.length)];
}

/**
 * 格式化時間戳
 * @param {number} timestamp - Unix 時間戳
 * @returns {string} 格式化的時間字串
 */
export function formatTimestamp(timestamp) {
  return new Date(timestamp * 1000).toLocaleString('zh-TW', {
    timeZone: 'Asia/Taipei'
  });
}
