import { Tabs } from 'expo-router';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** 简约的 emoji 图标（Development Build 阶段先用文字/emoji，后续可换 icon 库） */
const tabData = [
  { name: 'index', title: '主页', icon: '🐻' },
  { name: 'map', title: '地图', icon: '🗺️' },
  { name: 'camera', title: '拍照', icon: '📷' },
  { name: 'track', title: '轨迹', icon: '🧭' },
  { name: 'profile', title: '我的', icon: '👤' },
];

export default function TabLayout() {
  // 底部手势条高度：Android 用系统 insets，iOS 用 safe-area
  const insets = useSafeAreaInsets();
  const tabBarHeight = 52 + Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 0);

  return (
    <Tabs
      // 保持各 tab 页面挂载，地图切走再回来不重新加载（解决地图每次打开都慢的问题）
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
            tabBarIcon: ({ focused }) => (
              <View style={[styles.iconWrap, focused && styles.iconFocused]}>
                <Text style={styles.icon}>{t.icon}</Text>
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15 },
  iconFocused: { backgroundColor: '#E6F4EA' },
  icon: { fontSize: 18 },
});
