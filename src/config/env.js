// 要準備好這幾個 API KEY  分別去這幾個網站註冊free
// https://etlas.io  netlasapiKey DNS查詢
// https://ipinfo.io  infoapiKey IP查詢
// https://opendata.cwa.gov.tw   cwaapiKey臺灣天氣查詢 
// https://financialmodelingprep.com/   FMPapiKey 國際股市查詢

export class UserConfig {
  // -- 非配置屬性 --
  DEFINE_KEYS = [];

  // -- 通用配置 --
  //
  // 舊版 provider 選擇；有有效 LLM Profile 時不使用此欄位
  AI_PROVIDER = "auto";
  // AI圖片提供商: openai (第一順位), auto, gemini, azure, workers
  AI_IMAGE_PROVIDER = "openai";
  // 全局默認初始化消息
  SYSTEM_INIT_MESSAGE = null;
  // 全局默認初始化消息角色
  SYSTEM_INIT_MESSAGE_ROLE = "system";
  // -- Open AI 配置 --
  //
  // OpenAI API Key
  OPENAI_API_KEY = [];
  // OpenAI的模型名稱 (預設使用 chat-latest 動態指向最新模型)
  OPENAI_CHAT_MODEL = "chat-latest";
  // OpenAI API BASE ``
  OPENAI_API_BASE = "https://api.openai.com/v1";
  // OpenAI API Extra Params
  OPENAI_API_EXTRA_PARAMS = {};
  // -- DALLE / OpenAI 相容圖片配置 --
  // 圖片模型名稱 (第一順位預設使用 codex/gpt-image-2)
  DALL_E_MODEL = "codex/gpt-image-2";
  // DALL-E图片尺寸
  DALL_E_IMAGE_SIZE = "1024x1024";
  // DALL-E图片质量
  DALL_E_IMAGE_QUALITY = "standard";
  // DALL-E图片风格
  DALL_E_IMAGE_STYLE = "vivid";
  // GPT-Image-1 的配置 (舊版相容，若未指定則優先遵循 DALL_E_MODEL)
  GPT_IMAGE_MODEL = "";
  // GPT-Image-1 图片尺寸
  GPT_IMAGE_SIZE = "1024x1024";
  // -- 圖片生成專用配置 --
  // 圖片生成專用 API Key (若為空且端點為 llm.glsoft.ai / aiurl 則使用 AIURL_API_KEY；官方端點則使用 OPENAI_API_KEY)
  OPENAI_IMAGE_API_KEY = [];
  // 圖片生成 API BASE (第一順位預設使用 https://llm.glsoft.ai/v1)
  OPENAI_IMAGE_API_BASE = "https://llm.glsoft.ai/v1";
  // -- Gemini 圖片生成配置 --
  // Gemini 圖片生成模型
  GEMINI_IMAGE_MODEL = "gemini-3-pro-image-preview";
  // Gemini 圖片生成 API Key (Google 原生 API Key)
  GEMINI_IMAGE_API_KEY = [];
  // Gemini 圖片生成 API BASE (不再需要，直接使用 Google API)
  GEMINI_IMAGE_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
  // -- AZURE 配置 --
  //
  // Azure API Key
  AZURE_API_KEY = null;
  // Azure Completions API
  // https://RESOURCE_NAME.openai.azure.com/openai/deployments/MODEL_NAME/chat/completions?api-version=VERSION_NAME
  AZURE_COMPLETIONS_API = null;
  // Azure DallE API
  // https://RESOURCE_NAME.openai.azure.com/openai/deployments/MODEL_NAME/images/generations?api-version=VERSION_NAME
  AZURE_DALLE_API = null;
  // -- Workers 配置 --
  //
  // Cloudflare Account ID
  CLOUDFLARE_ACCOUNT_ID = null;
  // Cloudflare Token
  CLOUDFLARE_TOKEN = null;
  // Text Generation Model
  WORKERS_CHAT_MODEL = "@cf/openai/gpt-oss-120b";
  WORKERS_AI_EXTRA_PARAMS = { max_tokens: 4096 };
  // Text-to-Image Model
  WORKERS_IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
  // -- Gemini 配置 --
  //
  // Google Gemini API Key
  GOOGLE_API_KEY = null;
  // Google Gemini API
  GOOGLE_COMPLETIONS_API = "https://generativelanguage.googleapis.com/v1beta/models/";
  // Google Gemini Model
  GOOGLE_COMPLETIONS_MODEL = "gemini-3.5-flash";
  // Google Maps API Key
  GOOGLE_MAPS_API_KEY = null;
  // -- LLM Profiles 配置 --
  // Profile 是聊天模型的唯一選擇來源，並包含 provider、model 與連線設定
  // JSON 格式: {"workers":{"provider":"workers","model":"@cf/openai/gpt-oss-120b","options":{"max_tokens":4096}}}
  LLM_PROFILES = {};
  // 預設使用的 LLM Profile
  DEFAULT_LLM_PROFILE = "";
  // 目前使用的 LLM Profile (使用者可透過 /model 切換)
  CURRENT_LLM_PROFILE = "";
  // 舊版 model 覆蓋欄位，僅保留以讀取既有 KV 設定
  CURRENT_LLM_MODEL = "";

