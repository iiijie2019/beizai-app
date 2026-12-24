import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '../../src/store/useAppStore';
import PhosphorIcon from '../../src/components/PhosphorIcon';

export default function SettingsScreen() {
  const router = useRouter();
  const { updateProfile } = useAppStore();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>账号</Text>
        <TouchableOpacity style={styles.row} onPress={() => router.push('/settings/profile')}>
          <Text style={styles.rowText}>修改个人资料</Text><PhosphorIcon name="caret-right" size={16} color="#AAA" />
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>通用</Text>
        <TouchableOpacity style={styles.row} onPress={() => Alert.alert('提示', '清除数据功能将在后续版本开放')}>
          <Text style={styles.rowText}>清除本地数据</Text><PhosphorIcon name="caret-right" size={16} color="#AAA" />
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>关于</Text>
        <TouchableOpacity style={styles.row} onPress={() => router.push('/settings/about')}>
          <Text style={styles.rowText}>关于背仔熊</Text><PhosphorIcon name="caret-right" size={16} color="#AAA" />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F8' },
  content: { padding: 16 },
  section: { backgroundColor: '#FFF', borderRadius: 14, marginBottom: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#EEE' },
  sectionTitle: { fontSize: 12, color: '#999', padding: 14, paddingBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderTopWidth: 1, borderTopColor: '#F5F5F5' },
  rowText: { fontSize: 15, color: '#333' },
  arrow: { fontSize: 20, color: '#CCC' },
});
