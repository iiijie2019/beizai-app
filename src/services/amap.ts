import Constants from 'expo-constants';

/**
 * 高德逆地理编码（Web 服务）。
 * ⚠️ 生产环境请把 Key 放到后端转发，避免客户端明文暴露。
 * 这里为 MVP 阶段直接调用，Key 从 app.json 的 extra.amapKey 读取。
 */
const getKey = () => (Constants as any).expoConfig?.extra?.amapKey || '';

export async function reverseGeocode(lng: number, lat: number) {
  const key = getKey();
  if (!key || key.includes('在这里填')) {
    throw new Error('请先在 app.json 的 extra.amapKey 中填写高德 Key');
  }
  const url = `https://restapi.amap.com/v3/geocode/regeo?key=${key}&location=${lng},${lat}&poitype=&radius=1000&extensions=base&batch=false&roadlevel=0`;
  const res = await fetch(url);
  const json = await res.json();
  if (json.status !== '1') throw new Error(json.info || '逆地理编码失败');
  return json.regeocode || {};
}
