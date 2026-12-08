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

/** An eight-tooth gear: "settings". `holeColor` should match whatever is behind the icon. */
export function GearIcon({
  size = 20,
  color = '#FFFFFF',
  holeColor = '#000000',
}: IconProps & { holeColor?: string }) {
  const tooth = {
    position: 'absolute' as const,
    width: size * 0.24,
    height: size,
    borderRadius: size * 0.07,
    backgroundColor: color,
  };
  const disc = (diameter: number, backgroundColor: string) => ({
    position: 'absolute' as const,
    width: diameter,
    height: diameter,
    borderRadius: diameter / 2,
    backgroundColor,
  });
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {[0, 45, 90, 135].map((angle) => (
        <View key={angle} style={[tooth, { transform: [{ rotate: `${angle}deg` }] }]} />
      ))}
      <View style={disc(size * 0.74, color)} />
      <View style={disc(size * 0.34, holeColor)} />
    </View>
  );
}

/**
 * A three-quarter circle with an arrowhead, turning anticlockwise: "reset". `maskColor` should match
 * whatever is behind the icon; it hides the ring's top-right quarter (one border color all round
 * avoids the seams Android draws where differently colored borders meet).
 */
export function ResetIcon({
  size = 16,
  color = '#FFFFFF',
  maskColor = '#000000',
}: IconProps & { maskColor?: string }) {
  const stroke = 2;
  const head = size * 0.24;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: stroke,
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: size / 2,
          top: -1,
          width: size / 2 + 1,
          height: size / 2 + 1,
          backgroundColor: maskColor,
        }}
      />
      {/* Arrowhead on the arc's end at three o'clock, pointing up. */}
      <View
        style={{
          position: 'absolute',
          left: size - stroke / 2 - head,
          top: size / 2 - head * 1.4 + 1,
          width: 0,
          height: 0,
          borderLeftWidth: head,
          borderRightWidth: head,
          borderBottomWidth: head * 1.4,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: color,
        }}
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