  // -- LLM API Keys (從環境變數讀取) --
  // OpenRouter API Key
  OPENROUTER_API_KEY = null;
  // AIURL / OpenAI-compatible API Key
  AIURL_API_KEY = null;
  // Bedrock API Key (自訂服務)
  BEDROCK_API_KEY = null;
  // Groq API Key
  GROQ_API_KEY = null;
  // 小米 API Key
  XIAOMI_API_KEY = null;

  // -- 語音功能配置 --
  // 語音轉錄 (ASR)
  ENABLE_VOICE_TRANSCRIPTION = false;
  SHOW_TRANSCRIPTION = true;
  ASR_API_KEY = null;
  ASR_API_BASE = "https://api.groq.com/openai/v1";
  ASR_MODEL = "whisper-large-v3";
  ASR_LANGUAGE = "zh";
  // 語音回覆 (TTS)
  ENABLE_VOICE_REPLY = false;
  TTS_API_KEY = null;
  TTS_API_BASE = "https://api.groq.com/openai/v1";
  TTS_MODEL = "canopylabs/orpheus-v1-english";
  TTS_VOICE = "autumn";
  TTS_SPEED = "1.0";
  TTS_FORMAT = "wav";
  // -- Google Sheets / Calendar 整合 --
  ENABLE_FAMILY_SHEETS = false;
  FAMILY_SHEET_ID = null;
  FAMILY_CALENDAR_ID = null;
  GOOGLE_SHEETS_SERVICE_ACCOUNT = null;
  // 使用者時區 (IANA 時區字串，例如 Asia/Taipei)
  USER_TIMEZONE = "Asia/Taipei";
  // -- 排程與通知 --
  ENABLE_SCHEDULED_NOTIFICATIONS = false;
  DAILY_SUMMARY_TIME = 6; // 每日彙總時間 (小時 0-23)
  ENABLE_HOURLY_REMINDER = false;
  FAMILY_GROUP_ID = null;

  // -- 長期記憶功能 --
  ENABLE_LONG_TERM_MEMORY = false; // 開啟長期記憶功能
  MEMORY_STORAGE_MODE = "kv"; // 儲存模式: kv 或 r2（預設 kv）
  MEMORY_AUTO_SAVE = true; // 自動保存記憶（對話結束後自動更新）

  // -- A2A 協作協議與 888a2a-lite Hub --
  A2A_PEERS = {}; // A2A 鄰近節點設定
  A2A_AGENT_NAME = ""; // A2A 代理人名稱 (若未設定則使用 TELEGRAM_BOT_NAME)
  A2A888_HUB_URL = "https://a2a.david888.com"; // 888a2a-lite Hub Base URL
  A2A888_HUB_SHARED_KEY = ""; // 888a2a-lite Hub Pre-shared Key
  A2A888_AGENT_ID = ""; // 註冊於 Hub 的 Agent ID
  A2A888_AGENT_TOKEN = ""; // 註冊於 Hub 的 Agent Token

  // -- 888box 雲端資產管理與儲存 (3-Tier Fallback) --
  BOX_API_BASE = "https://box.david888.com";
  BOX_FALLBACK_BASES = ["https://box.glsoft.ai", "https://box.aiurl.tw"];
  BOX_API_TOKEN = "";
  AUTO_SAVE_TO_BOX = false;

  // -- David888 Wiki 發布服務 --
  WIKI_API_BASE = "https://wiki.david888.com";
  WIKI_DEFAULT_THEME = "claude-canvas";
  WIKI_DEFAULT_WIDTH = "100%";
  WIKI_API_PASSWORD = "";

  // -- 多輪自主工具調用 (ReAct Loop) --
  MAX_REACT_ROUNDS = 10; // 最大自主工具循環輪數 (預設 10 輪)
}

