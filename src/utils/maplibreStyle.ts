/**
 * MapLibre Native 样式构建（合规底图：国家地理信息公共服务平台「天地图」）
 *
 * 说明：
 * - MapLibre 只是开源渲染引擎，底图数据必须来自具备测绘资质的国内合规服务；
 *   这里选用天地图（NASG）WMTS 栅格瓦片，不接入 MapTiler / OSM 境外瓦片。
 * - 未经用户配置天地图 Key 时，仅展示纯色底 + GeoJSON 路线样式预览，不加载任何境外底图。
 * - 路线/箭头/点位均为标准 GeoJSON，可直接控制颜色、虚线与方向箭头。
 */

const DEMO_ROUTE: Array<[number, number]> = [
  [120.7235, 31.6655], // 兴福寺停车场
  [120.7248, 31.6647], // 兴福寺
  [120.7175, 31.6610], // 三峰清凉寺
  [120.7120, 31.6555], // 剑门
  [120.7080, 31.6480], // 宝岩生态园
  [120.7290, 31.6420], // 虞山城墙·辛峰亭
];

/** 在相邻两点间生成 V 形方向箭头线段（纯 GeoJSON，无需图标/字形资源） */
function buildArrowFeatures(coords: Array<[number, number]>): any[] {
  const features: any[] = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const [x1, y1] = coords[i];
    const [x2, y2] = coords[i + 1];
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const size = len * 0.18;
    // 箭头两翼：从尖端向后左右各张开
    const tip: [number, number] = [mx + ux * size * 0.5, my + uy * size * 0.5];
    const left: [number, number] = [mx - ux * size * 0.5 - uy * size * 0.35, my - uy * size * 0.5 + ux * size * 0.35];
    const right: [number, number] = [mx - ux * size * 0.5 + uy * size * 0.35, my - uy * size * 0.5 - ux * size * 0.35];
    features.push({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: [left, tip, right] },
    });
  }
  return features;
}

export function buildMapLibreStyle(key: string, points: Array<[number, number]> = DEMO_ROUTE): any {
  const hasKey = Boolean(key && !/请到|在这里填|your|placeholder/i.test(key));
  const sources: Record<string, any> = {
    route: {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { kind: 'line' },
            geometry: { type: 'LineString', coordinates: points },
          },
          ...points.map((coord, idx) => ({
            type: 'Feature',
            properties: { kind: 'stop', index: idx + 1 },
            geometry: { type: 'Point', coordinates: coord },
          })),
        ],
      },
    },
    arrows: {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: buildArrowFeatures(points) },
    },
  };

  const layers: any[] = [
    { id: 'bg', type: 'background', paint: { 'background-color': '#E9F0EC' } },
  ];

  if (hasKey) {
    const hosts = ['t0', 't1', 't2', 't3', 't4', 't5', 't6', 't7'];
    const tmpl = (layer: string) =>
      hosts.map(
        (h) =>
          `https://${h}.tianditu.gov.cn/${layer}_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${layer}&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${key}`,
      );
    sources.tiandituVec = { type: 'raster', tiles: tmpl('vec'), tileSize: 256, attribution: '© 国家地理信息公共服务平台 天地图' };
    sources.tiandituCva = { type: 'raster', tiles: tmpl('cva'), tileSize: 256 };
    layers.push(
      { id: 'tianditu-base', type: 'raster', source: 'tiandituVec' },
      { id: 'tianditu-label', type: 'raster', source: 'tiandituCva' },
    );
  }

  layers.push(
    {
      id: 'route-line',
      type: 'line',
      source: 'route',
      filter: ['==', ['get', 'kind'], 'line'],
      paint: {
        'line-color': '#1B7A43',
        'line-width': 5,
        'line-dasharray': [2, 1.2],
        'line-cap': 'round',
        'line-join': 'round',
      },
    },
    {
      id: 'route-arrows',
      type: 'line',
      source: 'arrows',
      paint: {
        'line-color': '#0E5630',
        'line-width': 3,
        'line-cap': 'round',
        'line-join': 'round',
      },
    },
    {
      id: 'route-stops',
      type: 'circle',
      source: 'route',
      filter: ['==', ['get', 'kind'], 'stop'],
      paint: {
        'circle-radius': 9,
        'circle-color': '#FFF',
        'circle-stroke-color': '#1B7A43',
        'circle-stroke-width': 3,
      },
    },
  );

  return { version: 8, sources, layers };
}
