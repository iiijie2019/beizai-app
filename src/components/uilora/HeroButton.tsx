import React, { useEffect } from 'react';
import { StyleSheet, Text, Pressable, View, ViewStyle, TextStyle, ActivityIndicator } from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming,
    withSpring,
    Easing,
    interpolate,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

type HeroTheme = 'glass' | 'brutal' | 'gradient' | 'dark' | 'minimal';

interface HeroButtonProps {
    label: string;
    onPress?: () => void;
    theme?: HeroTheme;
    loading?: boolean;
    accentColor?: string;
    style?: ViewStyle;
    textStyle?: TextStyle;
}

const HeroButton: React.FC<HeroButtonProps> = ({
    label,
    onPress,
    theme = 'gradient',
    loading = false,
    accentColor = '#6366f1',
    style,
    textStyle,
}) => {
    const scale = useSharedValue(1);
    const shimmer = useSharedValue(-1);
    const glow = useSharedValue(0);

    // 1. Shimmer/Glow Animation logic
    useEffect(() => {
        shimmer.value = withRepeat(
            withTiming(1, { duration: 3000, easing: Easing.bezier(0.4, 0, 0.2, 1) }),
            -1,
            false
        );
        glow.value = withRepeat(
            withTiming(1, { duration: 2000 }),
            -1,
            true
        );
    }, []);

    const handlePressIn = () => (scale.value = withSpring(0.96));
    const handlePressOut = () => (scale.value = withSpring(1));

    // Animated Styles
    const animatedContainer = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const animatedShimmer = useAnimatedStyle(() => ({
        transform: [{ translateX: interpolate(shimmer.value, [-1, 1], [-400, 400]) }],
    }));

    const animatedGlow = useAnimatedStyle(() => ({
        opacity: interpolate(glow.value, [0, 1], [0.4, 0.8]),
        transform: [{ scale: interpolate(glow.value, [0, 1], [1, 1.05]) }],
    }));

    const renderBackground = () => {
        switch (theme) {
            case 'glass':
                return (
                    <>
                        <Animated.View style={[styles.glassGlow, { backgroundColor: accentColor }, animatedGlow]} />
                        <BlurView intensity={30} tint="light" style={styles.full} />
                        <View style={[styles.full, styles.glassBorder]} />
                    </>
                );
            case 'gradient':
                return (
                    <LinearGradient
                        colors={[accentColor, '#8b5cf6', accentColor]}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        style={styles.full}
                    >
                        <Animated.View style={[styles.shimmerEffect, animatedShimmer]}>
                            <LinearGradient
                                colors={['transparent', 'rgba(255,255,255,0.3)', 'transparent']}
                                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                style={StyleSheet.absoluteFill}
                            />
                        </Animated.View>
                    </LinearGradient>
                );
            case 'brutal':
                return (
                    <>
                        <View style={[styles.brutalShadow, { backgroundColor: '#000' }]} />
                        <View style={[styles.full, { backgroundColor: accentColor, borderWidth: 3, borderColor: '#000' }]} />
                    </>
                );
            case 'dark':
                return (
                    <View style={[styles.full, styles.darkBg]}>
                        <View style={styles.darkSatin} />
                    </View>
                );
            default: // minimal
                return <View style={[styles.full, styles.minimalBg]} />;
        }
    };

    const getTextColor = () => {
        if (theme === 'gradient' || theme === 'dark') return '#FFF';
        if (theme === 'brutal') return '#000';
        return '#111827';
    };

    return (
        <Animated.View style={[styles.wrapper, animatedContainer, style]}>
            <Pressable
                onPress={onPress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                disabled={loading}
                style={styles.pressable}
            >
                {renderBackground()}

                {loading ? (
                    <ActivityIndicator color={getTextColor()} />
                ) : (
                    <Text style={[
                        styles.label,
                        { color: getTextColor() },
                        theme === 'brutal' && styles.brutalText,
                        textStyle
                    ]}>
                        {label}
                    </Text>
                )}
            </Pressable>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        width: '100%',
        height: 64,
        marginVertical: 12,
    },
    pressable: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 20,
        overflow: 'visible', // Visible for glows
    },
    full: {
        ...StyleSheet.absoluteFill,
        borderRadius: 20,
        overflow: 'hidden',
    },
    label: {
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: -0.2,
        zIndex: 10,
    },
    // Theme: Glass
    glassGlow: {
        position: 'absolute',
        width: '90%',
        height: '100%',
        borderRadius: 20,
        filter: 'blur(20px)', // For platforms supporting it
        opacity: 0.5,
    },
    glassBorder: {
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.5)',
    },
    // Theme: Gradient Shimmer
    shimmerEffect: {
        width: '50%',
        height: '100%',
        position: 'absolute',
    },
    // Theme: Brutal
    brutalShadow: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        top: 6,
        left: 4,
        borderRadius: 20,
    },
    brutalText: {
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    // Theme: Dark
    darkBg: {
        backgroundColor: '#111',
        borderWidth: 1,
        borderColor: '#333',
    },
    darkSatin: {
        ...StyleSheet.absoluteFill,
        backgroundColor: 'rgba(255,255,255,0.03)',
    },
    // Theme: Minimal
    minimalBg: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#e5e7eb',
    },
});

export default HeroButton;