export class Environment {
  // -- 版本数据 --
  //
  // 当前版本
  BUILD_TIMESTAMP = 1723602033;
  // 当前版本 commit id
  BUILD_VERSION = "bf2448f";
  // -- 基础配置 --
  /**
   * @type {I18n | null}
   */
  I18N = null;
  // 多语言支持
  LANGUAGE = "zh-TW";
  // 检查更新的分支
  UPDATE_BRANCH = "master";
  // Chat Complete API Timeout
  CHAT_COMPLETE_API_TIMEOUT = 0;
  // -- Telegram 相关 --
  //
  // Telegram API Domain
  TELEGRAM_API_DOMAIN = "https://api.telegram.org";
  // 允许访问的Telegram Token， 设置时以逗号分隔
  TELEGRAM_AVAILABLE_TOKENS = [];
  // 默认消息模式（全面統一為 Telegram HTML）
  DEFAULT_PARSE_MODE = "HTML";
  // 最小stream模式消息间隔，预设 1000ms 避免触发 Telegram 429 速率限制
  TELEGRAM_MIN_STREAM_INTERVAL = 1000;
  // 图片尺寸偏移 0为第一位，-1为最后一位, 越靠后的图片越大。PS: 图片过大可能导致token消耗过多，或者workers超时或内存不足
  // 默认选择次低质量的图片
  TELEGRAM_PHOTO_SIZE_OFFSET = 1;
  // 向LLM优先传递图片方式：url, base64
  TELEGRAM_IMAGE_TRANSFER_MODE = "url";
  // --  权限相关 --
  //
  // 允许所有人使用
  I_AM_A_GENEROUS_PERSON = false;
  // 白名单
  CHAT_WHITE_LIST = [];
  // 用户配置
  LOCK_USER_CONFIG_KEYS = [
    // 默認為API BASE 防止被替換導致token 泄露
    "OPENAI_API_BASE",
    "GOOGLE_COMPLETIONS_API",
    "AZURE_COMPLETIONS_API",
    "AZURE_DALLE_API",
    "DEFAULT_LLM_PROFILE",
    "LLM_PROFILES",
    "OPENAI_IMAGE_API_BASE",
    "GEMINI_IMAGE_API_BASE",
    "ASR_API_BASE",
    "TTS_API_BASE",
    "BOX_API_BASE",
    "BOX_FALLBACK_BASES",
    "WIKI_API_BASE",
    "GOOGLE_API_BASE",
    "A2A_SECRET",
    "A2A888_HUB_URL",
    "A2A888_HUB_SHARED_KEY",
    "A2A888_AGENT_ID",
    "A2A888_AGENT_TOKEN",
    "INIT_SECRET",
    "TELEGRAM_AVAILABLE_TOKENS",
    "TELEGRAM_BOT_TOKEN",
    "OPENAI_API_KEY",
    "OPENAI_API_KEY2",
    "GOOGLE_API_KEY",
    "OPENROUTER_API_KEY",
    "AIURL_API_KEY",
    "XIAOMI_API_KEY",
    "BEDROCK_API_KEY",
    "GROQ_API_KEY",
    "ASR_API_KEY",
    "TTS_API_KEY",
    "OPENAI_IMAGE_API_KEY",
    "GEMINI_IMAGE_API_KEY",
    "BOX_API_TOKEN",
    "WIKI_API_PASSWORD",
    "GOOGLE_SHEETS_SERVICE_ACCOUNT",
    "CLOUDFLARE_TOKEN",
    "CLOUDFLARE_ACCOUNT_ID",
    "CWA_API_KEY",
    "cwaapiKey"
  ];
  // -- 群组相关 --
  //
  // 允许访问的Telegram Token 对应的Bot Name， 设置时以逗号分隔
  TELEGRAM_BOT_NAME = [];
  // 群组白名单
  CHAT_GROUP_WHITE_LIST = [];
  // 群组机器人开关
  GROUP_CHAT_BOT_ENABLE = true;
  // 群组机器人共享模式,关闭后，一个群组只有一个会话和配置。开启的话群组的每个人都有自己的会话上下文
  GROUP_CHAT_BOT_SHARE_MODE = true;
  // -- 历史记录相关 --
  //
  // 为了避免4096字符限制，将消息删减
  AUTO_TRIM_HISTORY = true;
  // 最大历史记录长度
  MAX_HISTORY_LENGTH = 20;
  // 最大消息长度
  MAX_TOKEN_LENGTH = -1;
  // -- 特性开关 --
  //
  // 隐藏部分命令按钮
  HIDE_COMMAND_BUTTONS = [];
  // 显示快捷回复按钮
  SHOW_REPLY_BUTTON = false;
  // 而外引用消息开关
  EXTRA_MESSAGE_CONTEXT = false;
  // 开启Telegraph图床
  TELEGRAPH_ENABLE = false;
  // 开启位置服务 (Google Maps)
  ENABLE_LOCATION_SERVICE = false;
  // 开启 LLM 指令发现功能
  ENABLE_COMMAND_DISCOVERY = false;
  // 多輪自主工具調用 (ReAct Loop) 最大輪數
  MAX_REACT_ROUNDS = 10;

