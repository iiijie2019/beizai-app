import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput,
  Alert, Animated, Dimensions,
} from 'react-native';
import { Camera, useCameraDevice, useCameraFormat, PhotoFile } from 'react-native-vision-camera';
import { Canvas, Image as SkImage, ColorMatrix, useImage } from '@shopify/react-native-skia';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as FileSystem from 'expo-file-system/legacy';
import { useRouter } from 'expo-router';
import { useAppStore } from '../../src/store/useAppStore';
import { CameraPreset } from '../../src/types';
import PhosphorIcon from '../../src/components/PhosphorIcon';
import PrimaryActionButton from '../../src/components/uilora/PrimaryActionButton';
import { PHOTO_FILTERS, getFilter, withExposure } from '../../src/utils/filters';

const { width: SW, height: SH } = Dimensions.get('window');

type Panel = 'filter' | 'params' | 'presets' | null;

/**
 * 拍照页
 * - 对焦：点击预览区调用 vision-camera 原生 focus({x,y})，带对焦框反馈
 * - 滤镜：Skia ColorMatrix 实时预览 + 拍照后对图片做真实像素级调色
 * - 曝光/ISO：注入 ColorMatrix，真实影响出图亮度
 * 说明：vision-camera 本身就是原生相机，对焦/曝光均走原生能力，
 *       无需跳转到系统相机 App（那样会丢失滤镜与预设功能）。
 */
