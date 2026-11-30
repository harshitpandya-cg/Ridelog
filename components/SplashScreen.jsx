import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import RydexLogo from './RydexLogo';
import { COLORS } from '../constants/theme';

// Animated in-app splash screen featuring the floating Rydex orbital car logo and tagline
export default function SplashScreen({ onFinish }) {
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(10)).current;
  const onFinishRef = useRef(onFinish);

  // Keep the latest onFinish callback without restarting the splash animation
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  // Animate the Rydex logo scale/fade, reveal tagline, pause briefly, and call onFinish (~1.8s)
  useEffect(() => {
    const animationSequence = Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 420,
          useNativeDriver: true,
        }),
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 420,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(580),
    ]);

    animationSequence.start(({ finished }) => {
      if (finished && typeof onFinishRef.current === 'function') {
        onFinishRef.current();
      }
    });

    return () => {
      animationSequence.stop();
    };
  }, [logoOpacity, logoScale, textOpacity, textTranslateY]);

  return (
    <View style={styles.container}>
      {/* Floating Rydex logo directly on background with no outer square frame */}
      <Animated.View
        style={{
          opacity: logoOpacity,
          transform: [{ scale: logoScale }],
        }}
      >
        <RydexLogo size={200} bgColor={COLORS.splashBg} showWordmark />
      </Animated.View>

      <Animated.Text
        style={[
          styles.tagline,
          {
            opacity: textOpacity,
            transform: [{ translateY: textTranslateY }],
          },
        ]}
      >
        Track. Service. Save.
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.splashBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  tagline: {
    marginTop: 14,
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
    letterSpacing: 1.8,
  },
});
