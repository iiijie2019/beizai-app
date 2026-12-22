/**
 * 轻量高德地图 HTML（注入 WebView）
 * 相比加载完整的 m.amap.com 网站，这里只引入地图 JS API 与一个容器，
 * 首屏体积从数 MB 降到 ~100KB，加载更快，也无广告与冗余脚本。
 *
 * 注意：Web 服务 Key（amapKey）用于逆地理编码；此处 JS API 使用同一 Key，
 * 需在高德控制台为该 Key 开通"Web端(JS API)"能力。
 */
export function buildMapHtml(key: string, lng: number, lat: number): string {
  const keyParam = key && !key.includes('在这里填') ? key : '';
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
  html,body,#map{width:100%;height:100%;margin:0;padding:0;}
  body{background:#e8ecef;}
</style>
<script>
  // 高德 JS API 安全密钥配置（如控制台设置了 securityJsCode 需填这里）
  window._AMapSecurityConfig = ${keyParam ? `{securityJsCode:''}` : '{}'};
</script>
<script src="https://webapi.amap.com/maps?v=2.0&key=${keyParam}&plugin=AMap.Scale"></script>
</head>
<body>
<div id="map"></div>
<script>
  function notify(type, extra) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify(Object.assign({ type: type }, extra || {})));
    }
  }
  // 检测高德 JS API 是否加载成功（Key 无效/未配置时 AMap 不存在）
  function init() {
    if (typeof AMap === 'undefined') {
      // 提示由 RN 端统一展示，这里保持空白避免重影
      notify('mapError', { reason: 'AMap SDK 未加载（请检查 amapKey 配置）' });
      return;
    }
    var center = [${lng}, ${lat}];
    var map = new AMap.Map('map', {
      zoom: 15,
      center: center,
      mapStyle: 'amap://styles/normal',
      viewMode: '2D',
      showLabel: true,
    });
    window._map = map;
    notify('mapReady');
  }
  // 等待 DOM 与脚本就绪
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(init, 100);
  } else {
    window.addEventListener('load', function(){ setTimeout(init, 100); });
  }
  // 监听 RN 更新中心点
  window.setCenter = function(l, t) {
    if (window._map) window._map.setCenter([l, t]);
  };
</script>
</body>
</html>`;
}