  // -- 模式开关 --
  //
  // 使用流模式
  STREAM_MODE = true;
  // 安全模式 (暫時禁用以便測試)
  SAFE_MODE = false;
  // 调试模式
  DEBUG_MODE = false;
  // 开发模式
  DEV_MODE = false;
  USER_CONFIG = new UserConfig();
}

export const ENV = new Environment();
export let DATABASE = null;
export let API_GUARD = null;
export let WORKER_ENV = null;
export const CUSTOM_COMMAND = {};
export const CUSTOM_COMMAND_DESCRIPTION = {};
export const CONST = {
  PASSWORD_KEY: "chat_history_password",
  GROUP_TYPES: ["group", "supergroup"]
};

const ENV_TYPES = {
  SYSTEM_INIT_MESSAGE: "string",
  AZURE_API_KEY: "string",
  AZURE_COMPLETIONS_API: "string",
  AZURE_DALLE_API: "string",
  CLOUDFLARE_ACCOUNT_ID: "string",
  CLOUDFLARE_TOKEN: "string",
  GOOGLE_API_KEY: "string",
  GOOGLE_MAPS_API_KEY: "string",
  ENABLE_LOCATION_SERVICE: "boolean",
  ENABLE_COMMAND_DISCOVERY: "boolean",
  MAX_REACT_ROUNDS: "number",
  GPT_IMAGE_MODEL: "string",
  GPT_IMAGE_SIZE: "string",
  OPENAI_IMAGE_API_KEY: "array",
  OPENAI_IMAGE_API_BASE: "string",
  GEMINI_IMAGE_MODEL: "string",
  GEMINI_IMAGE_API_KEY: "array",
  GEMINI_IMAGE_API_BASE: "string",
  LLM_PROFILES: "object",
  DEFAULT_LLM_PROFILE: "string",
  CURRENT_LLM_PROFILE: "string",
  CURRENT_LLM_MODEL: "string",
  OPENROUTER_API_KEY: "string",
  AIURL_API_KEY: "string",
  BEDROCK_API_KEY: "string",
  XIAOMI_API_KEY: "string",
  GROQ_API_KEY: "string",
  WORKERS_AI_EXTRA_PARAMS: "object",
  // 語音轉錄 (ASR) 相關
  ENABLE_VOICE_TRANSCRIPTION: "boolean",
  SHOW_TRANSCRIPTION: "boolean",
  ASR_API_KEY: "string",
  ASR_API_BASE: "string",
  ASR_MODEL: "string",
  ASR_LANGUAGE: "string",
  // 語音回覆 (TTS) 相關
  ENABLE_VOICE_REPLY: "boolean",
  TTS_API_KEY: "string",
  TTS_API_BASE: "string",
  TTS_MODEL: "string",
  TTS_VOICE: "string",
  TTS_SPEED: "string",
  TTS_FORMAT: "string",
  // Google Sheets / Calendar 整合
  ENABLE_FAMILY_SHEETS: "boolean",
  FAMILY_SHEET_ID: "string",
  FAMILY_CALENDAR_ID: "string",
  GOOGLE_SHEETS_SERVICE_ACCOUNT: "string",
  USER_TIMEZONE: "string",
  // 排程與通知
  ENABLE_SCHEDULED_NOTIFICATIONS: "boolean",
  DAILY_SUMMARY_TIME: "number",
  ENABLE_HOURLY_REMINDER: "boolean",
  FAMILY_GROUP_ID: "string",
  A2A_PEERS: "object",
  A2A_AGENT_NAME: "string",
  A2A888_HUB_URL: "string",
  A2A888_HUB_SHARED_KEY: "string",
  A2A888_AGENT_ID: "string",
  A2A888_AGENT_TOKEN: "string",
  // 888box 雲端儲存
  BOX_API_BASE: "string",
  BOX_FALLBACK_BASES: "array",
  BOX_API_TOKEN: "string",
  AUTO_SAVE_TO_BOX: "boolean",
  // David888 Wiki 發布
  WIKI_API_BASE: "string",
  WIKI_DEFAULT_THEME: "string",
  WIKI_DEFAULT_WIDTH: "string",
  WIKI_API_PASSWORD: "string"
};

