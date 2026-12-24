import { Tabs } from 'expo-router';
import { View, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PhosphorIcon, { PhosphorIconName } from '../../src/components/PhosphorIcon';

const tabData: Array<{ name: string; title: string; icon: PhosphorIconName }> = [
  { name: 'index', title: '主页', icon: 'paw-print' },
  { name: 'map', title: '地图', icon: 'map-trifold' },
  { name: 'camera', title: '拍照', icon: 'camera' },
  { name: 'track', title: '轨迹', icon: 'compass' },
  { name: 'profile', title: '我的', icon: 'user' },
];

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = 52 + Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 0);

  return (
    <Tabs
      // 保持各 tab 页面挂载，地图切走再回来不重新加载
      detachInactiveScreens={false}
      screenOptions={{
        tabBarActiveTintColor: '#1B7A43',
        tabBarInactiveTintColor: '#9AA0A6',
        tabBarStyle: {
          height: tabBarHeight,
          paddingBottom: Math.max(insets.bottom, 6),
          paddingTop: 4,
        },
        tabBarLabelStyle: { fontSize: 11 },
        headerShown: false,
      }}
    >
      {tabData.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ focused, color }) => (
              <View style={[styles.iconWrap, focused && styles.iconFocused]}>
                <PhosphorIcon name={t.icon} size={20} color={String(color || '#1B7A43')} filled={focused} />
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: { width: 32, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15 },
  iconFocused: { backgroundColor: '#E6F4EA' },
});
