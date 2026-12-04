import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  background: '#f8f5ee',
  white: '#fffefa',
  ink: '#211b19',
  muted: '#6e605a',
  border: '#e8e0d7',
  red: '#b4072f',
  darkRed: '#970329',
  photo: '#f0e5d5',
};

export const fonts = {
  body: 'Manrope_400Regular',
  medium: 'Manrope_600SemiBold',
  bold: 'Manrope_800ExtraBold',
  display: 'Oswald_700Bold',
};

export function Copy({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.copy, style]}>{children}</Text>;
}

export function Heading({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text accessibilityRole="header" style={[styles.heading, style]}>{children}</Text>;
}

export function Button({
  children, onPress, label, variant = 'red', disabled, style,
}: {
  children: ReactNode;
  onPress: () => void;
  label?: string;
  variant?: 'red' | 'light' | 'outline';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const foreground = variant === 'red' ? colors.white : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[variant], style, pressed && styles.pressed, disabled && styles.disabled]}
    >
      {typeof children === 'string' ? <Copy style={[styles.buttonText, { color: foreground }]}>{children}</Copy> : children}
    </Pressable>
  );
}

export function Logo() {
  return (
    <View style={styles.logo}>
      <View style={styles.mark} importantForAccessibility="no">
        <View style={styles.stripe} />
        <View style={styles.stripe} />
        <View style={styles.stripe} />
      </View>
      <Text style={styles.logoText}>ХРУСТ</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  copy: { fontFamily: fonts.body, color: colors.ink, fontSize: 14, lineHeight: 20 },
  heading: { fontFamily: fonts.display, color: colors.ink, fontSize: 36, lineHeight: 42, letterSpacing: -0.5 },
  button: {
    minHeight: 46, borderRadius: 10, paddingHorizontal: 17, paddingVertical: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9,
  },
  buttonText: { fontFamily: fonts.bold, fontSize: 14 },
  red: { backgroundColor: colors.red },
  light: { backgroundColor: colors.white },
  outline: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.55 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  mark: {
    height: 32, width: 35, borderRadius: 7, backgroundColor: colors.red,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3,
  },
  stripe: { width: 3, height: 16, backgroundColor: colors.white, borderRadius: 1, transform: [{ skewX: '-18deg' }] },
  logoText: { color: colors.ink, fontFamily: fonts.display, fontSize: 29, lineHeight: 36, letterSpacing: 0.35 },
});
