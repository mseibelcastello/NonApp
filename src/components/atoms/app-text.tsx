import { StyleSheet, Text, type TextProps } from 'react-native';

import { FontSize, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type AppTextProps = TextProps & {
  variant?: 'title' | 'subtitle' | 'body' | 'small';
  color?: ThemeColor;
};

export function AppText({ variant = 'body', color = 'text', style, ...rest }: AppTextProps) {
  const theme = useTheme();
  return <Text style={[styles[variant], { color: theme[color] }, style]} {...rest} />;
}

const styles = StyleSheet.create({
  title: { fontSize: FontSize.title, fontWeight: '700' },
  subtitle: { fontSize: FontSize.subtitle, fontWeight: '600' },
  body: { fontSize: FontSize.body },
  small: { fontSize: FontSize.small },
});
