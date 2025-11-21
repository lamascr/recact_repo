import React, { useRef, useEffect, useState } from 'react';
import {
  Animated,
  LayoutAnimation,
  UIManager,
  Platform,
  View,
  StyleSheet,
  Easing,
  InteractionManager,
  useWindowDimensions,
} from 'react-native';
import { performanceManager } from './PerformanceManager';

export interface AnimationConfig {
  duration?: number;
  easing?: string;
  delay?: number;
  useNativeDriver?: boolean;
  reducedMotion?: boolean;
  priority?: 'high' | 'normal' | 'low';
}

export interface AnimationMetrics {
  frameRate: number;
  droppedFrames: number;
  renderTime: number;
  batteryImpact: 'low' | 'medium' | 'high';
}

class AnimationOptimizer {
  private static instance: AnimationOptimizer;
  private isReducedMotionEnabled = false;
  private animationQueue: Array<{ id: string; config: AnimationConfig; priority: number }> = [];
  private activeAnimations = new Map<string, any>();
  private animationMetrics = new Map<string, AnimationMetrics>();

  private constructor() {
    this.initializeAnimationSettings();
  }

  public static getInstance(): AnimationOptimizer {
    if (!AnimationOptimizer.instance) {
      AnimationOptimizer.instance = new AnimationOptimizer();
    }
    return AnimationOptimizer.instance;
  }

  private initializeAnimationSettings(): void {
    // Enable LayoutAnimation for Android
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }

