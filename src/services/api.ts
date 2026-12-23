import Constants from 'expo-constants';

/**
 * 后端 API 地址。
 * 开发阶段统一使用运行后端的电脑局域网地址。
 */
const getBaseUrl = () => {
  const extra = (Constants as any).expoConfig?.extra;
  return extra?.apiBaseUrl || 'http://192.168.131.168:3000';
};

export const API_BASE = getBaseUrl();

export interface ChatResponse {
  code: number;
  data: Array<{
    type: 'text' | 'choice' | 'result' | 'info';
    payload: any;
  }>;
}

const FRIENDLY_FALLBACK: ChatResponse['data'] = [
  { type: 'text', payload: { text: '背仔熊稍忙，这次没能规划好，请稍后再试～' } },
];

/** 把任意后端响应归一化为可渲染消息数组，绝不把原始 JSON 或异常抛给 UI */
function normalizeResponse(data: unknown): ChatResponse['data'] {
  if (!data || typeof data !== 'object') return FRIENDLY_FALLBACK;
  const obj = data as any;
  const list = Array.isArray(obj.data) ? obj.data : Array.isArray(obj.messages) ? obj.messages : null;
  if (!list || !list.length) return FRIENDLY_FALLBACK;

  const valid: ChatResponse['data'] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const type = item.type;

    if (type === 'text') {
      const text = typeof item.payload?.text === 'string'
        ? item.payload.text
        : typeof item.payload === 'string' ? item.payload : '';
      if (text.trim()) valid.push({ type: 'text', payload: { text: text.trim() } });
    } else if (type === 'choice') {
      const p = item.payload || {};
      if (typeof p.question === 'string' && Array.isArray(p.options) && p.options.length) {
        const options = p.options.map((o: any) =>
          typeof o === 'string' ? { value: o, label: o }
            : { value: String(o?.value ?? o?.label ?? ''), label: String(o?.label ?? o?.value ?? '') },
        ).filter((o: any) => o.value && o.label);
        if (options.length) valid.push({ type: 'choice', payload: { question: p.question, options } });
      }
    } else if (type === 'result') {
      const p = item.payload || {};
      if (p && typeof p === 'object' && Array.isArray(p.days) && p.days.length) {
        valid.push({ type: 'result', payload: p });
      }
    } else if (type === 'info') {
      const p = item.payload || {};
      if (p && typeof p === 'object' && typeof p.dateRange === 'string' && p.weather && p.tollFree) {
        valid.push({
          type: 'info',
          payload: {
            dateRange: p.dateRange,
            destination: String(p.destination || ''),
            weather: {
              available: !!p.weather.available,
              note: typeof p.weather.note === 'string' ? p.weather.note : undefined,
              days: Array.isArray(p.weather.days) ? p.weather.days : [],
            },
            holidays: Array.isArray(p.holidays) ? p.holidays : [],
            tollFree: {
              applies: !!p.tollFree.applies,
              summary: String(p.tollFree.summary || ''),
            },
          },
        });
      }
    }
  }

  return valid.length ? valid : FRIENDLY_FALLBACK;
}

export async function generateRoute(params: {
  requirement?: any;
  history?: Array<{ role: string; content: string }>;
  userInput?: string;
}): Promise<ChatResponse['data']> {
  try {
    const res = await fetch(`${API_BASE}/api/chat/route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) return FRIENDLY_FALLBACK;
    const json: ChatResponse = await res.json();
    if (json?.code !== 0) return FRIENDLY_FALLBACK;
    return normalizeResponse(json);
  } catch {
    return FRIENDLY_FALLBACK;
  }
}
