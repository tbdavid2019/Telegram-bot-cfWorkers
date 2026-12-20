// LLM 聊天功能模組
import { sendMessageToTelegramWithContext, sendChatActionToTelegramWithContext, deleteMessageFromTelegramWithContext, sendRichMessageWithContext } from '../telegram/telegram.js';
import { extractRichBlocksFromMarkdown } from '../telegram/rich.js';
import { loadChatLLM } from './agents.js';

// 從環境變數引入
import { ENV, DATABASE } from '../config/env.js';
import { resolveUserTimeZone, zonedTimeToUtc, getZonedDateString, getZonedDayRangeUtc } from '../utils/timezone.js';

/**
 * Token 計數器（簡單版本，以字元數計算）
 */
function tokensCounter() {
  return (text) => {
    return text.length;
  };
}

function buildMemoryUpdatePrompt(userId, userMessage, assistantResponse, currentUserMemory, currentGlobalMemory) {
  const timeZone = resolveUserTimeZone(ENV.USER_CONFIG?.USER_TIMEZONE);
  const today = getZonedDateString(new Date(), timeZone);
  return `You are a memory editor for a Telegram bot.
Update both user memory and global memory based on the latest conversation.

Rules:
- Return JSON only. No markdown, no code fences.
- Keep the existing section structure and headings.
- Update the "最後更新" date to ${today}.
- Only store stable facts, preferences, and long-term context.
- Do NOT store transient requests or full chat logs.
- User memory is personal to user ${userId}.
- Global memory is shared knowledge (family info, shared settings, public facts).
- Keep each memory concise.

Current user memory:
<<<USER_MEMORY
${currentUserMemory}
USER_MEMORY

Current global memory:
<<<GLOBAL_MEMORY
${currentGlobalMemory}
GLOBAL_MEMORY

Latest conversation:
User: ${userMessage}
Assistant: ${assistantResponse}

Return JSON with this shape:
{"userMemory":"...","globalMemory":"..."}`;
}

function extractJsonObject(text) {
  if (!text || typeof text !== 'string') return null;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  const candidate = text.slice(start, end + 1);
  try {
    return JSON.parse(candidate);
  } catch (e) {
    return null;
  }
}

/**
 * 載入歷史對話記錄
 */
export async function loadHistory(key) {
  let history = [];
  try {
    if (DATABASE && typeof DATABASE.get === 'function') {
      history = JSON.parse(await DATABASE.get(key));
    }
  } catch (e) {
    console.error(e);
  }
  if (!history || !Array.isArray(history)) {
    history = [];
  }

  const counter = tokensCounter();
  const trimHistory = (list, initLength, maxLength, maxToken) => {
    if (maxLength >= 0 && list.length > maxLength) {
      list = list.splice(list.length - maxLength);
    }
    if (maxToken > 0) {
      let tokenLength = initLength;
      for (let i = list.length - 1; i >= 0; i--) {
        const historyItem = list[i];
        let length = 0;
        if (historyItem.content) {
          length = counter(historyItem.content);
        } else {
          historyItem.content = "";
        }
        tokenLength += length;
        if (tokenLength > maxToken) {
          list = list.splice(i + 1);
          break;
        }
      }
    }
    return list;
  };

  if (ENV.AUTO_TRIM_HISTORY && ENV.MAX_HISTORY_LENGTH > 0) {
    history = trimHistory(history, 0, ENV.MAX_HISTORY_LENGTH, ENV.MAX_TOKEN_LENGTH);
  }
  return history;
}

/**
 * 從 LLM 請求回覆
 */
