// 指令路由系統
import { ENV } from '../config/env.js';
import {
  commandWeather,
  commandWeatherAlert
} from '../features/weather.js';
import {
  commandStockTW,
  commandStock,
  commandFund
} from '../features/stock.js';
import {
  commandDictCN,
  commandDictEN
} from '../features/dictionary.js';
import {
  commandQimen,
  commandMeiHua,
  commandTarot,
  commandBazi,
  commandFengshui,
  commandYinyuan,
  commandTempleOracleJP,
  commandTangPoetry,
  commandAnswerBook,
  commandAnswerBookOriginal,
  generateRandomPassword
} from '../features/divination.js';
import { commandLaw } from '../features/law.js';
import {
  commandIpLookup,
  commandDnsLookup,
  commandDnsLookup2
} from '../features/network.js';
import { commandDDGSearch, commandRead } from '../features/search.js';
import {
  commandGenerateImg,
  commandGenerateImg2,
  commandSetImageProvider
} from '../features/image-gen.js';
import {
  commandBox,
  commandBoxList,
  commandBoxSearch,
  commandBoxStats
} from '../features/box.js';
import {
  commandWiki,
  commandWikiRead
} from '../features/wiki.js';
import {
  commandGetHelp,
  commandCreateNewChatContext,
  commandUpdateUserConfig,
  commandUpdateUserConfigs,
  commandDeleteUserConfig,
  commandClearUserConfig,
  commandFetchUpdate,
  commandSystem,
  commandRegenerate,
  commandGetID,
  commandGetGroupID,
  commandMenu
} from '../features/system.js';
import { commandLLMChange, commandModel } from '../features/llm.js';
import { commandGPS } from '../features/location.js';
import { commandVoiceReply } from '../features/voice-command.js';
import {
  commandQueryBudget,
  commandWriteBudget
} from '../features/google-sheets.js';
import {
  commandQueryCalendar,
  commandCreateCalendar,
  commandDeleteCalendar
} from '../features/google-calendar.js';
import {
  commandViewMemory,
  commandClearMemory,
  commandViewGlobalMemory
} from '../features/memory-commands.js';
import { commandSoul } from '../features/soul.js';
import { commandDelegate } from '../features/a2a888-hub.js';

/**
 * 指令排序列表 - 決定指令在 Telegram 選單中的顯示順序
 * 把原生指令 "/setenv", "/delenv", "/version", "/redo" 隱藏
 */
export const commandSortList = [
  "/menu",          // 功能總覽導航選單
  "/new",           // 新對話 
  "/bo",            // 解答之書原版
  "/qi",            // 奇門遁甲
  "/mei",           // 梅花易數
  "/tarot",         // 塔羅占卜
  "/bazi",          // 生辰八字
  "/fengshui",      // 八宅風水
  "/yinyuan",       // 月老姻緣
  "/oracle",        // 淺草籤詩
  "/poetry",        // 唐詩
  "/law",           // 法律問答
  "/weatheralert",  // 天氣特報警報
  "/gps",           // GPS 位置
  "/img",           // 產生圖片
  "/img2",          // 產生圖片2 (支援更多模型)
  "/setimg",        // 設定圖片生成模型
  "/dictcn",        // 中文字典 (要加參數)
  "/dicten",        // 英文字典 (要加參數)
  "/web",           // 即時搜尋與網頁解析 (2MD)
  "/read",          // 網頁文件解析閱讀 (2MD)
  "/box",           // 888box 雲端資產轉存與管理
  "/boxlist",       // 888box 資產列表
  "/boxsearch",     // 888box 資產搜尋
  "/boxstats",      // 888box 儲存統計
  "/memory",        // 查看長期記憶
  "/memoryclear",   // 清除個人記憶
  "/system",        // 查看系統狀態
  "/fund",          // AI 對沖基金投資分析
  "/stock2",        // 美國國際股市 (要加參數)
  "/stock",         // 台灣股市 (要加參數)
  "/wt",            // 台灣地區天氣 (要加參數)
  "/ip",            // IP 查詢 (要加參數)
  "/dns",           // DNS 查詢 (要加參數)
  "/password",      // 隨機密碼
  "/soul",          // 切換人格 Soul
  "/model",         // 切換聊天模型
  "/voicereply",    // 語音回覆設定
  "/getid",         // 取得 ID
  "/getgroupid",    // 取得群組 ID
  "/help"           // 幫助
];