    // Check for reduced motion preference
    this.checkReducedMotionSettings();
  }

  private checkReducedMotionSettings(): void {
    // Check if user has reduced motion enabled (from accessibility settings)
    // This would typically come from device accessibility settings
    const reducedMotion = performanceManager.isAnimationsPaused();
    this.isReducedMotionEnabled = reducedMotion;
  }

  public createOptimizedAnimation(
    id: string,
    config: AnimationConfig = {}
  ): Animated.Value {
    const {
      duration = 300,
      easing = Easing.quadratic,
      useNativeDriver = true,
      priority = 'normal',
    } = config;

    const animatedValue = new Animated.Value(0);

    // Create animation with performance considerations
    const animation = Animated.timing(animatedValue, {
      toValue: 1,
      duration: this.isReducedMotionEnabled ? duration * 0.3 : duration,
      easing: easing as any,
      useNativeDriver: useNativeDriver && !this.isReducedMotionEnabled,
    });

    // Store animation for management
    this.activeAnimations.set(id, {
      animation,
      startTime: Date.now(),
      priority,
      config,
    });

    return animatedValue;
  }

  public createStaggeredAnimation(
    animations: Array<{ animatedValue: Animated.Value; delay?: number }>,
    config: AnimationConfig = {}
  ) {
    const { duration = 300, easing = Easing.quadratic } = config;
    const staggerDelay = 50; // Delay between each animation

    return Animated.stagger(staggerDelay, 
      animations.map(({ animatedValue, delay = 0 }, index) => 
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: this.isReducedMotionEnabled ? duration * 0.3 : duration,
          easing: easing as any,
          delay,
          useNativeDriver: true,
        })
      )
    );
  }

  public createLayoutAnimation(
    duration: number = 300,
    animationType: 'spring' | 'linear' | 'easeInEaseOut' = 'easeInEaseOut'
  ) {
    const config = {
      duration: this.isReducedMotionEnabled ? duration * 0.3 : duration,
      create: {
        type: animationType,
        property: 'opacity',
      },
      update: {
        type: animationType,
        property: 'opacity',
      },
      delete: {
        type: animationType,
        property: 'opacity',
      },
    };

    LayoutAnimation.configureNext(config);
  }

  public createSpringAnimation(
    id: string,
    toValue: number,
    config: {
      tension?: number;
      friction?: number;
      speed?: number;
      bounciness?: number;
      stiffness?: number;
      damping?: number;
      mass?: number;
    } = {}
  ): Animated.SpringAnimationConfig {
    const {
      tension = 100,
      friction = 8,
      speed = 12,
      bounciness = 8,
      stiffness = 100,
      damping = 8,
      mass = 1,
    } = config;

    return {
      toValue,
      tension: this.isReducedMotionEnabled ? tension * 0.5 : tension,
      friction: this.isReducedMotionEnabled ? friction * 1.5 : friction,
      speed: this.isReducedMotionEnabled ? speed * 0.5 : speed,
      bounciness: this.isReducedMotionEnabled ? bounciness * 0.5 : bounciness,
      stiffness,
      damping,
      mass,
      useNativeDriver: !this.isReducedMotionEnabled,
    };
  }

  public pauseAnimation(id: string): void {
    const animationData = this.activeAnimations.get(id);
    if (animationData) {
      animationData.animation.stop();
    }
  }

  public resumeAnimation(id: string): void {
    const animationData = this.activeAnimations.get(id);
    if (animationData) {
      // Resume would require storing animation state
      // This is a simplified version
    }
  }

  public stopAnimation(id: string): void {
    const animationData = this.activeAnimations.get(id);
    if (animationData) {
      animationData.animation.stop();
      this.activeAnimations.delete(id);
    }
  }

  public measureAnimationPerformance(id: string): AnimationMetrics {
    const animationData = this.activeAnimations.get(id);
    if (!animationData) {
      return {
        frameRate: 0,
        droppedFrames: 0,
        renderTime: 0,
        batteryImpact: 'low',
      };
    }

    const elapsedTime = Date.now() - animationData.startTime;
    const frameRate = 1000 / (elapsedTime / 60); // Assuming 60fps baseline
    const renderTime = elapsedTime;
    
    return {
      frameRate: Math.round(frameRate),
      droppedFrames: Math.max(0, Math.round(60 - frameRate)),
      renderTime,
      batteryImpact: this.isReducedMotionEnabled ? 'low' : 'medium',
    };
  }

  public isAnimationEnabled(): boolean {
    return !this.isReducedMotionEnabled;
  }

  public setReducedMotion(enabled: boolean): void {
    this.isReducedMotionEnabled = enabled;
    performanceManager.mmkvStorage.set('reduced-motion', enabled.toString());
  }

  public getBatteryOptimizedEasing(): Easing {
    if (this.isReducedMotionEnabled) {
      return Easing.linear;
    }
    return Easing.quadratic;
  }

  public createParallaxAnimation(
    animatedValue: Animated.Value,
    inputRange: number[],
    outputRange: number[],
    config: AnimationConfig = {}
  ) {
    const { duration = 300, useNativeDriver = true } = config;

    return Animated.interpolate(animatedValue, {
      inputRange,
      outputRange,
      extrapolate: 'clamp',
    });
  }

  public createFadeAnimation(
    id: string,
    from: number,
    to: number,
    config: AnimationConfig = {}
  ) {
    const { duration = 300, easing = Easing.easeInOut } = config;
    const animatedValue = new Animated.Value(from);

    const animation = Animated.timing(animatedValue, {
      toValue: to,
      duration: this.isReducedMotionEnabled ? duration * 0.2 : duration,
      easing: easing as any,
      useNativeDriver: true,
    });

    this.activeAnimations.set(id, {
      animation,
      startTime: Date.now(),
      priority: 'normal',
      config,
    });

    return { animatedValue, animation };
  }

  public createSlideAnimation(
    id: string,
    from: { x: number; y: number },
    to: { x: number; y: number },
    config: AnimationConfig = {}
  ) {
    const { duration = 300, easing = Easing.easeInOut } = config;
    const animatedValue = new Animated.Value(0);

    const xAnimation = Animated.timing(animatedValue, {
      toValue: 1,
      duration: this.isReducedMotionEnabled ? duration * 0.2 : duration,
      easing: easing as any,
      useNativeDriver: true,
    });

    const slideAnimation = Animated.parallel([
      xAnimation,
      Animated.timing(animatedValue, {
        toValue: 1,
        duration: this.isReducedMotionEnabled ? duration * 0.2 : duration,
        easing: easing as any,
        useNativeDriver: true,
      }),
    ]);

    const interpolatedX = animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: [from.x, to.x],
      extrapolate: 'clamp',
    });

    const interpolatedY = animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: [from.y, to.y],
      extrapolate: 'clamp',
    });

    this.activeAnimations.set(id, {
      animation: slideAnimation,
      startTime: Date.now(),
      priority: 'normal',
      config,
    });

    return {
      animatedValue,
      animatedStyle: {
        transform: [{ translateX: interpolatedX }, { translateY: interpolatedY }],
      },
      animation: slideAnimation,
    };
  }

  public createScaleAnimation(
    id: string,
    from: number,
    to: number,
    config: AnimationConfig = {}
  ) {
    const { duration = 300, easing = Easing.back(1.70158) } = config;
    const animatedValue = new Animated.Value(from);

    const animation = Animated.spring(animatedValue, {
      toValue: to,
      tension: this.isReducedMotionEnabled ? 50 : 100,
      friction: this.isReducedMotionEnabled ? 12 : 8,
      useNativeDriver: true,
    });

    this.activeAnimations.set(id, {
      animation,
      startTime: Date.now(),
      priority: 'normal',
      config,
    });

    return { animatedValue, animation };
  }

  public createRotateAnimation(
    id: string,
    from: number,
    to: number,
    config: AnimationConfig = {}
  ) {
    const { duration = 300, easing = Easing.linear } = config;
    const animatedValue = new Animated.Value(from);

    const animation = Animated.timing(animatedValue, {
      toValue: to,
      duration: this.isReducedMotionEnabled ? duration * 0.2 : duration,
      easing: easing as any,
      useNativeDriver: true,
    });

    const interpolated = animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg'],
      extrapolate: 'clamp',
    });

    this.activeAnimations.set(id, {
      animation,
      startTime: Date.now(),
      priority: 'normal',
      config,
    });

    return {
      animatedValue,
      animatedStyle: {
        transform: [{ rotate: interpolated }],
      },
      animation,
    };
  }
}

