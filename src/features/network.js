/**
 * Network Tools Features
 * 網路工具功能（IP查詢、DNS查詢）
 */

import { sendMessageToTelegramWithContext } from '../telegram/telegram.js';
import { escape } from '../utils/md2tgmd.js';

/**
 * IP 地址查詢指令
 * @param {Object} message - Telegram 訊息對象
 * @param {string} command - 指令名稱
 * @param {string} subcommand - IP 地址
 * @param {Object} context - 上下文對象
 */
export async function commandIpLookup(message, command, subcommand, context) {
  const ipAddress = subcommand.trim();

  if (!ipAddress) {
    return sendMessageToTelegramWithContext(context)('請提供IP地址。用法：/ip <IP地址>');
  }

  const apiKey = context?.USER_CONFIG?.IPINFO_API_KEY || context?.env?.IPINFO_API_KEY || '';
  const url = apiKey 
    ? `https://ipinfo.io/${encodeURIComponent(ipAddress)}?token=${encodeURIComponent(apiKey)}`
    : `https://ipinfo.io/${encodeURIComponent(ipAddress)}/json`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      return sendMessageToTelegramWithContext(context)(`錯誤: ${data.error.message}`);
    } else {
      const formattedIpInfo = formatIpInfo(data);
      if (context) {
        if (!context.CURRENT_CHAT_CONTEXT) {
          context.CURRENT_CHAT_CONTEXT = {};
        }
        context.CURRENT_CHAT_CONTEXT.parse_mode = 'HTML';
      }
      return sendMessageToTelegramWithContext(context)(
        `<pre><code>${escape(formattedIpInfo.trim())}</code></pre>`
      );
    }
  } catch (e) {
    return sendMessageToTelegramWithContext(context)(`ERROR: ${e.message}`);
  }
}

/**
 * 格式化 IP 資訊
 * @param {Object} data - IP 資料
 * @returns {string} 格式化的 IP 資訊
 */
function formatIpInfo(data) {
  return `
  IP地址: ${data.ip}
  主機名: ${data.hostname || 'N/A'}
  城市: ${data.city || 'N/A'}
  地區: ${data.region || 'N/A'}
  國家: ${data.country || 'N/A'}
  位置: ${data.loc || 'N/A'}
  組織: ${data.org || 'N/A'}
  時區: ${data.timezone || 'N/A'}
  `;
}

/**
 * DNS 查詢指令（使用 Cloudflare DNS）
 * @param {Object} message - Telegram 訊息對象
 * @param {string} command - 指令名稱
 * @param {string} subcommand - 域名
 * @param {Object} context - 上下文對象
 */
export async function commandDnsLookup(message, command, subcommand, context) {
  const domainName = subcommand.trim();

  if (!domainName) {
    return sendMessageToTelegramWithContext(context)('請提供域名。用法：/dns <域名>');
  }

  const url = `https://1.1.1.1/dns-query?name=${encodeURIComponent(domainName)}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'accept': 'application/dns-json'
      }
    });

    const data = await response.json();

    if (data.Status !== 0) {
      return sendMessageToTelegramWithContext(context)(`錯誤: DNS 查詢失敗，狀態碼 ${data.Status}`);
    } else {
      const formattedDnsInfo = formatDnsInfo(data);
      if (context) {
        if (!context.CURRENT_CHAT_CONTEXT) {
          context.CURRENT_CHAT_CONTEXT = {};
        }
        context.CURRENT_CHAT_CONTEXT.parse_mode = 'HTML';
      }
      return sendMessageToTelegramWithContext(context)(
        `<pre><code>${escape(formattedDnsInfo.trim())}</code></pre>`
      );
    }
  } catch (e) {
    return sendMessageToTelegramWithContext(context)(`ERROR: ${e.message}`);
  }
}

/**
 * 格式化 DNS 資訊
 * @param {Object} data - DNS 資料
 * @returns {string} 格式化的 DNS 資訊
 */
function formatDnsInfo(data) {
  const questionName = data?.Question?.[0]?.name || '未知域名';
  const answerList = Array.isArray(data?.Answer) ? data.Answer : [];
  if (answerList.length === 0) {
    return `查詢域名: ${questionName}\n回應: 查無記錄`;
  }
  const answers = answerList.map(answer => `${answer.name} -> ${answer.data}`).join('\n');
  return `查詢域名: ${questionName}\n回應:\n${answers}`;
}

/**
 * DNS 查詢指令2（使用 Netlify DNS API）
 * @param {Object} message - Telegram 訊息對象
 * @param {string} command - 指令名稱
 * @param {string} subcommand - 域名
 * @param {Object} context - 上下文對象
 */
export async function commandDnsLookup2(message, command, subcommand, context) {
  const domainName = subcommand.trim();

  if (!domainName) {
    return sendMessageToTelegramWithContext(context)('請提供域名。用法：/dns2 <域名>');
  }

  const apiKey = context?.USER_CONFIG?.NETLIFY_API_KEY || context?.env?.NETLIFY_API_KEY || '';
  if (!apiKey) {
    return sendMessageToTelegramWithContext(context)('未配置 NETLIFY_API_KEY，請先在環境變數或設定中提供。');
  }
  const url = `https://api.netlify.com/api/v1/dns_zones?access_token=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();

    const zone = Array.isArray(data) ? data.find(z => z.name === domainName) : null;
    if (!zone) {
      return sendMessageToTelegramWithContext(context)(`未找到域名 ${domainName} 的 DNS 記錄。`);
    }

    const recordsUrl = `https://api.netlify.com/api/v1/dns_zones/${encodeURIComponent(zone.id)}/dns_records?access_token=${encodeURIComponent(apiKey)}`;
    const recordsResponse = await fetch(recordsUrl);
    const records = await recordsResponse.json();

    const formattedDnsRecords = formatDnsRecords(records);
    if (context) {
      if (!context.CURRENT_CHAT_CONTEXT) {
        context.CURRENT_CHAT_CONTEXT = {};
      }
      context.CURRENT_CHAT_CONTEXT.parse_mode = 'HTML';
    }
    return sendMessageToTelegramWithContext(context)(
      `<pre><code>${escape(formattedDnsRecords.trim())}</code></pre>`
    );
  } catch (e) {
    return sendMessageToTelegramWithContext(context)(`ERROR: ${e.message}`);
  }
}

/**
 * 格式化 DNS 記錄
 * @param {Array} records - DNS 記錄陣列
 * @returns {string} 格式化的 DNS 記錄
 */
function formatDnsRecords(records) {
  const formattedRecords = records.map(record => {
    return `類型: ${record.type}, 主機: ${record.hostname}, 值: ${record.value}, TTL: ${record.ttl}`;
  }).join('\n');

  return `
  DNS 記錄:
  ${formattedRecords}
  `;
}
