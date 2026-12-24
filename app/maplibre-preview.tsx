import React, { useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Map, Camera, type CameraRef } from '@maplibre/maplibre-react-native';
import Constants from 'expo-constants';
import { buildMapLibreStyle } from '../src/utils/maplibreStyle';
import PhosphorIcon from '../src/components/PhosphorIcon';

/** MapLibre Native 预览页：保留高德地图不动，单独演示开源引擎 + 合规天地图底图 + GeoJSON 轨迹样式 */
export default function MapLibrePreviewScreen() {
  const cameraRef = useRef<CameraRef>(null);
  const [dashed, setDashed] = useState(true);
  const key = (Constants as any).expoConfig?.extra?.tiandituKey || '';
  const hasKey = Boolean(key && !/请到|在这里填|your|placeholder/i.test(key));

  const mapStyle = useMemo(() => {
    const style = buildMapLibreStyle(key);
    const line = style.layers.find((l: any) => l.id === 'route-line');
    if (line && !dashed) delete line.paint['line-dasharray'];
    return style;
  }, [key, dashed]);

  return (
    <View style={styles.container}>
      <Map key={dashed ? 'dashed' : 'solid'} mapStyle={mapStyle} style={styles.map} compass={false} scaleBar={false}>
        <Camera
          ref={cameraRef}
          initialViewState={{
            center: [120.717, 31.654],
            zoom: 13.2,
            bearing: 0,
            pitch: 0,
          }}
        />
      </Map>

      {/* 顶部说明条 */}
      <View style={[styles.banner, { top: 8 }]} pointerEvents="none">
        <Text style={styles.bannerTitle}>MapLibre Native · GeoJSON 轨迹预览</Text>
        <Text style={styles.bannerSub}>
          {hasKey ? '底图：天地图（合规）' : '未配置天地图 Key，当前仅预览 GeoJSON 路线样式'}
        </Text>
      </View>

      {/* 右侧样式切换，直接感受开源引擎对 GeoJSON 颜色的控制力 */}
      <View style={[styles.tools, { top: 90 }]}>
        <TouchableOpacity style={styles.toolBtn} onPress={() => setDashed((v) => !v)}>
          <PhosphorIcon name="wave-sine" size={19} color="#1B7A43" />
          <Text style={styles.toolLabel}>{dashed ? '改实线' : '改虚线'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.toolBtn}
          onPress={() =>
            cameraRef.current?.setStop({
              center: [120.717, 31.654],
              zoom: 13.2,
              duration: 400,
            })
          }
        >
          <PhosphorIcon name="arrows-clockwise" size={19} color="#1B7A43" />
          <Text style={styles.toolLabel}>复位</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.legend, { bottom: 48 }]} pointerEvents="none">
        <Text style={styles.legendText}>
          {dashed ? '绿色虚线' : '绿色实线'} = 路线　·　V 形箭头 = 行进方向　·　圆点 = 途经点（演示坐标）
        </Text>
        <Text style={styles.legendSub}>
          申请天地图 Key 并填入 app.json → extra.tiandituKey 即可显示合规底图
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#E9F0EC' },
  map: { flex: 1 },
  banner: { position: 'absolute', left: 12, right: 12, backgroundColor: 'rgba(255,255,255,0.94)', padding: 12, borderRadius: 10 },
  bannerTitle: { fontSize: 13, fontWeight: '600', color: '#1B7A43' },
  bannerSub: { fontSize: 11, color: '#777', marginTop: 4 },
  tools: { position: 'absolute', right: 12, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 12, paddingVertical: 4 },
  toolBtn: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, minWidth: 48 },
  toolLabel: { fontSize: 10, color: '#666', marginTop: 2 },
  legend: { position: 'absolute', left: 12, right: 12, backgroundColor: 'rgba(255,255,255,0.94)', padding: 12, borderRadius: 12 },
  legendText: { fontSize: 11, color: '#444' },
  legendSub: { fontSize: 10, color: '#999', marginTop: 4 },
});
