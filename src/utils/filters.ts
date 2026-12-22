/**
 * 滤镜色彩矩阵（用于 Skia ColorMatrix）
 * 每个矩阵是 4x5 的 color matrix，对 RGBA 做线性变换：
 *   R' = m[0]*R + m[1]*G + m[2]*B + m[3]*A + m[4]
 *   G' = m[5]*R + ... + m[9]
 *   B' = m[10]*R + ... + m[14]
 *   A' = m[15]*R + ... + m[19]
 */
export interface PhotoFilter {
  name: string;
  /** 4x5 ColorMatrix，null 表示原图 */
  matrix: number[] | null;
  swatch: string; // 预览小色块
}

const IDENTITY = [
  1, 0, 0, 0, 0,
  0, 1, 0, 0, 0,
  0, 0, 1, 0, 0,
  0, 0, 0, 1, 0,
];

/** 辅助：在单位矩阵基础上调整主对角线（各通道增益） */
const gains = (r: number, g: number, b: number): number[] => [
  r, 0, 0, 0, 0,
  0, g, 0, 0, 0,
  0, 0, b, 0, 0,
  0, 0, 0, 1, 0,
];

export const PHOTO_FILTERS: PhotoFilter[] = [
  { name: '原图', matrix: IDENTITY, swatch: '#DDD' },
  // 暖阳：红↑ 蓝↓，偏暖黄
  { name: '暖阳', matrix: gains(1.15, 1.05, 0.88), swatch: '#F5A623' },
  // 清冷：蓝↑ 红↓，偏冷青
  { name: '清冷', matrix: gains(0.9, 1.02, 1.2), swatch: '#4A90D9' },
  // 森系：绿通道增强
  { name: '森系', matrix: gains(0.92, 1.18, 0.9), swatch: '#2E9E5B' },
  // 复古：sepia 棕褐色调
  {
    name: '复古',
    matrix: [
      0.393, 0.769, 0.189, 0, 0,
      0.349, 0.686, 0.168, 0, 0,
      0.272, 0.534, 0.131, 0, 0,
      0, 0, 0, 1, 0,
    ],
    swatch: '#C6632B',
  },
  // 黑白：灰度（luminance 加权）
  {
    name: '黑白',
    matrix: [
      0.299, 0.587, 0.114, 0, 0,
      0.299, 0.587, 0.114, 0, 0,
      0.299, 0.587, 0.114, 0, 0,
      0, 0, 0, 1, 0,
    ],
    swatch: '#333333',
  },
];

/** 曝光 + ISO 模拟：叠加到颜色矩阵的偏移量（m[4],m[9],m[14] 为各通道加值） */
export function withExposure(matrix: number[], exposure: number, iso: number): number[] {
  const m = [...matrix];
  // 每 +1 曝光约 +0.08 亮度；ISO 每 100 约 +0.01
  const delta = exposure * 0.08 + (iso - 100) * 0.0003;
  m[4] += delta;
  m[9] += delta;
  m[14] += delta;
  return m;
}

export function getFilter(name: string): PhotoFilter {
  return PHOTO_FILTERS.find((f) => f.name === name) || PHOTO_FILTERS[0];
}
