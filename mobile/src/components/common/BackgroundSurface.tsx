import { memo, useId } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { BackgroundSpec } from '../../theme/themeTypes';

type BackgroundSurfaceProps = {
  spec: BackgroundSpec;
  borderRadius?: number;
  style?: ViewStyle;
};

/**
 * Renders solid or multi-direction gradient backgrounds consistently across
 * Android, iOS, and Web using react-native-svg without external native deps.
 */
export const BackgroundSurface = memo(function BackgroundSurface({
  spec,
  borderRadius = 0,
  style,
}: BackgroundSurfaceProps): React.JSX.Element {
  const gradId = useId().replace(/:/g, '');

  if (spec.mode !== 'gradient') {
    return (
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: spec.solidColor, borderRadius },
          style,
        ]}
      />
    );
  }

  const coords =
    spec.gradientDirection === 'horizontal'
      ? { x1: '0%', y1: '0%', x2: '100%', y2: '0%' }
      : spec.gradientDirection === 'vertical'
      ? { x1: '0%', y1: '0%', x2: '0%', y2: '100%' }
      : { x1: '0%', y1: '0%', x2: '100%', y2: '100%' };

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { overflow: 'hidden', borderRadius },
        style,
      ]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient
            id={`bg_${gradId}`}
            x1={coords.x1}
            y1={coords.y1}
            x2={coords.x2}
            y2={coords.y2}
          >
            <Stop offset="0%" stopColor={spec.gradientStart} stopOpacity="1" />
            <Stop offset="100%" stopColor={spec.gradientEnd} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect
          x="0"
          y="0"
          width="100"
          height="100"
          fill={`url(#bg_${gradId})`}
        />
      </Svg>
    </View>
  );
});