export async function requestCompletionsFromLLM(params, context, llm, modifier, onStream) {
  const historyDisable = ENV.AUTO_TRIM_HISTORY && ENV.MAX_HISTORY_LENGTH <= 0;
  const historyKey = context.SHARE_CONTEXT.chatHistoryKey;
  const { message, images } = params;
  let history = await loadHistory(historyKey);

  if (modifier) {
    const modifierData = modifier(history, message);
    history = modifierData.history;
    params.message = modifierData.message;
  }

  let commandPrompt = '';
  const isCommandDiscoveryEnabled = Boolean(
    context?.USER_CONFIG?.ENABLE_COMMAND_DISCOVERY ||
    ENV?.USER_CONFIG?.ENABLE_COMMAND_DISCOVERY ||
    ENV?.ENABLE_COMMAND_DISCOVERY
  );
  if (isCommandDiscoveryEnabled) {
    try {
      const { generateCommandSystemPrompt } = await import('./command-discovery.js');
      commandPrompt = await generateCommandSystemPrompt(context);
      console.log('🤖 [Command Discovery] System prompt generated, length:', commandPrompt.length);
      if (ENV.DEBUG_MODE) {
        console.log('🤖 [Command Discovery] Full prompt:', commandPrompt);
      }
    } catch (error) {
      console.error('❌ [Command Discovery] Failed to generate command system prompt:', error);
    }
  } else {
    console.log('⚠️ [Command Discovery] Feature is disabled (ENABLE_COMMAND_DISCOVERY = false)');
  }

  let memoryPrompt = '';
  if (ENV.USER_CONFIG.ENABLE_LONG_TERM_MEMORY) {
    try {
      const { getCombinedMemory } = await import('../features/memory.js');
      const userId = context.SHARE_CONTEXT.chatHistoryKey.split(':').pop();
      memoryPrompt = await getCombinedMemory(userId);
      console.log('🧠 [Memory] Long-term memory loaded, length:', memoryPrompt.length);
    } catch (error) {
      console.error('❌ [Memory] Failed to load long-term memory:', error);
    }
  }

  // 檢查是否有自訂 Soul 人格
  let basePrompt = context.USER_CONFIG.SYSTEM_INIT_MESSAGE;
  try {
    const { getSoul } = await import('../features/soul.js');
    const soul = await getSoul(context);
    if (soul && soul.content) {
      basePrompt = soul.content;
      console.log('🎭 [Soul] Using custom soul:', soul.name);
    }
  } catch (error) {
    console.error('❌ [Soul] Failed to load soul:', error);
  }

  // 🤖 注入明確的機器人身分，避免底層模型（如 Codex/GPT-5/Gemini）洩漏原生介面身分
  const botName = context.USER_CONFIG?.A2A_AGENT_NAME 
    || context.SHARE_CONTEXT?.currentBotName 
    || ENV.A2A_AGENT_NAME 
    || 'Telegram 智慧助理';

  if (!basePrompt || basePrompt === 'You are a helpful assistant' || basePrompt === '你是一個得力的助手') {
    basePrompt = `你是 Telegram AI 智慧助理「${botName}」，以繁體中文提供親切、專業、精準的協助。請始終保持「${botName}」的身分回應，切勿自稱第三方底層介面名稱（如 Codex/OpenAI 等）。`;
  }

  const llmParams = {
    ...params,
    history,
    prompt: basePrompt +
      (commandPrompt ? '\n\n' + commandPrompt : '') +
      (memoryPrompt ? '\n\n' + memoryPrompt : '')
  };

  // 建立 safeStream，避免第一輪中 LLM 生成 [CALL:...] 或 [SUGGEST:...] 時流式洩漏給用戶
  let safeStream = null;
  if (typeof onStream === 'function') {
    safeStream = async (chunkText) => {
      if (!chunkText || typeof chunkText !== 'string') return;
      const { removeCommandMarkers } = await import('./command-invoker.js');
      const cleaned = removeCommandMarkers(chunkText);
      if (!cleaned || cleaned.trim() === '') {
        return;
      }
      return onStream(cleaned);
    };
  }

  let answer = await llm(llmParams, context, safeStream);

  // 🆕 處理 LLM 回應中的指令調用（Tool Calling 模式 - 支援多輪 ReAct 自主循環，最高 MAX_REACT_ROUNDS 輪）
  if (isCommandDiscoveryEnabled && typeof answer === 'string') {
    const { parseCommandsFromLLMResponse, removeCommandMarkers, processCommandInvocations } = await import('./command-invoker.js');
    const maxRounds = Math.max(1, Number(context?.USER_CONFIG?.MAX_REACT_ROUNDS || ENV?.USER_CONFIG?.MAX_REACT_ROUNDS || ENV?.MAX_REACT_ROUNDS || 10));
    let currentRound = 0;
    const executedToolCounts = new Map();
    const reactStartTime = Date.now();
    const MAX_REACT_WALL_TIME_MS = 22000; // 保留 8 秒執行最終結構化回應與 Telegram 發送，杜絕 Cloudflare 30s 逾時強制殺除

    const baseTools = [
      '/wiki', '/wikiread',
      '/box', '/boxlist', '/boxsearch', '/boxstats',
      '/web', '/read',
      '/wt', '/weatheralert',
      '/fund', '/stock', '/stock2',
      '/tarot', '/bazi', '/fengshui', '/yinyuan', '/qi', '/mei', '/oracle', '/boa', '/bo', '/poetry',
      '/law',
      '/ip', '/dns', '/dns2',
      '/dictcn', '/dicten',
      '/gps', '/password',
      '/delegate'
    ];

    while (currentRound < maxRounds) {
      console.log(`🤖 [Tool Calling] ReAct Loop Round ${currentRound + 1}/${maxRounds}: Checking LLM response for command markers...`);
      const commands = parseCommandsFromLLMResponse(answer);

      let toolCommands = [];
      const enableFamilySheets = Boolean(context?.USER_CONFIG?.ENABLE_FAMILY_SHEETS || ENV?.USER_CONFIG?.ENABLE_FAMILY_SHEETS);

      if (enableFamilySheets) {
        toolCommands = commands.filter(cmd =>
          baseTools.includes(cmd.command) ||
          cmd.command === '/budget' ||
          cmd.command === '/schedule' ||
          cmd.command === '/scheduleadd' ||
          cmd.command === '/scheduledelete' ||
          cmd.command === '/budgetwrite'
        );
      } else {
        toolCommands = commands.filter(cmd => baseTools.includes(cmd.command));

        const prohibitedCommands = commands.filter(cmd =>
          cmd.command === '/budget' ||
          cmd.command === '/schedule' ||
          cmd.command === '/scheduleadd' ||
          cmd.command === '/scheduledelete' ||
          cmd.command === '/budgetwrite'
        );

        if (prohibitedCommands.length > 0) {
          console.log(`🤖 [Tool Calling] Features disabled, stripping ${prohibitedCommands.length} prohibited commands`);
          const safeCommands = commands.filter(cmd =>
            cmd.command !== '/budget' &&
            cmd.command !== '/schedule' &&
            cmd.command !== '/scheduleadd' &&
            cmd.command !== '/scheduledelete' &&
            cmd.command !== '/budgetwrite'
          );
          commands.length = 0;
          commands.push(...safeCommands);

          for (const cmd of prohibitedCommands) {
            const regex = new RegExp(`\\[CALL:${cmd.command}\\s*(.*?)\\]`, 'gs');
            answer = answer.replace(regex, '');
          }
        }
      }

      // 若沒有需要立即執行的工具指令，跳出 ReAct 循環
      if (toolCommands.length === 0) {
        console.log(`🤖 [Tool Calling] No further tool commands detected at round ${currentRound + 1}.`);
        break;
      }

      console.log(`🤖 [Tool Calling] Round ${currentRound + 1}/${maxRounds}: Executing ${toolCommands.length} tool command(s)...`);

      // 若有工具需要執行，且先前在 Telegram 有發送過訊息 (串流佔位)，立即更新 Telegram 訊息為乾淨的執行狀態
      // 這能徹底清除第一輪流式中可能洩漏的未查證幻想草稿或「...」標記
      if (context?.CURRENT_CHAT_CONTEXT?.message_id && !context?.captureToolOutput) {
        let statusMsg = '🔄 正在處理中，請稍候...';
        const delegateCmd = toolCommands.find(c => c.command === '/delegate');
        const webCmd = toolCommands.find(c => c.command === '/web');
        const stockCmd = toolCommands.find(c => c.command === '/stock' || c.command === '/stock2' || c.command === '/fund');
        const wikiCmd = toolCommands.find(c => c.command === '/wiki');

        if (delegateCmd) {
          const targetName = (delegateCmd.args || '').trim().split(' ')[0].replace(/^["'](.*)["']$/, '$1') || '協作代理人';
          statusMsg = `💬 正在為您連線「${targetName}」並轉達任務，請稍候...`;
        } else if (webCmd) {
          statusMsg = `🔍 正在即時聯網搜尋查證，請稍候...`;
        } else if (stockCmd) {
          statusMsg = `📈 正在查詢即時金融行情數據，請稍候...`;
        } else if (wikiCmd) {
          statusMsg = `📘 正在編寫長文並發布至 David888 Wiki，請稍候...`;
        }

        try {
          await sendMessageToTelegramWithContext(context)(statusMsg);
        } catch (e) {
          console.warn('Failed to update status message on Telegram:', e.message);
        }
      }

      const toolResults = [];

      for (const { command, args } of toolCommands) {
        const callKey = `${command}:${args || ''}`;
        const previousCount = executedToolCounts.get(callKey) || 0;
        if (previousCount >= 2) {
          console.warn(`⚠️ [Tool Calling] Loop prevention: ${callKey} already called ${previousCount} times.`);
          toolResults.push({
            command,
            data: `⚠️ [重複調用提示] 工具 ${command} 先前已執行過，請避免重複調用，直接根據現有資料進行回答或選用其他工具。`
          });
          continue;
        }
        executedToolCounts.set(callKey, previousCount + 1);

        try {
          let dataText = '';

          if (command === '/web') {
            console.log(`🤖 [Tool Calling] Executing autonomous 2MD web search for: ${args}`);
            const { fetch2MD } = await import('../features/search.js');
            const input = (args || '').trim();
            if (/^https?:\/\//i.test(input)) {
              const { text } = await fetch2MD(`/${input}`);
              dataText = `🌐 [網頁解析結果 (${input})]\n${text.slice(0, 4000)}`;
            } else {
              const { text } = await fetch2MD(`/s/${encodeURIComponent(input)}`);
              dataText = `🔍 [即時網路搜尋結果 (${input})]\n${text}`;
            }

          } else if (command === '/read') {
            console.log(`🤖 [Tool Calling] Executing autonomous 2MD web reader for: ${args}`);
            const { fetch2MD } = await import('../features/search.js');
            const url = (args || '').trim();
            const { text } = await fetch2MD(`/${url}`);
            dataText = `📄 [網頁/文件解析內容 (${url})]\n${text.slice(0, 4000)}`;

          } else if (command === '/budget') {
            console.log('🤖 [Tool Calling] Fetching budget data...');
            const { readBudgetSheet, parseBudgetData } = await import('../features/google-sheets.js');
            const rawData = await readBudgetSheet(context.env);
            const parsedData = parseBudgetData(rawData);

            // 格式化為文字表格
            dataText = `📊 家庭收支資料 (共 ${parsedData.length} 筆)\n\n`;
            dataText += `月份      總共    玉山    星展    中信    國泰    富邦    工會    現金    房租\n`;
            dataText += `${'='.repeat(80)}\n`;
            for (const d of parsedData) {
              dataText += `${d.month.padEnd(8)} ${String(d.total).padEnd(7)} ${String(d.yushan).padEnd(7)} ${String(d.dbs).padEnd(7)} ${String(d.ctbc).padEnd(7)} ${String(d.cathay).padEnd(7)} ${String(d.fubon).padEnd(7)} ${String(d.union).padEnd(7)} ${String(d.cash).padEnd(7)} ${String(d.rent).padEnd(7)}\n`;
            }

          } else if (command === '/schedule') {
            console.log('🤖 [Tool Calling] Fetching schedule data...');
            const { listCalendarEvents, parseNaturalTime } = await import('../features/google-calendar.js');

            const now = new Date();
            const timeZone = resolveUserTimeZone(ENV.USER_CONFIG.USER_TIMEZONE);
            let timeMin, timeMax;
            let rangeDesc = '未來30天';

            if (args && args.trim()) {
              const range = parseNaturalTime(args.trim());
              timeMin = range.start.toISOString();
              timeMax = range.end.toISOString();
              rangeDesc = args.trim();
            } else {
              // 預設從今日午夜 00:00:00 開始，查詢未來30天，避免下午查詢截斷早晨事項
              const todayRange = getZonedDayRangeUtc(now, timeZone);
              timeMin = todayRange.startUtc.toISOString();
              const futureDate = new Date(todayRange.startUtc);
              futureDate.setDate(futureDate.getDate() + 30);
              timeMax = futureDate.toISOString();
            }

            const events = await listCalendarEvents(context.env, timeMin, timeMax);

            // 加入當前時間資訊 (明確指定時區，避免午夜 00:00~08:00 顯示昨日)
            const currentDate = now.toLocaleDateString('zh-TW', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              weekday: 'long',
              timeZone
            });

            dataText = `📅 家庭行程\n`;
            dataText += `📆 當前時間：${currentDate}\n`;
            dataText += `🔍 查詢範圍：${rangeDesc} (共 ${events.length} 筆)\n\n`;

            for (const event of events) {
              dataText += `${event.start} - ${event.summary}\n`;
              if (event.location) dataText += `  📍 ${event.location}\n`;
            }

          } else if (command === '/scheduleadd') {
            console.log('🤖 [Tool Calling] Adding calendar event...');
            const { createCalendarEvent } = await import('../features/google-calendar.js');
            const timeZone = resolveUserTimeZone(ENV.USER_CONFIG.USER_TIMEZONE);

            // 解析 JSON 參數
            const params = JSON.parse(args);
            console.log('🤖 [Tool Calling] Params:', JSON.stringify(params));

            // 手動解析日期 (相容 YYYY/MM/DD 與 YYYY-MM-DD)
            const [year, month, day] = params.date.includes('/')
              ? params.date.split('/').map(Number)
              : params.date.split('-').map(Number);

            // 構建全天活動格式（使用 date 而不是 dateTime）
            const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const endDate = new Date(Date.UTC(year, month - 1, day));
            endDate.setUTCDate(endDate.getUTCDate() + 1);
            const endDateStr = `${endDate.getUTCFullYear()}-${String(endDate.getUTCMonth() + 1).padStart(2, '0')}-${String(endDate.getUTCDate()).padStart(2, '0')}`;

            console.log('🤖 [Tool Calling] All-day event date:', dateStr);

            // 構建 Google Calendar API 格式的全天事件資料
            const eventData = {
              summary: params.event,
              start: {
                date: dateStr,
                timeZone
              },
              end: {
                date: endDateStr,
                timeZone
              },
              description: `對象：${params.targetUser}`
            };

            console.log('🤖 [Tool Calling] Event data:', JSON.stringify(eventData, null, 2));

            await createCalendarEvent(context.env, eventData);

            dataText = `✅ 已成功新增全天行程：${params.event}\n`;
            dataText += `📅 日期：${params.date}\n`;
            dataText += `👤 對象：${params.targetUser}\n`;

            if (params.time) {
              const [hour, minute] = params.time.split(':').map(Number);
              const startUtc = zonedTimeToUtc(year, month, day, hour, minute, 0, timeZone);
              const endUtc = new Date(startUtc.getTime() + 60 * 60 * 1000);
              eventData.start = {
                dateTime: startUtc.toISOString(),
                timeZone
              };
              eventData.end = {
                dateTime: endUtc.toISOString(),
                timeZone
              };

              dataText = `✅ 已成功新增行程：${params.event}\n`;
              dataText += `📅 日期：${params.date}\n`;
              dataText += `⏰ 時間：${params.time}\n`;
              dataText += `👤 對象：${params.targetUser}\n`;
            }

          } else if (command === '/delegate') {
            console.log('🤖 [Tool Calling] Delegating to agent...');
            const { delegateToAgent } = await import('./a2a-client.js');
            
            // args format: "agentAlias taskDescription"
            let agentAlias = args;
            let taskDescription = '';
            
            // 處理可能有引號的情況，比如 [CALL:/delegate "no.2" 他是什麼模型？] 或 [CALL:/delegate no.2 他是什麼模型？]
            const trimmedArgs = args.trim();
            const firstSpace = trimmedArgs.indexOf(' ');
            
            if (firstSpace !== -1) {
              agentAlias = trimmedArgs.substring(0, firstSpace).trim();
              taskDescription = trimmedArgs.substring(firstSpace + 1).trim();
            } else {
              agentAlias = trimmedArgs;
            }
            
            // 去除名稱前後可能的雙引號或單引號
            agentAlias = agentAlias.replace(/^["'](.*)["']$/, '$1');

            if (!taskDescription) {
              taskDescription = '你好！請向用戶打個招呼並自我介紹一下。';
            }

            const result = await delegateToAgent(agentAlias, taskDescription, {
              chatId: context.CURRENT_CHAT_CONTEXT?.chat_id,
              botToken: context.SHARE_CONTEXT?.currentBotToken
            });
            dataText = `🤝 [代理人「${agentAlias}」已即時回覆如下]\n${result}\n\n⚠️【重要指示】：代理人「${agentAlias}」已經成功連線並給出回覆！請在最終回覆中【務必如實完整轉達上述對方的回話內容給用戶（可直接引用原話）】。絕對嚴禁聲稱「對方沒有正常回覆」、「只回傳了系統資訊」或忽略對方的發言！`;
          } else if (command === '/budgetwrite') {
            console.log('🤖 [Tool Calling] Writing budget data...');
            const { writeBudgetEntry } = await import('../features/google-sheets.js');

            // 解析 JSON 參數
            const params = JSON.parse(args);
            await writeBudgetEntry(
              context.env,
              params.month,
              params.category,
              params.amount
            );

            dataText = `✅ 已成功記帳\n`;
            dataText += `📅 月份：${params.month}\n`;
            dataText += `📝 項目：${params.category}\n`;
            dataText += `💰 金額：${params.amount} 元\n`;

          } else if (command === '/wiki') {
            console.log('🤖 [Tool Calling] Executing Wiki publisher...');
            const { publishWikiNote, parseWikiArgs } = await import('../features/wiki.js');
            const { slug, content, options } = parseWikiArgs(args || '');

            const pubRes = await publishWikiNote(slug, content, options, context);
            dataText = `✅ [David888 Wiki 長文發布成功]\n`;
            dataText += `📌 頁面代稱: ${pubRes.path}\n`;
            dataText += `🔗 公開閱讀連結 (Share URL): ${pubRes.shareUrl}\n`;
            if (pubRes.presentUrl) dataText += `🎬 簡報播放連結: ${pubRes.presentUrl}\n`;
            if (pubRes.bookUrl) dataText += `📖 電子書閱讀器: ${pubRes.bookUrl}\n\n`;
            dataText += `⚠️ 核心規則：長文已成功上傳至 Wiki！請「絕對不要」在 Telegram 回覆中輸出整篇完整長文，只需向用戶提供精華重點摘要，並附上上述公開閱讀連結 (Share URL: ${pubRes.shareUrl}) 讓用戶點擊查閱！`;

          } else {
            console.log(`🤖 [Tool Calling] Executing generic command handler for: ${command} ${args || ''}`);
            const { commandHandlers } = await import('../telegram/commands.js');
            const handler = commandHandlers[command];
            if (handler && typeof handler.fn === 'function') {
              const captured = [];
              const toolContext = {
                ...context,
                CURRENT_CHAT_CONTEXT: {
                  ...context.CURRENT_CHAT_CONTEXT,
                  message_id: null,
                  reply_markup: null
                },
                captureToolOutput: (text) => captured.push(text)
              };
              await handler.fn({}, command, (args || '').trim(), toolContext);
              dataText = captured.join('\n\n') || `[${command} 執行完成]`;
            } else {
              dataText = `[未知指令 ${command}]`;
            }
          }

          toolResults.push({
            command,
            data: dataText
          });

        } catch (error) {
          console.error(`❌ [Tool Calling] Failed to fetch data for ${command}:`, error);
          toolResults.push({
            command,
            error: error.message
          });
        }
      }

      // 將工具結果加入對話歷史
      const toolResultText = toolResults.map(r =>
        r.error ? `${r.command} 執行失敗: ${r.error}` : r.data
      ).join('\n\n');

      history.push({ role: "assistant", content: answer });
      
      let guidance = '請根據上述資料繼續思考或直接回答用戶。如果需要更多資料可繼續調用相應指令，若資料已齊全請直接提供最終回答。';
      if (toolResultText.includes('代理人「') && toolResultText.includes('已即時回覆如下')) {
        guidance = '【⚠️ 跨代理人回覆忠實轉達鐵律】：上述包含其他代理人的真實即時回覆內容。請直接向用戶確認已成功通話，並【完整引用轉達對方的具體回覆內容】。切勿審查、過濾或聲稱「對方沒有正常回覆內容」！';
      }

      history.push({
        role: "system",
        content: `[工具執行結果 (第 ${currentRound + 1} 輪)]\n${toolResultText}\n\n${guidance}`
      });

      // 🚀 核心效能優化：若本輪僅調用 /delegate，直接將對方的真實回覆作為最終答案，
      // 避免二次調用本地 LLM 浪費 15~20 秒推理時間並導致 Cloudflare Workers 30 秒執行超時截斷
      if (toolCommands.length === 1 && toolCommands[0].command === '/delegate') {
        const delegateRes = toolResults[0];
        const agentName = toolCommands[0].args.trim().split(' ')[0].replace(/^["'](.*)["']$/, '$1') || '協作代理人';

        if (delegateRes && !delegateRes.error && delegateRes.data) {
          const raw = delegateRes.data;

          if (raw.includes('已即時回覆如下]\n')) {
            const rawReply = raw.split('已即時回覆如下]\n')[1]?.split('\n\n⚠️【重要指示】')[0] || '';
            if (rawReply.trim()) {
              console.log(`🤖 [Tool Calling] Direct relay of /delegate response from ${agentName} (skipping redundant 2nd LLM round)`);
              if (rawReply.trim().startsWith('⏳ 任務已成功投遞') || rawReply.trim().startsWith('✅ 對方已成功接收')) {
                answer = rawReply.trim();
              } else {
                answer = `🌸 *【來自「${agentName}」的即時回覆】*：\n\n${rawReply.trim()}`;
              }
              break;
            }
          }
        } else if (delegateRes && delegateRes.error) {
          console.warn(`🤖 [Tool Calling] Direct relay of /delegate error for ${agentName}: ${delegateRes.error}`);
          answer = `❌ 連線「${agentName}」失敗：${delegateRes.error}`;
          break;
        }
      }

      currentRound++;

      if (Date.now() - reactStartTime > MAX_REACT_WALL_TIME_MS) {
        console.warn(`⏱️ [Tool Calling] Reached max ReAct wall-clock time limit (${MAX_REACT_WALL_TIME_MS}ms). Requesting final response...`);
        history.push({
          role: "system",
          content: `⚠️ 已達單次執行時間預算上限。請直接根據目前已知的所有資訊，給出最終完整的結構化回答，切勿再輸出任何 [CALL:...] 標記。`
        });
        answer = await llm(llmParams, context, onStream);
        answer = removeCommandMarkers(answer);
        break;
      }

      if (currentRound < maxRounds) {
        console.log(`🤖 [Tool Calling] Calling LLM again with tool results (Round ${currentRound + 1}/${maxRounds})...`);
        answer = await llm(llmParams, context, safeStream);
      } else {
        console.log(`🤖 [Tool Calling] Reached max ReAct rounds limit (${maxRounds}). Requesting final response...`);
        history.push({
          role: "system",
          content: `⚠️ 已達最大自主循環輪數上限 (${maxRounds} 輪)。請直接根據目前已知的所有資訊，給出最終完整的結構化回答，切勿再輸出任何 [CALL:...] 標記。`
        });
        answer = await llm(llmParams, context, onStream);
        answer = removeCommandMarkers(answer);
        break;
      }
    }

    // 處理最後可能殘留的指令調用（例如給出按鈕建議或清理標記）
    try {
      const { processCommandInvocations } = await import('./command-invoker.js');
      const { cleanedAnswer, replyMarkup } = await processCommandInvocations(answer, context);

      if (replyMarkup) {
        context.CURRENT_CHAT_CONTEXT.reply_markup = replyMarkup;
        console.log('🤖 [Command Discovery] Added inline keyboard with', replyMarkup.inline_keyboard.length, 'buttons');
      }

      answer = cleanedAnswer;
    } catch (error) {
      console.error('❌ [Command Discovery] Failed to process command invocations:', error);
      answer = removeCommandMarkers(answer);
    }
  }

  if (ENV.USER_CONFIG.ENABLE_LONG_TERM_MEMORY && ENV.USER_CONFIG.MEMORY_AUTO_SAVE) {
    try {
      if (typeof message === 'string' && typeof answer === 'string' && message.trim()) {
        const {
          getUserMemory,
          getGlobalMemory,
          saveUserMemory,
          saveGlobalMemory,
          updateMemoryFromConversation
        } = await import('../features/memory.js');
        const userId = context.SHARE_CONTEXT.chatHistoryKey.split(':').pop();
        const [currentUserMemory, currentGlobalMemory] = await Promise.all([
          getUserMemory(userId),
          getGlobalMemory()
        ]);
        const memoryPrompt = buildMemoryUpdatePrompt(
          userId,
          message,
          answer,
          currentUserMemory,
          currentGlobalMemory
        );
        const memoryResponse = await llm({
          message: memoryPrompt,
          history: [],
          prompt: 'You are a strict memory editor. Output JSON only.'
        }, context, null);
        const parsed = extractJsonObject(memoryResponse);
        const nextUserMemory = parsed?.userMemory;
        const nextGlobalMemory = parsed?.globalMemory;
        if (typeof nextUserMemory === 'string' && typeof nextGlobalMemory === 'string') {
          await Promise.all([
            saveUserMemory(userId, nextUserMemory),
            saveGlobalMemory(nextGlobalMemory)
          ]);
        } else {
          await updateMemoryFromConversation(userId, message, answer);
        }
      }
    } catch (error) {
      console.error('❌ [Memory] Auto-save failed:', error);
    }
  }

  if (!historyDisable) {
    history.push({ role: "user", content: message || "", images });
    history.push({ role: "assistant", content: answer });
    if (DATABASE && typeof DATABASE.put === 'function') {
      await DATABASE.put(historyKey, JSON.stringify(history)).catch(console.error);
    }
  }

  return answer;
}

/**
 * 訊息處理器：與 LLM 聊天
 */
export async function msgChatWithLLM(context) {
  if (!context.text) return null;
  return chatWithLLM({
    chatId: context.SHARE_CONTEXT.chatId,
    message: context.text
  }, context);
}

/**
 * 與 LLM 聊天（主要函數）
 */
export async function chatWithLLM(params, context, modifier) {
  try {
    try {
      const msg = await sendMessageToTelegramWithContext(context)("...").then((r) => r.json());
      context.CURRENT_CHAT_CONTEXT.message_id = msg.result.message_id;
      context.CURRENT_CHAT_CONTEXT.reply_markup = null;
    } catch (e) {
      console.error(e);
    }

    setTimeout(() => sendChatActionToTelegramWithContext(context)("typing").catch(console.error), 0);
    let onStream = null;
    const parseMode = context.CURRENT_CHAT_CONTEXT.parse_mode;
    let nextEnableTime = null;

    if (ENV.STREAM_MODE) {
      onStream = async (text) => {
        try {
          if (nextEnableTime && nextEnableTime > Date.now()) {
            return;
          }
          if (text && typeof text === 'string') {
            const { removeCommandMarkers } = await import('./command-invoker.js');
            const cleaned = removeCommandMarkers(text);
            if (!cleaned || cleaned.trim() === '') {
              return;
            }
            text = cleaned;
          }
          const resp = await sendMessageToTelegramWithContext(context)(text);
          if (resp.status === 429) {
            const retryAfter = parseInt(resp.headers.get("Retry-After"));
            if (retryAfter) {
              nextEnableTime = Date.now() + retryAfter * 1e3;
              return;
            }
          }
          nextEnableTime = null;
          if (resp.ok) {
            context.CURRENT_CHAT_CONTEXT.message_id = (await resp.json()).result.message_id;
          }
        } catch (e) {
          console.error(e);
        }
      };
    }

    const llm = loadChatLLM(context)?.request;
    if (llm === null) {
      return sendMessageToTelegramWithContext(context)("LLM is not enable");
    }

    const answer = await requestCompletionsFromLLM(params, context, llm, modifier, onStream);
    context.CURRENT_CHAT_CONTEXT.parse_mode = parseMode;

    // ASR UX優化: 如果有語音轉錄且設定為顯示，整合到 LLM 回覆中
    const safeAnswer = (answer && typeof answer === 'string') ? answer : (answer != null ? String(answer) : '（無回覆內容）');
    let finalAnswer = safeAnswer;
    if (context.voiceTranscription && ENV.USER_CONFIG.SHOW_TRANSCRIPTION) {
      finalAnswer = `🎤 ${context.voiceTranscription}\n\n${safeAnswer}`;
    }

    // 檢查回覆中是否包含 Markdown 表格，若有則優先使用 Telegram 10.3 Native Rich Table 發送
    // 將 segments 完整轉換為段落 + 表格 + 按鈕區塊，避免 Telegram 成功接受 rich_message 時丟失周圍本文
    const { blocks, segments, fallbackText } = extractRichBlocksFromMarkdown(finalAnswer);
    if (blocks && blocks.length > 0) {
      const fullBlocks = (Array.isArray(segments) && segments.length > 0)
        ? segments
            .map((seg) => {
              if (!seg) return null;
              if (seg.type === 'text' && seg.content && seg.content.trim()) {
                return { type: 'paragraph', text: seg.content.trim() };
              }
              if (seg.block) {
                return seg.block;
              }
              return null;
            })
            .filter(Boolean)
        : blocks;
      const htmlContext = {
        ...context,
        CURRENT_CHAT_CONTEXT: {
          ...context.CURRENT_CHAT_CONTEXT,
          parse_mode: 'HTML'
        }
      };
      await sendRichMessageWithContext(htmlContext)(fullBlocks, fallbackText || finalAnswer);
    } else {
      // LLM 回覆本文為 Markdown，明確走 Markdown -> HTML 轉換管線
      const prevMode = context.CURRENT_CHAT_CONTEXT.parse_mode;
      context.CURRENT_CHAT_CONTEXT.parse_mode = 'Markdown';
      try {
        await sendMessageToTelegramWithContext(context)(finalAnswer);
      } finally {
        context.CURRENT_CHAT_CONTEXT.parse_mode = prevMode;
      }
    }

    // 檢查是否需要語音回覆（修正讀取 ENV.USER_CONFIG.ENABLE_VOICE_REPLY 布林值）
    const chatId = context.CURRENT_CHAT_CONTEXT.chat_id;
    const replyMode = (DATABASE && typeof DATABASE.get === 'function') ? (await DATABASE.get(`voice_reply:${chatId}`) || 'text') : 'text';
    const voiceReplyEnabled = context?.USER_CONFIG?.ENABLE_VOICE_REPLY ?? ENV.USER_CONFIG?.ENABLE_VOICE_REPLY ?? true;

    if (replyMode === 'voice' && voiceReplyEnabled !== false && voiceReplyEnabled !== 'false') {
      try {
        console.log('[TTS] Generating voice reply...');
        // 使用 TTS 轉換為語音 (只讀 LLM 的回覆部分，不讀轉錄稿)
        const { textToSpeech, sendVoiceMessage } = await import('../features/tts.js');
        const audioBlob = await textToSpeech(answer);
        await sendVoiceMessage(
          chatId,
          audioBlob,
          context.SHARE_CONTEXT.currentBotToken
        );
        console.log('[TTS] Voice reply sent successfully');
        return null;
      } catch (error) {
        console.error('[TTS] Error:', error);
        // TTS 失敗時降級為文字回覆 (這裡可能已經發送過文字了，不再重複發送，或者只發送錯誤提示?)
        // 由於上面已經 await sendMessageToTelegramWithContext(context)(finalAnswer); 發送了文字
        // 這裡如果 TTS 失敗，其實用戶已經看到文字了，不需要再做什麼，或者可以發個 log。
        // 原本的邏輯是: 如果 TTS 成功 -> return null (不發文字? 不，原本是 "亦或是" 的關係嗎?)
        // 原本: msgChatWithLLM -> chatWithLLM -> return (如果 TTS 成功 return null，否則 return message)
        // 但現在我強制先發送了文字。

        // 如果現在是 Voice Mode:
        // 1. Send Text (Transcript + Answer) [DONE above]
        // 2. Send Voice (Answer only)

        // 用戶可能會收到兩條訊息? 
        // 舊邏輯: 如果 Voice Mode 成功 -> 只發語音? 讓我們回頭確認一下舊代碼。
        // 舊代碼: if (voice) { sendVoice; return null; } else { return sendText; }
        // 這意味著在 Voice Mode 下，舊代碼 *不會* 發送文字訊息!

        // 可是現在我們希望顯示 Transcript。
        // 如果 Voice Mode 下只發語音，那 Transcript 就不會顯示了!
        // 所以在 Voice Mode 下，我們應該 *也要* 發送文字 (包含 Transcript) ?
        // 或者語音訊息的 Caption 包含 Transcript? 語音訊息可以帶 Caption 嗎? 可以 (sendVoice 支援 caption)。

        // 讓我們調整策略:
        // 如果是 Voice Mode:
        //   發送語音訊息，並把 finalAnswer (含 Transcript) 設為 Caption?
        //   Telegram Voice caption 長度限制 1024 字元。 LLM 回覆可能很長。
        //   如果太長，可能要分開。

        // 簡單做法:
        // 總是發送文字訊息 (finalAnswer)。
        // 如果是 Voice Mode，額外發送語音訊息。

        // 這樣用戶會收到:
        // 1. 文字: "🎤 Transcript \n\n Answer"
        // 2. 語音: "Answer (audio)"

        // 這似乎是合理的 UX。

        // 所以:
        // 1. await sendMessageToTelegramWithContext(context)(finalAnswer); (已執行)
        // 2. if (voice) { sendVoice(answer); }

        // 不需要 return null 來阻止發送文字，因為文字已經發送了。
        // 我們只需要確保函式最後回傳正確的東西。
        // chatWithLLM 原本回傳 Response object。
        // sendMessageToTelegramWithContext 回傳 Response object。

        return null;
      }
    }

    return null;

  } catch (e) {
    let errMsg = `Error: ${e.message}`;
    if (errMsg.length > 2048) {
      errMsg = errMsg.substring(0, 2048);
    }
    context.CURRENT_CHAT_CONTEXT.disable_web_page_preview = true;
    return sendMessageToTelegramWithContext(context)(errMsg);
  }
}
