import React, { useEffect } from 'react';
import { StyleSheet, Text, Pressable, View, ViewStyle, TextStyle } from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    Easing,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Rect, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';

type ButtonTheme = 'glass' | 'brutal' | 'gradient' | 'dark' | 'minimal';
type ButtonSize = 'sm' | 'md' | 'lg';

interface Props {
    label: string;
    onPress?: () => void;
    theme?: ButtonTheme;
    size?: ButtonSize;
    accentColor?: string;
    style?: ViewStyle;
}

const PrimaryActionButton: React.FC<Props> = ({
    label,
    onPress,
    theme = 'minimal',
    size = 'md',
    accentColor = '#6366f1',
    style,
}) => {
    const scale = useSharedValue(1);

    const handlePressIn = () => (scale.value = withSpring(0.96));
    const handlePressOut = () => (scale.value = withSpring(1));

    const animatedContainer = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const sizes = {
        sm: { height: 40, paddingX: 16, fontSize: 14 },
        md: { height: 56, paddingX: 24, fontSize: 16 },
        lg: { height: 70, paddingX: 32, fontSize: 18 },
    }[size];

    const renderBackground = () => {
        switch (theme) {
            case 'glass':
                return (
                    <View style={styles.glassContainer}>
                        <Animated.View>
                            <Svg height="100%" width="100%">
                                <Defs>
                                    <SvgGradient id="g" x1="0%" y1="0%" x2="100%" y2="0%">
                                        <Stop offset="0%" stopColor="transparent" />
                                        <Stop offset="50%" stopColor={accentColor} />
                                        <Stop offset="100%" stopColor="transparent" />
                                    </SvgGradient>
                                </Defs>
                                <Rect x="0" y="0" width="100%" height="100%" rx={16} fill="transparent" stroke="url(#g)" strokeWidth="4" />
                            </Svg>
                        </Animated.View>
                        <BlurView intensity={30} tint="light" style={StyleSheet.absoluteFill} />
                    </View>
                );

            case 'brutal':
                return (
                    <>
                        <View style={[styles.brutalShadow, { backgroundColor: '#000' }]} />
                        <View style={[styles.full, { backgroundColor: accentColor, borderWidth: 3, borderColor: '#000' }]} />
                    </>
                );

            case 'gradient':
                return (
                    <LinearGradient
                        colors={[accentColor, '#a855f7', accentColor]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.full}
                    />
                );

            case 'dark':
                return <View style={[styles.full, styles.darkBg, { shadowColor: accentColor }]} />;

            default: // minimal
                return <View style={[styles.full, styles.minimalBg]} />;
        }
    };

    const getTextColor = () => {
        if (theme === 'dark' || theme === 'gradient') return '#FFF';
        if (theme === 'brutal') return '#000';
        return '#1f2937';
    };

    return (
        <Animated.View style={[
            styles.wrapper,
            { height: sizes.height, width: '100%' },
            animatedContainer,
            style
        ]}>
            <Pressable
                onPress={onPress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                style={styles.pressable}
            >
                {renderBackground()}
                <Text style={[
                    styles.label,
                    { fontSize: sizes.fontSize, color: getTextColor() },
                    theme === 'brutal' && { fontWeight: '900', textTransform: 'uppercase' }
                ]}>
                    {label}
                </Text>
            </Pressable>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        marginVertical: 8,
    },
    pressable: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    full: {
        ...StyleSheet.absoluteFill,
        borderRadius: 50,
    },
    label: {
        fontWeight: '700',
        zIndex: 10,
    },
    // Glass Styles
    glassContainer: {
        ...StyleSheet.absoluteFill,
        borderRadius: 50,
        overflow: 'hidden',
        backgroundColor: 'rgba(255,255,255,0.4)',
        borderWidth: 1,
        borderColor: '#18b6de',
    },
    // Brutal Styles
    brutalShadow: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 50,
        top: 6,
        left: 6,
    },
    // Dark & Minimal Styles
    darkBg: {
        backgroundColor: '#111827',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
        elevation: 10,
    },
    minimalBg: {
        backgroundColor: '#F3F4F6',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
});

export default PrimaryActionButton;