/**
 * 指令處理器配置
 * 每個指令包含：
 * - scopes: 適用範圍（私聊、群組、管理員）
 * - fn: 執行函數
 * - needAuth: 是否需要權限驗證（可選）
 */
export const commandHandlers = {
  // 導航與選單相關
  "/menu": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandMenu,
    description: "功能總覽選單導航"
  },

  // 天氣相關
  "/wt": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandWeather,
    description: "查詢天氣 - 使用: /wt [城市名稱]"
  },
  "/weatheralert": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandWeatherAlert,
    description: "台灣天氣特報"
  },

  // 股票相關
  "/fund": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandFund,
    description: "AI 對沖基金投資分析 - 使用: /fund [股票代號]"
  },
  "/stock": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandStockTW,
    description: "台灣股票查詢 - 使用: /stock [股票代號]"
  },
  "/stock2": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandStock,
    description: "國際股票查詢 - 使用: /stock2 [股票代號]"
  },

  // 字典相關
  "/dictcn": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandDictCN,
    description: "中文字典查詢 - 使用: /dictcn [詞語]"
  },
  "/dicten": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandDictEN,
    description: "英文字典查詢 - 使用: /dicten [單字]"
  },

  // 占卜相關
  "/qi": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandQimen,
    description: "奇門遁甲問事 - 使用: /qi [問題]"
  },
  "/mei": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandMeiHua,
    description: "梅花易數占卜 - 使用: /mei [問題] 或 /mei [2~3個數字] [問題]"
  },
  "/tarot": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandTarot,
    description: "塔羅占卜 - 使用: /tarot [問題] 或 /tarot [牌陣] [問題]"
  },
  "/bazi": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandBazi,
    description: "生辰八字排盤 - 使用: /bazi [YYYY-MM-DD] [時間] [男/女] [問題]"
  },
  "/fengshui": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandFengshui,
    description: "八宅風水與形煞化解 - 使用: /fengshui [座向/形煞/擇日] [問題]"
  },
  "/yinyuan": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandYinyuan,
    description: "月老姻緣測算 - 使用: /yinyuan [問題/合婚/紅線/桃花]"
  },
  "/oracle": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandTempleOracleJP,
    description: "淺草寺籤詩"
  },
  "/orcale": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandTempleOracleJP,
    description: "淺草寺籤詩"
  },
  "/poetry": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandTangPoetry,
    description: "隨機唐詩"
  },
  "/boa": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandAnswerBook,
    description: "解答之書"
  },
  "/bo": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandAnswerBookOriginal,
    description: "解答之書原版"
  },
  "/password": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: generateRandomPassword,
    description: "生成隨機密碼"
  },

  // 法律相關
  "/law": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandLaw,
    description: "台灣法律問答 - 使用: /law [法律問題]"
  },

  // 網路工具
  "/ip": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandIpLookup,
    description: "IP 位址查詢 - 使用: /ip [IP位址]"
  },
  "/dns": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandDnsLookup,
    description: "DNS 查詢 (Cloudflare) - 使用: /dns [網域]"
  },
  "/dns2": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandDnsLookup2,
    description: "DNS 查詢 (Netlify) - 使用: /dns2 [網域]"
  },
  "/gps": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandGPS,
    description: "附近地點查詢 - 使用: /gps [地點類型] [半徑(公尺)]"
  },

  // 搜尋與網頁閱讀
  "/web": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandDDGSearch,
    description: "網路即時搜尋/網頁解析 - 使用: /web [關鍵字 或 網址]"
  },
  "/read": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandRead,
    description: "網頁/文件轉Markdown閱讀 - 使用: /read [網址]"
  },

  // 888box 雲端資產管理與轉存
  "/box": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandBox,
    description: "888box 雲端資產轉存/管理 - 使用: /box [網址 或 回覆媒體]"
  },
  "/boxlist": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandBoxList,
    description: "888box 資產列表 - 使用: /boxlist [type] [page]"
  },
  "/boxsearch": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandBoxSearch,
    description: "888box 資產搜尋 - 使用: /boxsearch [關鍵字]"
  },
  "/boxstats": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandBoxStats,
    description: "888box 儲存統計"
  },

  // David888 Wiki 長文發布與知識庫
  "/wiki": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandWiki,
    description: "David888 Wiki 長文發布/整理 - 使用: /wiki <路徑> <長文> 或 回覆訊息"
  },
  "/wikiread": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandWikiRead,
    description: "讀取 David888 Wiki 頁面 - 使用: /wikiread <路徑/網址>"
  },

  // AI 圖片生成
  "/img": {
    scopes: ["all_private_chats", "all_chat_administrators"],
    fn: commandGenerateImg,
    description: "AI 圖片生成 - 使用: /img [描述]"
  },
  "/img2": {
    scopes: ["all_private_chats", "all_chat_administrators"],
    fn: commandGenerateImg2,
    description: "並行生成圖片（多服務） - 使用: /img2 [描述]"
  },
  "/setimg": {
    scopes: ["all_private_chats", "all_chat_administrators"],
    fn: commandSetImageProvider,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "設定圖片生成服務 - 使用: /setimg [provider]"
  },

  // LLM 切換
  "/model": {
    scopes: ["all_private_chats", "all_chat_administrators"],
    fn: commandModel,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "查看或切換聊天模型 - 使用: /model [profile|list|reset]"
  },
  "/llmchange": {
    scopes: [],
    fn: commandLLMChange,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "舊版模型切換指令（請改用 /model）"
  },

  // 語音回覆設定
  "/voicereply": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandVoiceReply,
    description: "切換語音/文字回覆模式"
  },

  // Google Sheets (家庭管理)
  // /budget 和 /schedule 已改為內部工具（Tool Calling），不再註冊為指令
  // "/budget": {
  //   scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
  //   fn: commandQueryBudget,
  //   description: "查詢家庭收支"
  // },
  // "/schedule": {
  //   scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
  //   fn: commandQueryCalendar,
  //   description: "查詢家庭行程"
  // },
  "/budgetwrite": {
    scopes: ["all_private_chats"],
    fn: commandWriteBudget,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "寫入家庭收支 (Internal)"
  },
  "/scheduleadd": {
    scopes: ["all_private_chats"],
    fn: commandCreateCalendar,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "新增家庭行程 (Internal)"
  },
  "/scheduledelete": {
    scopes: ["all_private_chats"],
    fn: commandDeleteCalendar,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "刪除家庭行程 (Internal - Calendar)"
  },
  "/delegate": {
    scopes: [], // 內部 Tool Calling，不佔用 Telegram 選單
    fn: commandDelegate,
    description: "內部代理人協作 (Internal - A2A)"
  },

  "/soul": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandSoul,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "切換 Soul 人格 - 使用: /soul [URL|info|reset]"
  },

  "/memory": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandViewMemory,
    description: "查看長期記憶"
  },
  "/memoryclear": {
    scopes: ["all_private_chats"],
    fn: commandClearMemory,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "清除個人記憶"
  },
  "/memoryglobal": {
    scopes: ["all_private_chats", "all_chat_administrators"],
    fn: commandViewGlobalMemory,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "查看全域知識庫"
  },

  // 系統指令
  "/help": {
    scopes: ["all_private_chats", "all_chat_administrators"],
    fn: commandGetHelp,
    description: "顯示幫助訊息"
  },
  "/new": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandCreateNewChatContext,
    description: "開始新對話"
  },
  "/start": {
    scopes: [],
    fn: commandCreateNewChatContext,
    description: "開始使用"
  },
  "/setenv": {
    scopes: [],
    fn: commandUpdateUserConfig,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "設定環境變數 - 使用: /setenv KEY=VALUE"
  },
  "/setenvs": {
    scopes: [],
    fn: commandUpdateUserConfigs,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "批次設定環境變數"
  },
  "/delenv": {
    scopes: [],
    fn: commandDeleteUserConfig,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "刪除環境變數"
  },
  "/clearenv": {
    scopes: [],
    fn: commandClearUserConfig,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "清除所有環境變數"
  },
  "/version": {
    scopes: ["all_private_chats", "all_chat_administrators"],
    fn: commandFetchUpdate,
    description: "檢查更新"
  },
  "/system": {
    scopes: ["all_private_chats", "all_chat_administrators"],
    fn: commandSystem,
    needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"],
    description: "顯示系統狀態"
  },
  "/redo": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandRegenerate,
    description: "重新生成上一則回覆"
  },
  "/getid": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandGetID,
    description: "取得使用者 ID (私聊) 或群組 ID"
  },
  "/getgroupid": {
    scopes: ["all_private_chats", "all_group_chats", "all_chat_administrators"],
    fn: commandGetGroupID,
    description: "取得目前群組 ID"
  }
};

