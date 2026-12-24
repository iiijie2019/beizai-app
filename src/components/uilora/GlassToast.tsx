import React, { useEffect, useRef, useState } from 'react';
import {
    Text,
    StyleSheet,
    Animated,
    View,
    Dimensions,
    Platform
} from 'react-native';

export type ToastType = 'success' | 'error' | 'info';

interface GlassToastProps {
    visible: boolean;
    message: string;
    type?: ToastType;
    duration?: number;
    onDismiss?: () => void;
}

const COLORS = {
    success: {
        bg: 'rgba(20, 40, 20, 0.7)',
        border: 'rgba(100, 255, 150, 0.4)',
        glow: '#4ade80',
        text: '#ecfdf5'
    },
    error: {
        bg: 'rgba(45, 10, 10, 0.7)',
        border: 'rgba(255, 100, 100, 0.4)',
        glow: '#f87171',
        text: '#fef2f2'
    },
    info: {
        bg: 'rgba(10, 25, 45, 0.7)',
        border: 'rgba(100, 200, 255, 0.4)',
        glow: '#38bdf8',
        text: '#f0f9ff'
    }
};

/**
 * UILora GlassToast（RN 适配版）
 * 显示时长由外层 store 控制，本组件只负责进出场动画与卸载，
 * 避免双定时器互相打断导致空 toast 残留。
 */
const GlassToast = ({ visible, message, type = 'success', onDismiss }: GlassToastProps) => {
    const translateY = useRef(new Animated.Value(-100)).current;
    const opacity = useRef(new Animated.Value(0)).current;
    const [rendered, setRendered] = useState(false);
    const renderedRef = useRef(false);

    useEffect(() => {
        if (visible) {
            renderedRef.current = true;
            setRendered(true);
            Animated.parallel([
                Animated.spring(translateY, {
                    toValue: 90, // 留出状态栏安全距离
                    useNativeDriver: true,
                    damping: 15,
                    stiffness: 100,
                }),
                Animated.timing(opacity, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                }),
            ]).start();
        } else if (renderedRef.current) {
            Animated.parallel([
                Animated.timing(translateY, {
                    toValue: -100,
                    duration: 260,
                    useNativeDriver: true,
                }),
                Animated.timing(opacity, {
                    toValue: 0,
                    duration: 220,
                    useNativeDriver: true,
                }),
            ]).start(() => {
                renderedRef.current = false;
                setRendered(false);
                onDismiss?.();
            });
        }
    }, [visible]);

    if (!rendered || !message) return null;

    const config = COLORS[type];

    return (
        <Animated.View
            style={[
                styles.container,
                {
                    opacity,
                    transform: [{ translateY }],
                }
            ]}
        >
            <View style={[
                styles.glassWrapper,
                { backgroundColor: config.bg, borderColor: config.border, shadowColor: config.glow }
            ]}>
                {/* The "Glow" indicator dot */}
                <View style={[styles.indicator, { backgroundColor: config.glow }]} />
                <Text style={[styles.text, { color: config.text }]}>{message}</Text>
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 9999,
    },
    glassWrapper: {
        width: Dimensions.get('window').width * 0.85,
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderRadius: 24, // Modern highly rounded curve
        borderWidth: 1.5,
        flexDirection: 'row',
        alignItems: 'center',
        // Premium Glass Blur Simulation
        ...Platform.select({
            ios: {
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.4,
                shadowRadius: 15,
            },
            android: {
                elevation: 12,
            },
        }),
    },
    indicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 12,
        shadowOpacity: 1,
    },
    text: {
        fontSize: 15,
        fontWeight: '600',
        letterSpacing: 0.3,
    },
});

export default GlassToast;
