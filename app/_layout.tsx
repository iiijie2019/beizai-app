import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppStore } from '../src/store/useAppStore';
import Toast from '../src/components/Toast';

export default function RootLayout() {
  const loadTracks = useAppStore((s) => s.loadTracks);
  const loadPresets = useAppStore((s) => s.loadPresets);
  const loadProfile = useAppStore((s) => s.loadProfile);

  useEffect(() => {
    // 旧版聊天/会话持久化已移除，清理遗留数据，保证每次启动都是新对话
    AsyncStorage.multiRemove([
      '@beizai:conversations',
      '@beizai:activeConversationId',
      '@beizai:messages',
    ]).catch(() => {});
    loadTracks();
    loadPresets();
    loadProfile();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Toast />
      <Stack
        screenOptions={{
          headerShown: false,
          // 二级页面（设置/关于/详情）统一给 header 和背景，安全区交给系统 header 处理
          headerStyle: { backgroundColor: '#FFF' },
          headerTintColor: '#1B7A43',
          contentStyle: { backgroundColor: '#F7F9F8' },
        }}
      >
        <Stack.Screen name="(tabs)" />
        {/* settings/index.tsx 对应路由名是 "settings"，不是 "settings/index" */}
        <Stack.Screen name="settings" options={{ title: '设置', headerShown: true }} />
        <Stack.Screen name="settings/profile" options={{ title: '修改资料', headerShown: true }} />
        <Stack.Screen name="settings/about" options={{ title: '关于背仔熊', headerShown: true }} />
        <Stack.Screen name="track/[id]" options={{ title: '轨迹详情', headerShown: true }} />
        <Stack.Screen name="maplibre-preview" options={{ title: 'MapLibre 预览', headerShown: true }} />
      </Stack>
    </SafeAreaProvider>
  );
}