/**
 * 取得所有可用指令列表
 * @returns {Array<{command: string, description: string}>}
 */
export function getAvailableCommands() {
  return Object.entries(commandHandlers).map(([command, config]) => ({
    command,
    description: config.description || '無說明'
  }));
}

/**
 * 檢查指令是否存在
 * @param {string} command - 指令名稱
 * @returns {boolean}
 */
export function isValidCommand(command) {
  return command in commandHandlers;
}

/**
 * 取得指令處理器
 * @param {string} command - 指令名稱
 * @returns {Object|null} 指令處理器配置
 */
export function getCommandHandler(command) {
  return commandHandlers[command] || null;
}

/**
 * 執行指令
 * @param {string} command - 指令名稱
 * @param {Object} message - Telegram 訊息物件
 * @param {string} subcommand - 子指令或參數
 * @param {Object} context - 上下文物件
 * @returns {Promise<any>}
 */
export async function executeCommand(command, message, subcommand, context) {
  const handler = getCommandHandler(command);

  if (!handler) {
    throw new Error(`未知指令: ${command}`);
  }

  // 檢查權限（如果需要）
  if (handler.needAuth) {
    const chatType = context?.SHARE_CONTEXT?.chatType || 'private';
    const roleList = handler.needAuth(chatType);
    if (roleList) {
      const { getChatRoleWithContext } = await import('./telegram.js');
      const speakerId = context?.SHARE_CONTEXT?.speakerId || message?.from?.id;
      const chatRole = await getChatRoleWithContext(context)(speakerId);
      if (chatRole === null || !roleList.includes(chatRole)) {
        throw new Error(`權限不足，需要 ${roleList.join(' 或 ')}`);
      }
    }
  }

  // 執行指令
  return await handler.fn(message, command, subcommand, context);
}

