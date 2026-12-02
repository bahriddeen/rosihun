import { View } from 'react-native';

/** The round mark of a radio choice (Fonts.dc.html, Paywall.dc.html): a ring, filled when chosen. */
export function RadioDot({ on }: { on: boolean }) {
  return (
    <View
      className={`items-center justify-center rounded-full ${on ? 'border-primary' : 'border-line-strong'}`}
      style={{ width: 22, height: 22, borderWidth: on ? 2 : 1.5 }}
    >
      {on ? <View className="rounded-full bg-primary" style={{ width: 10, height: 10 }} /> : null}
    </View>
  );
}
