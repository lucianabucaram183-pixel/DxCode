/**
 * 通道切换发起频次限制
 * 规则：同一商户 24 小时内「发起 + 重提」累计不超过 3 次。
 * 说明：使用 localStorage 持久化提交时间，刷新页面不会丢失；只保留最近 24h 的记录。
 */
const LOG_KEY = 'dxcl_channel_switch_submit_log_v1';
const WINDOW_MS = 24 * 60 * 60 * 1000;

/** 24 小时内允许的最大发起次数（发起 + 重提累计） */
export const SWITCH_LIMIT_PER_24H = 3;

/** 达到频次上限时的统一提示 */
export const SWITCH_LIMIT_TIP = '24 小时内已发起过3次通道切换，请稍后再试';

type SubmitLog = Record<string, number[]>;

const readLog = (): SubmitLog => {
  try {
    const raw = localStorage.getItem(LOG_KEY);
    const parsed = raw ? (JSON.parse(raw) as SubmitLog) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeLog = (log: SubmitLog): void => {
  try {
    localStorage.setItem(LOG_KEY, JSON.stringify(log));
  } catch {
    // 本地存储不可用时静默降级（不阻断业务）
  }
};

const pruneTimes = (times: number[], now: number): number[] =>
  times.filter((t) => Number.isFinite(t) && now - t < WINDOW_MS);

/**
 * 记录一次通道切换提交（发起或重提），提交成功后调用。
 * @param merchantId 商户 id
 * @param at 提交时间（毫秒时间戳，默认当前时间）
 */
export const recordChannelSwitchSubmit = (merchantId: string, at: number = Date.now()): void => {
  if (!merchantId) return;
  const log = readLog();
  log[merchantId] = pruneTimes([...(log[merchantId] || []), at], at);
  writeLog(log);
};

/** 查询商户最近 24h 内的提交次数 */
export const getChannelSwitchSubmitCount = (merchantId: string, now: number = Date.now()): number => {
  if (!merchantId) return 0;
  const log = readLog();
  const times = pruneTimes(log[merchantId] || [], now);
  if (times.length !== (log[merchantId] || []).length) {
    log[merchantId] = times;
    writeLog(log);
  }
  return times.length;
};

/** 是否已达 24h 次数上限（≥3 次不可再发起） */
export const isChannelSwitchLimitReached = (merchantId: string, now: number = Date.now()): boolean =>
  getChannelSwitchSubmitCount(merchantId, now) >= SWITCH_LIMIT_PER_24H;
