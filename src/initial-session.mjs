import { createAPI, staleError } from '../shared/create-core.mjs';

let initial;

// 在 Vue 接管前也要丢弃跨标签退出、换号或离开页面之前的结果。
export function startInitialSession() {
  const controller = new AbortController();
  const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('picpoet-session');
  if (channel) channel.onmessage = discardInitialSession;
  window.addEventListener('pagehide', discardInitialSession);
  const result = createAPI()('/session', { signal: controller.signal });
  // 主入口可能晚于网络错误才加载，保留拒绝原因供正常的会话错误处理使用。
  result.catch(() => {});
  initial = { controller, result, channel, started: performance.now() };
}

function takeInitialSession() {
  const current = initial;
  initial = undefined;
  current?.channel?.close();
  window.removeEventListener('pagehide', discardInitialSession);
  return current;
}

export function discardInitialSession() {
  takeInitialSession()?.controller.abort();
}

export async function readSession(api, signal) {
  const first = takeInitialSession();
  if (!first || performance.now() - first.started > 15000) {
    first?.controller.abort();
    return api('/session', { signal });
  }
  const abort = () => first.controller.abort();
  signal.addEventListener('abort', abort, { once: true });
  try {
    const data = await first.result;
    if (signal.aborted) throw staleError();
    return data;
  } finally {
    signal.removeEventListener('abort', abort);
  }
}
