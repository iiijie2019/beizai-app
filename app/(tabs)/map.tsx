import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Image,
} from 'react-native';
import { WebView } from 'react-native-webview';
const WebViewAny = WebView as any;
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { reverseGeocode } from '../../src/services/amap';
import { buildMapHtml } from '../../src/utils/mapHtml';
import PhosphorIcon, { PhosphorIconName } from '../../src/components/PhosphorIcon';

/** 地图页：轻量 HTML 注入 + 常驻挂载，加载快；样式参考两步路，未实现的功能用提示占位。 */
interface PlaceInfo {
  formatted: string;
  province?: string;
  city?: string;
  district?: string;
}

const getKey = () => (Constants as any).expoConfig?.extra?.amapKey || '';

export default function MapScreen() {
  const webRef = useRef<any>(null);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [center, setCenter] = useState({ latitude: 30.2741, longitude: 120.1551 });
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [altitude, setAltitude] = useState<number | null>(null);
  const [place, setPlace] = useState<PlaceInfo | null>(null);
  const [locating, setLocating] = useState(true);
  const [querying, setQuerying] = useState(false);
  const [locDenied, setLocDenied] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');

  // 只生成一次 HTML，定位更新走 injectJavaScript，避免 WebView 重载
  const mapHtmlRef = useRef<string | null>(null);
  if (!mapHtmlRef.current) {
    mapHtmlRef.current = buildMapHtml(getKey(), center.longitude, center.latitude);
  }
  const mapHtml = mapHtmlRef.current;

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setLocDenied(true);
          setLocating(false);
          return;
        }
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const c = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
        setCenter(c);
        setAccuracy(loc.coords.accuracy ?? null);
        setAltitude(loc.coords.altitude ?? null);
        setLocating(false);
        webRef.current?.injectJavaScript(
          `window.setCenter && window.setCenter(${c.longitude}, ${c.latitude}); true;`,
        );
        lookup(c);
      } catch {
        setLocDenied(true);
        setLocating(false);
      }
    })();
  }, []);

  const lookup = async (coord?: { latitude: number; longitude: number }) => {
    const target = coord || center;
    setQuerying(true);
    try {
      const res = await reverseGeocode(target.longitude, target.latitude);
      setPlace({
        formatted: res.formatted_address || '未知位置',
        province: res.addressComponent?.province,
        city: res.addressComponent?.city,
        district: res.addressComponent?.district,
      });
    } catch (e: any) {
      setPlace({ formatted: e.message || '查询失败' });
    } finally {
      setQuerying(false);
    }
  };

  const relocate = async () => {
    setLocating(true);
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const c = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      setCenter(c);
      setAccuracy(loc.coords.accuracy ?? null);
      setAltitude(loc.coords.altitude ?? null);
      webRef.current?.injectJavaScript(
        `window.setCenter && window.setCenter(${c.longitude}, ${c.latitude}); true;`,
      );
      lookup(c);
    } catch {
      // 忽略
    } finally {
      setLocating(false);
    }
  };

  return (
    <View style={styles.container}>
      <WebViewAny
        ref={webRef}
        originWhitelist={['*']}
        source={{ html: mapHtml }}
        style={styles.map}
        javaScriptEnabled
        domStorageEnabled
        onMessage={(event: any) => {
          try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'mapReady') { setMapReady(true); setMapError(''); }
            if (data.type === 'mapError') { setMapError(data.reason || '地图加载失败'); setMapReady(true); }
          } catch { /* ignore */ }
        }}
      />

      {/* 顶部定位信息条（参考两步路：坐标 / 海拔 / 定位误差） */}
      <View style={[styles.topInfo, { top: insets.top + 8 }]} pointerEvents="none">
        <Text style={styles.topInfoMain}>
          WGS84 · {center.latitude.toFixed(5)}°N, {center.longitude.toFixed(5)}°E
        </Text>
        <Text style={styles.topInfoSub}>
          {altitude != null ? `海拔 ${Math.round(altitude)}m` : '海拔 --'}
          {accuracy != null ? `　定位误差 ${Math.round(accuracy)}m` : ''}
          {locDenied ? '　定位未授权' : ''}
        </Text>
      </View>

      {/* 当前位置品牌角标 */}
      <View style={[styles.locBadge, { top: insets.top + 70 }]} pointerEvents="none">
        <Image source={require('../../assets/images/beizai-mascot.png')} style={styles.badgeIcon} resizeMode="contain" />
        <Text style={styles.locBadgeText}>当前位置</Text>
      </View>

      {/* 右侧工具栏（仅保留已实现的定位/刷新功能） */}
      <View style={[styles.rightTools, { top: insets.top + 130 }]}>
        <ToolButton icon="crosshair" label="定位" onPress={relocate} />
        <ToolButton icon="arrows-clockwise" label="刷新" onPress={() => webRef.current?.reload()} />
        <ToolButton icon="map-pin" label="查位置" onPress={() => lookup()} />
        <ToolButton icon="compass" label="准星" onPress={() => lookup()} />
        <ToolButton icon="map-trifold" label="MapLibre" onPress={() => router.push('/maplibre-preview')} />
      </View>

      {/* 中心准星：点击查询目标位置 */}
      <View style={styles.crosshair} pointerEvents="box-none">
        <TouchableOpacity onPress={() => lookup()} style={styles.crossBtn}>
          <View style={styles.hLine} />
          <View style={styles.vLine} />
          <View style={styles.centerDot} />
        </TouchableOpacity>
      </View>

      {/* 地图加载提示 / Key 未配置提示 */}
      {!mapReady && (
        <View style={styles.loadingMask} pointerEvents="none">
          <ActivityIndicator color="#1B7A43" />
          <Text style={styles.loadingText}>地图加载中...</Text>
        </View>
      )}
      {mapError ? (
        <View style={styles.keyTip} pointerEvents="none">
          <View style={styles.keyTipRow}>
            <PhosphorIcon name="map-trifold" size={18} color="#1B7A43" />
            <Text style={styles.keyTipText}>请配置高德 Key 以显示底图</Text>
          </View>
          <Text style={styles.keyTipSub}>app.json → extra.amapKey</Text>
        </View>
      ) : null}

      {/* 位置信息卡片 */}
      {(place || querying) && (
        <View style={[styles.infoCard, { bottom: 16 }]}>
          {querying ? (
            <View style={styles.infoLoading}><ActivityIndicator size="small" color="#1B7A43" /><Text style={{ marginLeft: 8, color: '#666' }}>正在查询位置...</Text></View>
          ) : (
            <>
              <View style={styles.infoTitle}>
                <PhosphorIcon name="map-pin" size={16} color="#1B7A43" />
                <Text style={styles.infoTitleText}>目标位置</Text>
              </View>
              <Text style={styles.infoAddr}>{place?.formatted}</Text>
              <Text style={styles.infoCoord}>
                {center.latitude.toFixed(5)}, {center.longitude.toFixed(5)}
              </Text>
            </>
          )}
        </View>
      )}

      {/* 底部功能栏（占位，功能后续开放） */}
      <View style={[styles.bottomBar, { bottom: 0, paddingBottom: Math.max(insets.bottom, 8) }]}>
        <BottomBtn icon="plus-circle" label="记录" onPress={() => showSoon('轨迹记录')} />
        <BottomBtn icon="navigation-arrow" label="导航" onPress={() => showSoon('导航')} />
        <BottomBtn icon="binoculars" label="周边" onPress={() => showSoon('周边线路')} />
        <BottomBtn icon="compass" label="轨迹" onPress={() => showSoon('查找轨迹')} />
      </View>
    </View>
  );
}

