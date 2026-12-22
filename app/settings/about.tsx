import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { APP_VERSION, APP_NAME } from '../../src/constants';

export default function AboutScreen() {
  return (
    <View style={styles.container}>
      <Image source={require('../../assets/images/logo.png')} style={styles.logo} resizeMode="contain" />
      <Text style={styles.appName}>{APP_NAME}</Text>
      <Text style={styles.version}>版本 {APP_VERSION}</Text>

      <View style={styles.infoCard}>
        <InfoRow label="软件名称" value={APP_NAME} />
        <InfoRow label="版本号" value={APP_VERSION} />
        <InfoRow label="开发商" value="背仔熊团队" />
        <InfoRow label="技术支持" value="React Native + NestJS" />
      </View>

      <Text style={styles.slogan}>每一步，都是新的风景。</Text>
      <Text style={styles.copyright}>© 2026 背仔熊 版权所有</Text>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F8', alignItems: 'center', paddingTop: 50 },
  logo: { width: 100, height: 100, marginBottom: 16 },
  appName: { fontSize: 22, fontWeight: '600', color: '#1B7A43' },
  version: { fontSize: 13, color: '#999', marginTop: 6 },
  infoCard: { width: '90%', backgroundColor: '#FFF', borderRadius: 14, marginTop: 30, padding: 4, borderWidth: 1, borderColor: '#EEE' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 14, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  infoLabel: { fontSize: 14, color: '#888' },
  infoValue: { fontSize: 14, color: '#333' },
  slogan: { fontSize: 13, color: '#1B7A43', marginTop: 40 },
  copyright: { fontSize: 11, color: '#BBB', marginTop: 10 },
});