export const ENV_KEY_MAPPER = {
  CHAT_MODEL: "OPENAI_CHAT_MODEL",
  API_KEY: "OPENAI_API_KEY",
  WORKERS_AI_MODEL: "WORKERS_CHAT_MODEL"
};

function parseArray(raw) {
  if (raw.startsWith("[") && raw.endsWith("]")) {
    try {
      return JSON.parse(raw);
    } catch (e) {
      console.error(e);
    }
  }
  return raw.split(",");
}

export function mergeEnvironment(target, source) {
  const sourceKeys = new Set(Object.keys(source));
  for (const key of Object.keys(target)) {
    if (!sourceKeys.has(key)) {
      continue;
    }
    const t = ENV_TYPES[key] || typeof target[key];
    if (typeof source[key] !== "string") {
      target[key] = source[key];
      continue;
    }
    switch (t) {
      case "number":
        target[key] = parseInt(source[key], 10);
        break;
      case "boolean":
        target[key] = (source[key] || "false") === "true";
        break;
      case "string":
        target[key] = source[key];
        break;
      case "array":
        target[key] = parseArray(source[key]);
        break;
      case "object":
        if (Array.isArray(target[key])) {
          target[key] = parseArray(source[key]);
        } else {
          try {
            target[key] = JSON.parse(source[key]);
          } catch (e) {
            console.error(e);
          }
        }
        break;
      default:
        target[key] = source[key];
        break;
    }
  }
}

export function initEnv(env, i18n) {
  DATABASE = env.DATABASE;
  API_GUARD = env.API_GUARD;
  WORKER_ENV = env;
  const customCommandPrefix = "CUSTOM_COMMAND_";
  const customCommandDescriptionPrefix = "COMMAND_DESCRIPTION_";
  for (const key of Object.keys(env)) {
    if (key.startsWith(customCommandPrefix)) {
      const cmd = key.substring(customCommandPrefix.length);
      CUSTOM_COMMAND["/" + cmd] = env[key];
      CUSTOM_COMMAND_DESCRIPTION["/" + cmd] = env[customCommandDescriptionPrefix + cmd];
    }
  }
  mergeEnvironment(ENV, env);
  mergeEnvironment(ENV.USER_CONFIG, env);
  ENV.USER_CONFIG.DEFINE_KEYS = [];
  {
    ENV.I18N = i18n((ENV.LANGUAGE || "cn").toLowerCase());
    if (env.TELEGRAM_TOKEN && !ENV.TELEGRAM_AVAILABLE_TOKENS.includes(env.TELEGRAM_TOKEN)) {
      if (env.BOT_NAME && ENV.TELEGRAM_AVAILABLE_TOKENS.length === ENV.TELEGRAM_BOT_NAME.length) {
        ENV.TELEGRAM_BOT_NAME.push(env.BOT_NAME);
      }
      ENV.TELEGRAM_AVAILABLE_TOKENS.push(env.TELEGRAM_TOKEN);
    }
    if (env.OPENAI_API_DOMAIN && !ENV.USER_CONFIG.OPENAI_API_BASE) {
      ENV.USER_CONFIG.OPENAI_API_BASE = `${env.OPENAI_API_DOMAIN}/v1`;
    }
    if (env.WORKERS_AI_MODEL && !ENV.USER_CONFIG.WORKERS_CHAT_MODEL) {
      ENV.USER_CONFIG.WORKERS_CHAT_MODEL = env.WORKERS_AI_MODEL;
    }
    if (env.API_KEY && ENV.USER_CONFIG.OPENAI_API_KEY.length === 0) {
      ENV.USER_CONFIG.OPENAI_API_KEY = env.API_KEY.split(",");
    }
    if (env.CHAT_MODEL && !ENV.USER_CONFIG.OPENAI_CHAT_MODEL) {
      ENV.USER_CONFIG.OPENAI_CHAT_MODEL = env.CHAT_MODEL;
    }
    if (!ENV.USER_CONFIG.SYSTEM_INIT_MESSAGE) {
      ENV.USER_CONFIG.SYSTEM_INIT_MESSAGE = ENV.I18N?.env?.system_init_message || "You are a helpful assistant";
    }
  }
}

export let EXECUTION_CTX = null;
export function setExecutionContext(ctx) {
  EXECUTION_CTX = ctx;
}