/**
 * Echo 指令（開發模式專用）
 */
export async function commandEcho(message, command, subcommand, context) {
  const { sendMessageToTelegramWithContext } = await import('./telegram.js');
  const { escapeHTML } = await import('../utils/utils.js');
  let msg = "<pre>";
  msg += escapeHTML(JSON.stringify({ message }, null, 2));
  msg += "</pre>";
  context.CURRENT_CHAT_CONTEXT.parse_mode = "HTML";
  return sendMessageToTelegramWithContext(context)(msg);
}

/**
 * 處理指令訊息
 * @param {Object} message - Telegram 訊息物件
 * @param {Object} context - 上下文物件
 * @returns {Promise<Response|null>}
 */
export async function handleCommandMessage(message, context) {
  const { sendMessageToTelegramWithContext, getChatRoleWithContext } = await import('./telegram.js');
  const { ENV, CUSTOM_COMMAND } = await import('../config/env.js');

  // 開發模式下添加 echo 指令
  if (ENV.DEV_MODE) {
    commandHandlers["/echo"] = {
      help: "[DEBUG ONLY] echo message",
      scopes: ["all_private_chats", "all_chat_administrators"],
      fn: commandEcho,
      needAuth: (chatType) => chatType === "private" ? null : ["administrator", "creator"]
    };
  }

  // 處理自訂指令
  if (CUSTOM_COMMAND[message.text]) {
    message.text = CUSTOM_COMMAND[message.text];
  }

  // 遍歷指令處理器
  for (const key in commandHandlers) {
    if (message.text === key || message.text.startsWith(key + " ")) {
      const command = commandHandlers[key];

      // 權限檢查
      try {
        if (command.needAuth) {
          const roleList = command.needAuth(context.SHARE_CONTEXT.chatType);
          if (roleList) {
            const chatRole = await getChatRoleWithContext(context)(context.SHARE_CONTEXT.speakerId);
            if (chatRole === null) {
              return sendMessageToTelegramWithContext(context)("ERROR: Get chat role failed");
            }
            if (!roleList.includes(chatRole)) {
              return sendMessageToTelegramWithContext(context)(`ERROR: Permission denied, need ${roleList.join(" or ")}`);
            }
          }
        }
      } catch (e) {
        return sendMessageToTelegramWithContext(context)(`ERROR: ${e.message}`);
      }

      // 執行指令
      const subcommand = message.text.substring(key.length).trim();
      try {
        return await command.fn(message, key, subcommand, context);
      } catch (e) {
        return sendMessageToTelegramWithContext(context)(`ERROR: ${e.message}`);
      }
    }
  }

  return null;
}

