import Constants from 'expo-constants';

/**
 * 后端 API 地址。
 * 开发机用 localhost；真机调试时把这里改成电脑的局域网 IP。
 */
const getBaseUrl = () => {
  const extra = (Constants as any).expoConfig?.extra;
  return extra?.apiBaseUrl || 'http://localhost:3000';
};

export const API_BASE = getBaseUrl();

export interface ChatResponse {
  code: number;
  data: Array<{
    type: 'text' | 'choice' | 'result';
    payload: any;
  }>;
}

export async function generateRoute(params: {
  requirement?: any;
  history?: Array<{ role: string; content: string }>;
  userInput?: string;
}): Promise<ChatResponse['data']> {
  const res = await fetch(`${API_BASE}/api/chat/route`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(`后端请求失败: ${res.status}`);
  }
  const json: ChatResponse = await res.json();
  if (json.code !== 0) throw new Error('后端返回异常');
  return json.data;
}
