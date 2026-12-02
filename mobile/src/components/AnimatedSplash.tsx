import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, SafeAreaView, StatusBar, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const ALPHOS_A_PATH =
  'M 44 19 C 31 15, 14 25, 14 37 C 14 48, 25 52, 34 45 L 39 52 L 53 19';

interface AnimatedSplashProps {
  backgroundColor: string;
  accentColor: string;
  onFinish?: () => void;
}

export default function AnimatedSplash({
  backgroundColor,
  accentColor,
  onFinish,
}: AnimatedSplashProps) {
  const [hidden, setHidden] = useState(false);

  const [anim] = useState(() => ({
    frameScale: new Animated.Value(1.14),
    frameOpacity: new Animated.Value(0),
    laserY: new Animated.Value(0),
    laserOpacity: new Animated.Value(0),
    markOpacity: new Animated.Value(0),
    markScale: new Animated.Value(0.92),
    overlayOpacity: new Animated.Value(1),
    overlayScale: new Animated.Value(1),
  }));

  useEffect(() => {
    const seq = Animated.sequence([
      // Phase 1: Viewfinder frame lock
      Animated.parallel([
        Animated.timing(anim.frameOpacity, {
          toValue: 0.75,
          duration: 360,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(anim.frameScale, {
          toValue: 1,
          duration: 360,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      // Phase 2: Laser vertical sweep + Monogram A reveal
      Animated.parallel([
        Animated.sequence([
          Animated.timing(anim.laserOpacity, {
            toValue: 1,
            duration: 120,
            useNativeDriver: true,
          }),
          Animated.timing(anim.laserY, {
            toValue: 82,
            duration: 560,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(anim.laserOpacity, {
            toValue: 0,
            duration: 120,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(anim.markOpacity, {
          toValue: 1,
          duration: 560,
          delay: 120,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(anim.markScale, {
          toValue: 1,
          duration: 560,
          delay: 120,
          easing: Easing.out(Easing.back(1.2)),
          useNativeDriver: true,
        }),
      ]),
      // Phase 3: Smooth exit zoom-fade
      Animated.delay(140),
      Animated.parallel([
        Animated.timing(anim.overlayOpacity, {
          toValue: 0,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(anim.overlayScale, {
          toValue: 1.05,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]);

    seq.start(({ finished }) => {
      if (finished) {
        setHidden(true);
        onFinish?.();
      }
    });

    return () => seq.stop();
  }, [anim, onFinish]);

  if (hidden) return null;

  const androidTopInset = Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.overlay,
        {
          backgroundColor,
          opacity: anim.overlayOpacity,
          transform: [{ scale: anim.overlayScale }],
        },
      ]}
    >
      <SafeAreaView style={[styles.safeContainer, { paddingTop: androidTopInset }]}>
        <View style={styles.stage}>
          <Animated.View
            style={[
              styles.frameWrap,
              { opacity: anim.frameOpacity, transform: [{ scale: anim.frameScale }] },
            ]}
          >
            <Svg width={112} height={112} viewBox="0 0 104 104" fill="none">
              <Path
                d="M 8 24 V 12 A 4 4 0 0 1 12 8 H 24"
                stroke={accentColor}
                strokeWidth={2.4}
                strokeLinecap="round"
              />
              <Path
                d="M 80 8 H 92 A 4 4 0 0 1 96 12 V 24"
                stroke={accentColor}
                strokeWidth={2.4}
                strokeLinecap="round"
              />
              <Path
                d="M 96 80 V 92 A 4 4 0 0 1 92 96 H 80"
                stroke={accentColor}
                strokeWidth={2.4}
                strokeLinecap="round"
              />
              <Path
                d="M 24 96 H 12 A 4 4 0 0 1 8 92 V 80"
                stroke={accentColor}
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>

          <Animated.View
            style={[
              styles.laser,
              {
                backgroundColor: accentColor,
                opacity: anim.laserOpacity,
                transform: [{ translateY: anim.laserY }],
              },
            ]}
          />

          <Animated.View
            style={{ opacity: anim.markOpacity, transform: [{ scale: anim.markScale }] }}
          >
            <Svg width={82} height={82} viewBox="0 0 68 68" fill="none">
              <Path
                d={ALPHOS_A_PATH}
                stroke={accentColor}
                strokeWidth={5.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Animated.View>
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
  },
  safeContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    width: 132,
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frameWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  laser: {
    position: 'absolute',
    top: 22,
    left: 16,
    right: 16,
    height: 2.5,
    borderRadius: 2,
  },
});