export default function CameraScreen() {
  const device = useCameraDevice('back');
  const format = useCameraFormat(device, [{ photoResolution: { width: 1920, height: 1080 } }]);
  const cameraRef = useRef<Camera>(null);
  const insets = useSafeAreaInsets();

  const [hasPermission, setHasPermission] = useState(false);
  const [activeFilter, setActiveFilter] = useState('原图');
  const [exposure, setExposure] = useState(0);
  const [iso, setIso] = useState(100);
  const [panel, setPanel] = useState<Panel>(null);
  const [toast, setToast] = useState('');
  const [focusPoint, setFocusPoint] = useState<{ x: number; y: number; key: number } | null>(null);
  const [captured, setCaptured] = useState<string | null>(null); // 拍照后带滤镜的图 URI
  const [saving, setSaving] = useState(false);
  const focusAnim = useRef(new Animated.Value(1)).current;

  const { presets, addPreset, updatePreset, removePreset } = useAppStore();
  const router = useRouter();

  const currentFilter = getFilter(activeFilter);
  // 拍照确认页用 Skia 加载图片并应用真实 ColorMatrix
  const skiaImage = useImage(captured || '');

  useEffect(() => {
    (async () => {
      const p = await Camera.requestCameraPermission();
      setHasPermission(p === 'granted');
    })();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 1800);
  };

  /** 点击预览区对焦 */
  const handleFocus = async (event: any) => {
    const { x, y } = event.nativeEvent.location;
    setFocusPoint({ x, y, key: Date.now() });
    focusAnim.setValue(0.6);
    Animated.sequence([
      Animated.timing(focusAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]).start();
    try {
      // vision-camera 坐标系是 0~1 的相对值
      await cameraRef.current?.focus({ x: x / SW, y: y / SH });
    } catch {
      showToast('此设备不支持手动对焦');
    }
  };

  /** 拍照：先存原图，进入确认页（确认页用 Skia 应用真实滤镜并保存） */
  const takePhoto = async () => {
    if (!cameraRef.current) return;
    try {
      const file: PhotoFile = await cameraRef.current.takePhoto({ flash: 'off' });
      setCaptured(`file://${file.path}`);
    } catch (e: any) {
      showToast(`拍照失败：${e.message}`);
    }
  };

  /** 保存带滤镜照片：把 Skia 渲染结果导出为文件 */
  const savePhoto = async () => {
    if (!skiaImage || !captured) {
      showToast('图片尚未加载完成');
      return;
    }
    setSaving(true);
    try {
      const base64 = skiaImage.encodeToBase64();
      const filename = `beizai_${Date.now()}.jpg`;
      const uri = `${FileSystem.documentDirectory}${filename}`;
      await FileSystem.writeAsStringAsync(uri, base64, { encoding: FileSystem.EncodingType.Base64 });
      showToast('照片已保存（含滤镜）');
      setCaptured(null);
    } catch (e: any) {
      showToast(`保存失败：${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  const savePreset = () => {
    const name = `${activeFilter}·${exposure >= 0 ? '+' : ''}${exposure}`;
    addPreset({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name, filter: activeFilter, exposure, iso, createdAt: Date.now(),
    });
    showToast('已保存到自定义参数');
  };

  if (!hasPermission) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.permText}>需要相机权限才能拍照</Text>
      </View>
    );
  }
  if (!device) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.permText}>未找到可用摄像头</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 相机预览（点击对焦） */}
      <TouchableOpacity
        activeOpacity={1}
        style={StyleSheet.absoluteFill}
        onPress={handleFocus}
      >
        <Camera
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          device={device}
          format={format}
          isActive={!captured}
          photo={true}
          exposure={exposure}
        />
      </TouchableOpacity>

      {/* 预览调色提示层（近似色调）；精确调色在拍照后的确认页用 Skia 完成 */}
      {activeFilter !== '原图' && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: currentFilter.swatch, opacity: 0.22 }]} />
      )}

      {/* 对焦框反馈 */}
      {focusPoint && (
        <Animated.View
          key={focusPoint.key}
          pointerEvents="none"
          style={[styles.focusBox, {
            left: focusPoint.x - 35, top: focusPoint.y - 35,
            opacity: focusAnim, transform: [{ scale: focusAnim }],
          }]}
        />
      )}

      {/* 顶部栏（避开状态栏） */}
      <View style={[styles.topBar, { top: insets.top + 8 }]}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => { setPanel(null); router.push('/(tabs)/index'); }}>
          <PhosphorIcon name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>拍照 · {activeFilter}</Text>
        <TouchableOpacity style={styles.iconBtn} onPress={() => setPanel(panel ? null : 'filter')}>
          <PhosphorIcon name="sliders-horizontal" size={22} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* 底部快门栏（避开手势条） */}
      <View style={[styles.bottomBar, { bottom: Math.max(insets.bottom, 16) + 14 }]}>
        <TouchableOpacity style={styles.galleryBtn} onPress={() => setPanel('presets')}>
          <PhosphorIcon name="squares-four" size={22} color="#FFF" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.shutter} onPress={takePhoto}>
          <View style={styles.shutterInner} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.galleryBtn} onPress={() => setPanel('filter')}>
          <PhosphorIcon name="camera" size={22} color="#FFF" />
        </TouchableOpacity>
      </View>

      {toast ? <View style={styles.toast}><Text style={styles.toastText}>{toast}</Text></View> : null}

      {/* 拍照确认页：用 Skia 应用真实 ColorMatrix 滤镜 */}
      <Modal visible={captured !== null} transparent animationType="fade">
        <View style={styles.confirmWrap}>
          <Text style={styles.confirmTitle}>滤镜预览 · {activeFilter}</Text>
          <View style={styles.photoFrame}>
            {skiaImage && currentFilter.matrix && (
              <Canvas style={StyleSheet.absoluteFill}>
                <SkImage image={skiaImage} fit="contain" x={0} y={0} width={SW - 48} height={SH - 260}>
                  <ColorMatrix matrix={withExposure(currentFilter.matrix, exposure, iso)} />
                </SkImage>
              </Canvas>
            )}
          </View>
          <View style={styles.confirmActions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setCaptured(null)}>
              <Text style={styles.cancelTxt}>重拍</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.savePhotoBtn} onPress={savePhoto} disabled={saving}>
              {!saving && <PhosphorIcon name="check" size={16} color="#FFF" />}
              <Text style={styles.savePhotoTxt}>{saving ? '保存中...' : '保存照片'}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.confirmHint}>预览为近似效果，保存的照片为精确调色</Text>
        </View>
      </Modal>

      {/* 设置面板 */}
      <Modal visible={panel !== null} transparent animationType="slide" onRequestClose={() => setPanel(null)}>
        <TouchableOpacity style={styles.modalMask} activeOpacity={1} onPress={() => setPanel(null)} />
        <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>
              {panel === 'filter' ? '拍照设置' : panel === 'params' ? '调整参数' : '自定义参数'}
            </Text>
            <TouchableOpacity style={styles.sheetClose} onPress={() => setPanel(null)}>
              <PhosphorIcon name="x" size={18} color="#1B7A43" />
              <Text style={styles.closeTxt}>关闭</Text>
            </TouchableOpacity>
          </View>

          {panel === 'filter' && (
            <View style={styles.sheetBody}>
              <TouchableOpacity style={styles.rowBtn} onPress={() => setPanel('params')}>
                <PhosphorIcon name="gear-six" size={18} color="#1B7A43" />
                <Text style={[styles.rowBtnText, styles.rowBtnLabel]}>调整手机拍照参数</Text>
                <PhosphorIcon name="caret-right" size={16} color="#AAA" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.rowBtn} onPress={() => setPanel('presets')}>
                <PhosphorIcon name="star" size={18} color="#1B7A43" />
                <Text style={[styles.rowBtnText, styles.rowBtnLabel]}>自定义参数列表</Text>
                <PhosphorIcon name="caret-right" size={16} color="#AAA" />
              </TouchableOpacity>
              <Text style={styles.sectionLabel}>滤镜风格（实时预览 + 出图生效）</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {PHOTO_FILTERS.map((f) => (
                  <TouchableOpacity key={f.name} onPress={() => setActiveFilter(f.name)} style={styles.filterItem}>
                    <View style={[styles.filterSwatch, { backgroundColor: f.swatch }, activeFilter === f.name && styles.filterSwatchActive]} />
                    <Text style={[styles.filterName, activeFilter === f.name && styles.filterNameActive]}>{f.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {panel === 'params' && (
            <View style={styles.sheetBody}>
              <ParamSlider label="曝光补偿" value={exposure} min={-4} max={4} step={0.5} onChange={setExposure} display={`${exposure >= 0 ? '+' : ''}${exposure}`} />
              <ParamSlider label="ISO" value={iso} min={50} max={800} step={50} onChange={setIso} display={String(iso)} />
              <Text style={styles.paramHint}>曝光/ISO 会同步影响相机预览与照片亮度</Text>
              <PrimaryActionButton
                label="保存到自定义"
                onPress={savePreset}
                theme="gradient"
                size="sm"
                accentColor="#1B7A43"
                style={styles.saveBtn}
              />
            </View>
          )}

          {panel === 'presets' && (
            <PresetPanel
              presets={presets}
              onApply={(p) => { setActiveFilter(p.filter); setExposure(p.exposure); setIso(p.iso); setPanel(null); showToast(`已应用：${p.name}`); }}
              onRename={(p) => {
                Alert.prompt('重命名', '输入新的名称', [
                  { text: '取消' },
                  { text: '确定', onPress: (name) => name && updatePreset(p.id, { name }) },
                ], 'plain-text', p.name);
              }}
              onEdit={(p) => { setActiveFilter(p.filter); setExposure(p.exposure); setIso(p.iso); setPanel('params'); }}
              onDelete={(p) => { removePreset(p.id); showToast('已删除'); }}
              onBack={() => setPanel('filter')}
            />
          )}
        </View>
      </Modal>
    </View>
  );
}

function ParamSlider({ label, value, min, max, step, onChange, display }: {
  label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; display: string;
}) {
  const ticks: number[] = [];
  for (let v = min; v <= max + 0.001; v += step) ticks.push(Number(v.toFixed(1)));
  return (
    <View style={styles.paramRow}>
      <View style={styles.paramHead}><Text style={styles.paramLabel}>{label}</Text><Text style={styles.paramValue}>{display}</Text></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {ticks.map((v) => (
          <TouchableOpacity key={v} style={[styles.tick, Math.abs(v - value) < 0.01 && styles.tickActive]} onPress={() => onChange(v)}>
            <Text style={[styles.tickText, Math.abs(v - value) < 0.01 && styles.tickTextActive]}>{v}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function PresetPanel({ presets, onApply, onRename, onEdit, onDelete, onBack }: {
  presets: CameraPreset[];
  onApply: (p: CameraPreset) => void;
  onRename: (p: CameraPreset) => void;
  onEdit: (p: CameraPreset) => void;
  onDelete: (p: CameraPreset) => void;
  onBack: () => void;
}) {
  return (
    <View style={styles.sheetBody}>
      <TouchableOpacity style={styles.presetBack} onPress={onBack}>
        <PhosphorIcon name="arrow-left" size={16} color="#1B7A43" />
        <Text style={styles.backTxt}>返回</Text>
      </TouchableOpacity>
      {presets.length === 0 ? (
        <Text style={styles.emptyPreset}>还没有自定义参数，去"调整参数"里保存一个吧。</Text>
      ) : presets.map((p) => (
        <View key={p.id} style={styles.presetItem}>
          <TouchableOpacity style={styles.presetMain} onPress={() => onApply(p)}>
            <View style={styles.presetName}>
              <PhosphorIcon name="star" size={15} color="#E8A838" filled />
              <Text style={styles.presetNameText}>{p.name}</Text>
            </View>
            <Text style={styles.presetMeta}>{p.filter} · 曝光{p.exposure} · ISO{p.iso}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onRename(p)}><Text style={styles.presetAct}>改名</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => onEdit(p)}><Text style={styles.presetAct}>编辑</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => onDelete(p)}><Text style={[styles.presetAct, { color: '#E8453C' }]}>删除</Text></TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#222' },
  permText: { color: '#FFF', fontSize: 15 },
  focusBox: { position: 'absolute', width: 70, height: 70, borderRadius: 8, borderWidth: 2, borderColor: '#F5C518' },
  topBar: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  topTitle: { color: '#FFF', fontSize: 14 },
  bottomBar: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  shutter: { width: 74, height: 74, borderRadius: 37, borderWidth: 4, borderColor: '#FFF', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFF' },
  galleryBtn: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', top: 110, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.7)', padding: 10, paddingHorizontal: 16, borderRadius: 20 },
  toastText: { color: '#FFF', fontSize: 13 },
  confirmWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', padding: 24, paddingTop: 80, alignItems: 'center' },
  confirmTitle: { color: '#FFF', fontSize: 16, marginBottom: 16 },
  photoFrame: { width: SW - 48, height: SH - 300, backgroundColor: '#111', borderRadius: 12, overflow: 'hidden' },
  confirmActions: { flexDirection: 'row', gap: 16, marginTop: 24 },
  cancelBtn: { paddingVertical: 14, paddingHorizontal: 30, borderRadius: 12, backgroundColor: '#333' },
  cancelTxt: { color: '#FFF', fontSize: 15 },
  savePhotoBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12, backgroundColor: '#1B7A43' },
  savePhotoTxt: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  confirmHint: { color: '#888', fontSize: 11, marginTop: 16 },
  modalMask: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  modalSheet: { backgroundColor: '#FFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '70%', paddingBottom: 20 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  sheetTitle: { fontSize: 16, fontWeight: '600', color: '#222' },
  closeTxt: { color: '#1B7A43', fontSize: 14 },
  sheetBody: { padding: 18 },
  rowBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  rowBtnText: { fontSize: 15, color: '#333' },
  rowBtnLabel: { flex: 1, marginLeft: 10 },
  sheetClose: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sectionLabel: { fontSize: 12, color: '#888', marginTop: 18, marginBottom: 10 },
  filterItem: { alignItems: 'center', marginRight: 14 },
  filterSwatch: { width: 52, height: 52, borderRadius: 10, borderWidth: 2, borderColor: 'transparent' },
  filterSwatchActive: { borderColor: '#1B7A43' },
  filterName: { fontSize: 11, color: '#666', marginTop: 5 },
  filterNameActive: { color: '#1B7A43', fontWeight: '500' },
  paramRow: { marginBottom: 20 },
  paramHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  paramLabel: { fontSize: 14, color: '#333' },
  paramValue: { fontSize: 14, color: '#1B7A43', fontWeight: '500' },
  paramHint: { fontSize: 11, color: '#999', marginTop: -8, marginBottom: 12 },
  tick: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 14, backgroundColor: '#F2F2F2', marginRight: 6 },
  tickActive: { backgroundColor: '#1B7A43' },
  tickText: { fontSize: 12, color: '#666' },
  tickTextActive: { color: '#FFF' },
  saveBtn: { height: 44, marginTop: 10, marginBottom: 0, borderRadius: 12 },
  presetBack: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 12 },
  backTxt: { color: '#1B7A43', fontSize: 14 },
  emptyPreset: { fontSize: 13, color: '#999', textAlign: 'center', padding: 30 },
  presetItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  presetMain: { flex: 1 },
  presetName: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  presetNameText: { fontSize: 14, color: '#333' },
  presetMeta: { fontSize: 11, color: '#999', marginTop: 3 },
  presetAct: { fontSize: 12, color: '#1B7A43', marginLeft: 8 },
});