// Hook for creating optimized animations
export const useOptimizedAnimation = (id: string, config: AnimationConfig = {}) => {
  const [animatedValue, setAnimatedValue] = React.useState(() => 
    new Animated.Value(0)
  );
  const [animation, setAnimation] = React.useState<Animated.CompositeAnimation | null>(null);
  const optimizer = AnimationOptimizer.getInstance();

  const createAnimation = React.useCallback(() => {
    const newAnimatedValue = optimizer.createOptimizedAnimation(id, config);
    setAnimatedValue(newAnimatedValue);
  }, [id, config]);

  useEffect(() => {
    createAnimation();
    return () => {
      optimizer.stopAnimation(id);
    };
  }, [createAnimation, id]);

  const startAnimation = React.useCallback(() => {
    if (animation) {
      animation.start();
    }
  }, [animation]);

  const stopAnimation = React.useCallback(() => {
    if (animation) {
      animation.stop();
    }
  }, [animation]);

  return {
    animatedValue,
    setAnimation,
    startAnimation,
    stopAnimation,
    isEnabled: optimizer.isAnimationEnabled(),
  };
};

// Component for smooth transitions
export const SmoothTransition: React.FC<{
  children: React.ReactNode;
  type?: 'fade' | 'slide' | 'scale';
  duration?: number;
  delay?: number;
  [key: string]: any;
}> = ({ 
  children, 
  type = 'fade', 
  duration = 300, 
  delay = 0,
  ...props 
}) => {
  const [visible, setVisible] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const optimizer = AnimationOptimizer.getInstance();

  useEffect(() => {
    InteractionManager.runAfterInteractions(() => {
      setVisible(true);
      if (type === 'fade') {
        const { animation } = optimizer.createFadeAnimation('transition', 0, 1, { duration });
        setAnimation(animation);
        animation.start();
      } else if (type === 'slide') {
        const { animatedStyle, animation } = optimizer.createSlideAnimation(
          'transition', 
          { x: 0, y: 50 }, 
          { x: 0, y: 0 }, 
          { duration }
        );
        setAnimation(animation);
        animation.start();
      } else if (type === 'scale') {
        const { animation } = optimizer.createScaleAnimation('transition', 0.8, 1, { duration });
        setAnimation(animation);
        animation.start();
      }
    });
  }, [type, duration]);

  const getAnimationStyle = () => {
    if (type === 'fade') {
      return { opacity: fadeAnim };
    } else if (type === 'slide') {
      return { transform: [{ translateY: slideAnim }] };
    } else if (type === 'scale') {
      return { transform: [{ scale: scaleAnim }] };
    }
    return {};
  };

  return (
    <Animated.View
      style={[
        styles.container,
        getAnimationStyle(),
        { opacity: visible ? 1 : 0 },
      ]}
      {...props}
    >
      {children}
    </Animated.View>
  );
};

// Performance monitoring for animations
export const AnimationProfiler: React.FC<{
  animationId: string;
  renderChildren: boolean;
}> = ({ animationId, renderChildren }) => {
  const [metrics, setMetrics] = useState<AnimationMetrics | null>(null);
  const optimizer = AnimationOptimizer.getInstance();

  useEffect(() => {
    const interval = setInterval(() => {
      const newMetrics = optimizer.measureAnimationPerformance(animationId);
      setMetrics(newMetrics);
    }, 100);

    return () => clearInterval(interval);
  }, [animationId]);

  return (
    <View style={styles.profiler}>
      {metrics && (
        <View style={styles.metrics}>
          <Text style={styles.metricText}>
            FPS: {metrics.frameRate}
          </Text>
          <Text style={styles.metricText}>
            Dropped: {metrics.droppedFrames}
          </Text>
          <Text style={styles.metricText}>
            Battery: {metrics.batteryImpact}
          </Text>
        </View>
      )}
      {renderChildren && <View />}
    </View>
  );
};

// Battery-optimized animation presets
export const createBatteryOptimizedAnimation = (
  type: 'loading' | 'transition' | 'feedback' | 'background',
  intensity: 'low' | 'medium' | 'high' = 'medium'
) => {
  const optimizer = AnimationOptimizer.getInstance();
  const baseConfigs = {
    loading: { duration: 2000, easing: Easing.linear },
    transition: { duration: 300, easing: Easing.easeInOut },
    feedback: { duration: 150, easing: Easing.bounce },
    background: { duration: 1000, easing: Easing.easeInOut },
  };

  const intensityMultipliers = {
    low: 0.3,
    medium: 1.0,
    high: 1.5,
  };

  const multiplier = optimizer.isAnimationEnabled() ? intensityMultipliers[intensity] : 0.1;
  const config = baseConfigs[type];

  return {
    ...config,
    duration: Math.round(config.duration * multiplier),
    useNativeDriver: optimizer.isAnimationEnabled(),
  };
};

export const animationOptimizer = AnimationOptimizer.getInstance();

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  profiler: {
    position: 'absolute',
    top: 50,
    left: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 8,
    borderRadius: 4,
  },
  metrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricText: {
    color: 'white',
    fontSize: 10,
    marginRight: 8,
    fontFamily: 'monospace',
  },
});

export default AnimationOptimizer;