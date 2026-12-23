import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../store/useAppStore';

/** 全局轻提示：由 useAppStore().showToast(...) 触发 */
export default function Toast() {
  const toast = useAppStore((s) => s.toast);
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: toast ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [toast, opacity]);

  if (!toast) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        { bottom: insets.bottom + 92, opacity },
      ]}
    >
      <View style={styles.box}>
        <Text style={styles.text}>{toast}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 9999 },
  box: {
    backgroundColor: 'rgba(30, 40, 34, 0.9)',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 22,
    maxWidth: '80%',
  },
  text: { color: '#FFF', fontSize: 14, textAlign: 'center' },
});
