import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Share } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useAppStore } from '../../src/store/useAppStore';
import { TrackRecord } from '../../src/types';
import PhosphorIcon from '../../src/components/PhosphorIcon';

/** 把轨迹格式化成适合发微信的纯文本 */
function buildShareText(track: TrackRecord): string {
  const lines: string[] = [
    `背仔熊 · 旅行路线`,
    `《${track.title}》`,
  ];
  if (track.summary) lines.push(track.summary);
  lines.push(`${track.travelMode || '出行'} · ${track.totalDays || track.days?.length || 0} 天 · ${track.date || ''}`.trim());
  lines.push('');

  (track.days || []).forEach((d, idx) => {
    lines.push(`【第 ${idx + 1} 天】${d.theme || ''}`);
    (d.activities || []).forEach((a) => {
      const bits = [a.time, a.name, a.duration].filter(Boolean).join('  ');
      lines.push(`  ${bits}`);
      if (a.location) lines.push(`    位置：${a.location}`);
    });
    lines.push('');
  });

  if (track.tips?.length) {
    lines.push('【出行提示】');
    track.tips.forEach((t) => lines.push(`  · ${t}`));
    lines.push('');
  }
  lines.push('—— 来自「背仔熊」旅途规划师');
  return lines.join('\n');
}

export default function TrackDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation<any>();
  const track = useAppStore((s) => s.tracks.find((t) => t.id === id));

  useEffect(() => {
    if (!track) return;
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          style={styles.shareBtn}
          onPress={() => Share.share({ title: track.title, message: buildShareText(track) }).catch(() => {})}
        >
          <PhosphorIcon name="share-network" size={15} color="#1B7A43" />
          <Text style={styles.shareBtnText}>分享</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, track]);

  if (!track) {
    return <View style={styles.center}><Text>轨迹不存在或已被删除</Text></View>;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{track.title}</Text>
      <Text style={styles.summary}>{track.summary}</Text>
      <View style={styles.metaRow}>
        <Text style={styles.meta}>{track.travelMode}</Text>
        <Text style={styles.meta}>{track.totalDays} 天</Text>
        <Text style={styles.meta}>{track.date}</Text>
      </View>

      {(track.days || []).map((d, idx) => (
        <View key={`${d.day}-${idx}`} style={styles.dayCard}>
          <Text style={styles.dayTitle}>第 {idx + 1} 天 · {d.theme}</Text>
          {(d.activities || []).map((a, i) => (
            <View key={i} style={styles.activity}>
              <View style={styles.timeBadge}><Text style={styles.timeText}>{a.time}</Text></View>
              <View style={styles.activityBody}>
                <Text style={styles.activityName}>{a.name}</Text>
                <Text style={styles.activityLoc}>{a.location}</Text>
                {a.note ? <Text style={styles.activityNote}>{a.note}</Text> : null}
              </View>
              <Text style={styles.duration}>{a.duration}</Text>
            </View>
          ))}
        </View>
      ))}

      {track.tips?.length > 0 && (
        <View style={styles.tipsCard}>
          <View style={styles.tipsTitle}>
            <PhosphorIcon name="lightbulb" size={16} color="#B8860B" />
            <Text style={styles.tipsTitleText}>出行提示</Text>
          </View>
          {track.tips.map((t, i) => <Text key={i} style={styles.tip}>· {t}</Text>)}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F8' },
  content: { padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  shareBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, marginRight: 12, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#E6F4EA', borderRadius: 14 },
  shareBtnText: { color: '#1B7A43', fontSize: 13, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '600', color: '#222' },
  summary: { fontSize: 14, color: '#666', marginTop: 8, lineHeight: 21 },
  metaRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  meta: { fontSize: 12, color: '#1B7A43', backgroundColor: '#E6F4EA', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  dayCard: { backgroundColor: '#FFF', borderRadius: 14, padding: 16, marginTop: 16, borderWidth: 1, borderColor: '#EEE' },
  dayTitle: { fontSize: 16, fontWeight: '600', color: '#1B7A43', marginBottom: 14 },
  activity: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  timeBadge: { backgroundColor: '#F0F6F2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  timeText: { fontSize: 11, color: '#1B7A43' },
  activityBody: { flex: 1, marginLeft: 10 },
  activityName: { fontSize: 14, color: '#222', fontWeight: '500' },
  activityLoc: { fontSize: 12, color: '#888', marginTop: 2 },
  activityNote: { fontSize: 11, color: '#AAA', marginTop: 2 },
  duration: { fontSize: 11, color: '#999' },
  tipsCard: { backgroundColor: '#FFFDF7', borderRadius: 14, padding: 16, marginTop: 16, borderWidth: 1, borderColor: '#F0E0B8' },
  tipsTitle: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  tipsTitleText: { fontSize: 14, fontWeight: '600', color: '#B8860B' },
  tip: { fontSize: 13, color: '#666', lineHeight: 21, marginTop: 4 },
});
