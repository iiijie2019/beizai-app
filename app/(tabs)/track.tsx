import React, { useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../../src/store/useAppStore';
import { TrackRecord } from '../../src/types';
import PhosphorIcon from '../../src/components/PhosphorIcon';

export default function TrackScreen() {
  const { tracks, removeTrack } = useAppStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  useEffect(() => { /* 数据在 RootLayout 已加载 */ }, []);

  const renderItem = ({ item }: { item: TrackRecord }) => (
    <TouchableOpacity style={styles.card} onPress={() => router.push(`/track/${item.id}`)}>
      <View style={styles.cardCover}>
        <PhosphorIcon name="compass" size={28} color="#1B7A43" />
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.cardSummary} numberOfLines={2}>{item.summary}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta}>{item.travelMode}</Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.meta}>{item.totalDays} 天</Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.meta}>{item.date}</Text>
        </View>
      </View>
      <TouchableOpacity style={styles.deleteBtn} onPress={() => removeTrack(item.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <PhosphorIcon name="x" size={16} color="#BBB" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Image source={require('../../assets/images/beizai-mascot.png')} style={styles.mascot} resizeMode="contain" />
        <View>
          <Text style={styles.title}>我的轨迹</Text>
          <Text style={styles.subtitle}>已保存 {tracks.length} 条出行路线</Text>
        </View>
      </View>

      {tracks.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <PhosphorIcon name="compass" size={40} color="#1B7A43" />
          </View>
          <Text style={styles.emptyTitle}>还没有轨迹</Text>
          <Text style={styles.emptyDesc}>去主页让背仔熊生成一条路线，然后"导入到轨迹列表"吧。</Text>
        </View>
      ) : (
        <FlatList
          data={tracks}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F8' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#EEE' },
  mascot: { width: 44, height: 44, marginRight: 10 },
  title: { fontSize: 17, fontWeight: '600', color: '#1B7A43' },
  subtitle: { fontSize: 12, color: '#999', marginTop: 2 },
  list: { padding: 14 },
  card: { flexDirection: 'row', backgroundColor: '#FFF', borderRadius: 14, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: '#EEE', alignItems: 'center' },
  cardCover: { width: 58, height: 58, borderRadius: 12, backgroundColor: '#E6F4EA', alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, marginLeft: 12 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#222' },
  cardSummary: { fontSize: 12, color: '#888', marginTop: 3 },
  metaRow: { flexDirection: 'row', marginTop: 6, alignItems: 'center' },
  meta: { fontSize: 11, color: '#1B7A43' },
  dot: { fontSize: 11, color: '#CCC', marginHorizontal: 5 },
  deleteBtn: { padding: 8 },
  deleteTxt: { color: '#CCC', fontSize: 14 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#E6F4EA', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 17, color: '#333', marginBottom: 8 },
  emptyDesc: { fontSize: 13, color: '#999', textAlign: 'center', lineHeight: 20 },
});