/**
 * 綁定指令到 Telegram
 * @param {string} token - Bot Token
 * @returns {Promise<Object>}
 */
export async function bindCommandForTelegram(token) {
  const { ENV } = await import('../config/env.js');

  const scopeCommandMap = {
    all_private_chats: [],
    all_group_chats: [],
    all_chat_administrators: []
  };

  for (const key of commandSortList) {
    if (ENV.HIDE_COMMAND_BUTTONS.includes(key)) {
      continue;
    }
    // 如果位置服務未啟用，則隱藏 /gps 指令
    if (key === '/gps' && !ENV.ENABLE_LOCATION_SERVICE) {
      continue;
    }

    // 如果家庭表格功能未啟用，隱藏相關指令
    if ((key === '/budget' || key === '/schedule') && ENV.USER_CONFIG.ENABLE_FAMILY_SHEETS !== true) {
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(commandHandlers, key) && commandHandlers[key].scopes) {
      for (const scope of commandHandlers[key].scopes) {
        if (!scopeCommandMap[scope]) {
          scopeCommandMap[scope] = [];
        }
        scopeCommandMap[scope].push(key);
      }
    }
  }

  const result = {};
  for (const scope in scopeCommandMap) {
    result[scope] = await fetch(
      `https://api.telegram.org/bot${token}/setMyCommands`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          commands: scopeCommandMap[scope].map((command) => ({
            command,
            // 優先使用 commandHandlers 中的 description，再使用 I18N，最後用指令名稱
            description: commandHandlers[command]?.description
              || ENV.I18N?.command?.help?.[command.substring(1)]
              || command.substring(1)
          })),
          scope: {
            type: scope
          }
        })
      }
    ).then((res) => res.json());
  }

  return {
    ok: true,
    result,
    debug: {
      ENABLE_LOCATION_SERVICE: ENV.ENABLE_LOCATION_SERVICE,
      GPS_IN_LIST: scopeCommandMap.all_private_chats?.includes('/gps')
    }
  };
}

/**
 * 取得指令文件列表
 * @returns {Array<{command: string, description: string}>}
 */
export function commandsDocument() {
  // 使用同步方式，從已載入的 commandHandlers 取得指令列表
  return Object.keys(commandHandlers).filter(key => {
    // 過濾掉家庭管理相關指令，如果未啟用的話
    if (ENV.USER_CONFIG.ENABLE_FAMILY_SHEETS !== true) {
      if (key === '/budget' || key === '/schedule' ||
        key === '/budgetwrite' || key === '/scheduleadd' || key === '/scheduledelete') {
        return false;
      }
    }
    return true;
  }).map((key) => {
    return {
      command: key,
      description: commandHandlers[key].description || key.substring(1)
    };
  });
}
