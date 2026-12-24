import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    Pressable,
    ViewStyle,
    LayoutChangeEvent
} from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
    interpolateColor
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

type TabTheme = 'glass' | 'brutal' | 'gradient' | 'dark' | 'minimal';
type TabShape = 'pill' | 'rounded';

interface SegmentTabProps {
    options: string[];
    onTabChange?: (index: number) => void;
    theme?: TabTheme;
    shape?: TabShape;
    accentColor?: string;
    style?: ViewStyle;
}

const SegmentTab: React.FC<SegmentTabProps> = ({
    options,
    onTabChange,
    theme = 'minimal',
    shape = 'pill',
    accentColor = '#6366f1',
    style,
}) => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [containerWidth, setContainerWidth] = useState(0);

    const tabWidth = containerWidth / options.length;
    const translateX = useSharedValue(0);
    const scale = useSharedValue(1);

    // Professional Spring Config: High damping = Zero "giggle"
    const springConfig = {
        damping: 25,
        stiffness: 200,
        mass: 0.8,
    };

    useEffect(() => {
        translateX.value = withSpring(selectedIndex * tabWidth, springConfig);
    }, [selectedIndex, tabWidth]);

    const onLayout = (event: LayoutChangeEvent) => {
        setContainerWidth(event.nativeEvent.layout.width);
    };

    const handlePress = (index: number) => {
        setSelectedIndex(index);
        onTabChange?.(index);
    };

    // Subtle "tactile" scale-down on press
    const handlePressIn = () => (scale.value = withTiming(0.98, { duration: 100 }));
    const handlePressOut = () => (scale.value = withSpring(1, springConfig));

    const animatedIndicatorStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.value }],
        width: tabWidth,
    }));

    const animatedContainerStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const radius = shape === 'pill' ? 99 : 12;

    const renderBackground = () => {
        switch (theme) {
            case 'glass': return <BlurView intensity={25} tint="dark" style={[StyleSheet.absoluteFill, { borderRadius: radius }]} />;
            case 'dark': return <View style={[StyleSheet.absoluteFill, styles.darkBg, { borderRadius: radius }]} />;
            case 'brutal': return <View style={[StyleSheet.absoluteFill, styles.brutalBg, { borderRadius: radius }]} />;
            default: return <View style={[StyleSheet.absoluteFill, styles.minimalBg, { borderRadius: radius }]} />;
        }
    };

    const renderIndicator = () => {
        const iRadius = shape === 'pill' ? 99 : 10;
        const padding = 4;

        return (
            <Animated.View style={[styles.indicator, animatedIndicatorStyle, { padding }]}>
                {theme === 'gradient' ? (
                    <LinearGradient
                        colors={[accentColor, '#8b5cf6']}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        style={[styles.indicatorFill, { borderRadius: iRadius }]}
                    />
                ) : (
                    <View style={[
                        styles.indicatorFill,
                        theme === 'minimal' && styles.minimalIndicator,
                        theme === 'dark' && styles.darkIndicator,
                        theme === 'glass' && styles.glassIndicator,
                        theme === 'brutal' && [styles.brutalIndicator, { backgroundColor: accentColor }],
                        { borderRadius: iRadius }
                    ]} />
                )}
            </Animated.View>
        );
    };

    return (
        <Animated.View
            style={[
                styles.container,
                { borderRadius: radius },
                theme === 'brutal' && styles.brutalContainer,
                animatedContainerStyle,
                style
            ]}
            onLayout={onLayout}
        >
            {renderBackground()}
            {renderIndicator()}

            {options.map((option, index) => {
                const isActive = selectedIndex === index;
                return (
                    <Pressable
                        key={option}
                        onPressIn={handlePressIn}
                        onPressOut={handlePressOut}
                        onPress={() => handlePress(index)}
                        style={styles.tab}
                    >
                        <Text style={[
                            styles.label,
                            { color: isActive ? '#000' : '#8E8E93' }, // iOS System Gray color
                            theme === 'dark' && { color: isActive ? '#FFF' : '#636366' },
                            theme === 'gradient' && { color: isActive ? '#FFF' : '#8E8E93' },
                            theme === 'brutal' && { color: '#000', fontWeight: '900' }
                        ]}>
                            {option}
                        </Text>
                    </Pressable>
                );
            })}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        height: 48, // Standard production height
        width: '100%',
        padding: 2,
        alignItems: 'center',
        overflow: 'hidden',
    },
    tab: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
        height: '100%',
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        letterSpacing: -0.2, // Tighter kerning for premium feel
    },
    indicator: {
        position: 'absolute',
        height: '100%',
        left: 0,
        top: 0,
    },
    indicatorFill: {
        flex: 1,
        // Soft shadow for the slider
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    // Themes
    minimalBg: { backgroundColor: '#EBEBEB' },
    minimalIndicator: { backgroundColor: '#FFFFFF' },
    darkBg: { backgroundColor: '#1C1C1E' },
    darkIndicator: { backgroundColor: '#3A3A3C' },
    glassIndicator: { backgroundColor: 'rgba(255,255,255,0.2)' },
    brutalBg: { backgroundColor: '#FFF' },
    brutalContainer: { borderWidth: 3, borderColor: '#000' },
    brutalIndicator: { borderWidth: 2, borderColor: '#000' },
});

export default SegmentTab;