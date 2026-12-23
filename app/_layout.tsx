import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppStore } from '../src/store/useAppStore';
import Toast from '../src/components/Toast';

export default function RootLayout() {
  const loadMessages = useAppStore((s) => s.loadMessages);
  const loadTracks = useAppStore((s) => s.loadTracks);
  const loadPresets = useAppStore((s) => s.loadPresets);
  const loadProfile = useAppStore((s) => s.loadProfile);

  useEffect(() => {
    loadMessages();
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