function showSoon(name: string) {
  // 用轻量 toast 替代 Alert，避免打断地图浏览
  const { Alert } = require('react-native');
  Alert.alert('敬请期待', `${name}功能将在后续版本开放`);
}

function ToolButton({ icon, label, onPress }: { icon: PhosphorIconName; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.toolBtn} onPress={onPress}>
      <PhosphorIcon name={icon} size={20} color="#1B7A43" />
      <Text style={styles.toolLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function BottomBtn({ icon, label, onPress }: { icon: PhosphorIconName; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.bottomBtn} onPress={onPress}>
      <PhosphorIcon name={icon} size={20} color="#1B7A43" />
      <Text style={styles.bottomLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#E8ECEF' },
  map: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  topInfo: { position: 'absolute', left: 12, right: 12, backgroundColor: 'rgba(255,255,255,0.94)', padding: 10, paddingHorizontal: 14, borderRadius: 10, elevation: 3 },
  topInfoMain: { fontSize: 12, color: '#222', fontWeight: '500' },
  topInfoSub: { fontSize: 11, color: '#888', marginTop: 3 },
  locBadge: { position: 'absolute', left: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', padding: 6, paddingHorizontal: 10, borderRadius: 20, elevation: 3 },
  badgeIcon: { width: 22, height: 22 },
  locBadgeText: { fontSize: 11, color: '#333', marginLeft: 4 },
  rightTools: { position: 'absolute', right: 12, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 12, paddingVertical: 6, elevation: 3 },
  toolBtn: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, minWidth: 44 },
  toolIcon: { fontSize: 20, color: '#1B7A43' },
  toolLabel: { fontSize: 10, color: '#666', marginTop: 2 },
  crosshair: { position: 'absolute', top: '50%', left: '50%', marginLeft: -28, marginTop: -28 },
  crossBtn: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  hLine: { position: 'absolute', width: 34, height: 2, backgroundColor: '#1B7A43', borderRadius: 1 },
  vLine: { position: 'absolute', width: 2, height: 34, backgroundColor: '#1B7A43', borderRadius: 1 },
  centerDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFF', borderWidth: 2, borderColor: '#1B7A43' },
  loadingMask: { position: 'absolute', top: '42%', left: 0, right: 0, alignItems: 'center' },
  loadingText: { fontSize: 12, color: '#666', marginTop: 8 },
  keyTip: { position: 'absolute', top: '44%', left: 40, right: 40, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.92)', padding: 16, borderRadius: 12 },
  keyTipRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  keyTipText: { fontSize: 14, color: '#555', fontWeight: '500' },
  keyTipSub: { fontSize: 11, color: '#999', marginTop: 6 },
  infoCard: { position: 'absolute', left: 16, right: 16, backgroundColor: '#FFF', padding: 14, borderRadius: 14, elevation: 4 },
  infoTitle: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  infoTitleText: { fontSize: 14, fontWeight: '600', color: '#1B7A43' },
  infoAddr: { fontSize: 14, color: '#222', lineHeight: 20 },
  infoCoord: { fontSize: 11, color: '#AAA', marginTop: 6 },
  infoLoading: { flexDirection: 'row', alignItems: 'center', padding: 6 },
  bottomBar: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.96)', borderTopWidth: 1, borderTopColor: '#EEE' },
  bottomBtn: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  bottomIcon: { fontSize: 20, color: '#1B7A43' },
  bottomLabel: { fontSize: 11, color: '#555', marginTop: 3 },
});
