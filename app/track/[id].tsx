import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useAppStore } from '../../src/store/useAppStore';

export default function TrackDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const track = useAppStore((s) => s.tracks.find((t) => t.id === id));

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

      {track.days.map((d) => (
        <View key={d.day} style={styles.dayCard}>
          <Text style={styles.dayTitle}>第 {d.day} 天 · {d.theme}</Text>
          {d.activities.map((a, i) => (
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
          <Text style={styles.tipsTitle}>💡 出行提示</Text>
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
  tipsTitle: { fontSize: 14, fontWeight: '600', color: '#B8860B', marginBottom: 8 },
  tip: { fontSize: 13, color: '#666', lineHeight: 21, marginTop: 4 },
});
