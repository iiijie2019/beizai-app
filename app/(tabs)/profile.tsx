import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../../src/store/useAppStore';
import PhosphorIcon, { PhosphorIconName } from '../../src/components/PhosphorIcon';

export default function ProfileScreen() {
  const { profile, updateProfile, tracks, presets } = useAppStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const pickAvatar = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1] });
    if (!res.canceled && res.assets?.[0]) {
      updateProfile({ avatarUri: res.assets[0].uri });
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={[styles.header, { paddingTop: insets.top + 18 }]}>
        <Text style={styles.headerTitle}>我的</Text>
      </View>

      <View style={styles.profileCard}>
        <TouchableOpacity onPress={pickAvatar}>
          {profile.avatarUri ? (
            <Image source={{ uri: profile.avatarUri }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarDefault]}>
              <Image source={require('../../assets/images/beizai-mascot.png')} style={styles.avatarImg} resizeMode="contain" />
            </View>
          )}
        </TouchableOpacity>
        <View style={styles.profileInfo}>
          <Text style={styles.name}>{profile.name}</Text>
          <Text style={styles.signature}>{profile.signature}</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}><Text style={styles.statNum}>{tracks.length}</Text><Text style={styles.statLabel}>出行轨迹</Text></View>
        <View style={styles.stat}><Text style={styles.statNum}>{presets.length}</Text><Text style={styles.statLabel}>拍照预设</Text></View>
        <View style={styles.stat}>
          <PhosphorIcon name="paw-print" size={20} color="#1B7A43" filled />
          <Text style={styles.statLabel}>背仔熊</Text>
        </View>
      </View>

      <View style={styles.menuCard}>
        <MenuItem title="修改个人资料" icon="pencil-simple" onPress={() => router.push('/settings/profile')} />
        <MenuItem title="设置" icon="gear-six" onPress={() => router.push('/settings')} />
        <MenuItem title="关于背仔熊" icon="info" onPress={() => router.push('/settings/about')} />
      </View>
    </ScrollView>
  );
}

function MenuItem({ title, icon, onPress }: { title: string; icon: PhosphorIconName; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <PhosphorIcon name={icon} size={20} color="#1B7A43" />
      <Text style={styles.menuTitle}>{title}</Text>
      <PhosphorIcon name="caret-right" size={16} color="#CCC" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F8' },
  content: { paddingBottom: 30 },
  header: { backgroundColor: '#FFF', padding: 18, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#222' },
  profileCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', margin: 16, padding: 18, borderRadius: 16, borderWidth: 1, borderColor: '#EEE' },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  avatarDefault: { backgroundColor: '#E6F4EA', alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 60, height: 60 },
  profileInfo: { marginLeft: 16, flex: 1 },
  name: { fontSize: 18, fontWeight: '600', color: '#222' },
  signature: { fontSize: 13, color: '#888', marginTop: 5 },
  statsRow: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: '#FFF', borderRadius: 14, paddingVertical: 16, borderWidth: 1, borderColor: '#EEE' },
  stat: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 20, fontWeight: '600', color: '#1B7A43' },
  statLabel: { fontSize: 11, color: '#999', marginTop: 4 },
  menuCard: { margin: 16, backgroundColor: '#FFF', borderRadius: 14, borderWidth: 1, borderColor: '#EEE', overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  menuTitle: { fontSize: 15, color: '#333', flex: 1, marginLeft: 12 },
});
