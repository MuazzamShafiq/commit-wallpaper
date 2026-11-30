import { StyleSheet, View } from 'react-native';

/** Simple icons drawn with views, so the app needs no icon font. */

type IconProps = { size?: number; color?: string };

/** Four corner brackets: "open full screen". */
export function ExpandIcon({ size = 16, color = '#FFFFFF' }: IconProps) {
  const arm = Math.round(size * 0.38);
  const corner = (position: object, edges: object) => (
    <View
      style={[styles.corner, { width: arm, height: arm, borderColor: color }, position, edges]}
    />
  );
  return (
    <View style={{ width: size, height: size }}>
      {corner({ top: 0, left: 0 }, { borderTopWidth: 2, borderLeftWidth: 2 })}
      {corner({ top: 0, right: 0 }, { borderTopWidth: 2, borderRightWidth: 2 })}
      {corner({ bottom: 0, left: 0 }, { borderBottomWidth: 2, borderLeftWidth: 2 })}
      {corner({ bottom: 0, right: 0 }, { borderBottomWidth: 2, borderRightWidth: 2 })}
    </View>
  );
}

/** An X: "close". */
export function CloseIcon({ size = 16, color = '#FFFFFF' }: IconProps) {
  const bar = {
    width: size * 1.2,
    height: 2,
    backgroundColor: color,
    position: 'absolute' as const,
  };
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[bar, { transform: [{ rotate: '45deg' }] }]} />
      <View style={[bar, { transform: [{ rotate: '-45deg' }] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
  },
});

/** A check mark: "apply". */
export function CheckIcon({ size = 16, color = '#FFFFFF' }: IconProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.42,
          height: size * 0.8,
          marginTop: -size * 0.14,
          borderRightWidth: 2.5,
          borderBottomWidth: 2.5,
          borderColor: color,
          transform: [{ rotate: '45deg' }],
        }}
      />
    </View>
  );
}

/** A horizontal bar: "smaller". */
export function MinusIcon({ size = 16, color = '#FFFFFF' }: IconProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.8, height: 2, backgroundColor: color }} />
    </View>
  );
}

/** A plus: "bigger". */
export function PlusIcon({ size = 16, color = '#FFFFFF' }: IconProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{ width: size * 0.8, height: 2, backgroundColor: color, position: 'absolute' }}
      />
      <View
        style={{ width: 2, height: size * 0.8, backgroundColor: color, position: 'absolute' }}
      />
    </View>
  );
}

/** A chevron pointing up or down: "move up" / "move down". */
export function ChevronIcon({
  size = 16,
  color = '#FFFFFF',
  direction,
}: IconProps & { direction: 'up' | 'down' }) {
  const arm = size * 0.5;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: arm,
          height: arm,
          marginTop: direction === 'up' ? arm * 0.4 : -arm * 0.4,
          borderColor: color,
          borderTopWidth: direction === 'up' ? 2 : 0,
          borderLeftWidth: direction === 'up' ? 2 : 0,
          borderBottomWidth: direction === 'down' ? 2 : 0,
          borderRightWidth: direction === 'down' ? 2 : 0,
          transform: [{ rotate: '45deg' }],
        }}
      />
    </View>
  );
}
