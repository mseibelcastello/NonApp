import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { PixelRatio, Platform, StyleSheet } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ICONS = {
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  pill: { ios: 'pills.fill', android: 'medication', web: 'medication' },
  takes: { ios: 'checklist', android: 'checklist', web: 'checklist' },
  people: { ios: 'person.2.fill', android: 'group', web: 'group' },
  person: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
  doctor: { ios: 'stethoscope', android: 'stethoscope', web: 'stethoscope' },
  chat: { ios: 'message.fill', android: 'chat', web: 'chat' },
  scan: { ios: 'barcode.viewfinder', android: 'barcode_scanner', web: 'barcode_scanner' },
  buy: { ios: 'cart.badge.plus', android: 'add_shopping_cart', web: 'add_shopping_cart' },
  count: { ios: 'number.square', android: 'inventory_2', web: 'inventory_2' },
  extra: { ios: 'plus.circle', android: 'add_circle', web: 'add_circle' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  vitals: { ios: 'heart.text.square', android: 'monitor_heart', web: 'monitor_heart' },
  drop: { ios: 'drop.fill', android: 'water_drop', web: 'water_drop' },
  scale: { ios: 'scalemass.fill', android: 'monitor_weight', web: 'monitor_weight' },
  chart: { ios: 'chart.xyaxis.line', android: 'show_chart', web: 'show_chart' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  phone: { ios: 'phone.fill', android: 'call', web: 'call' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  care: { ios: 'figure.walk', android: 'physical_therapy', web: 'physical_therapy' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24, color = 'text' }: { name: IconName; size?: number; color?: ThemeColor }) {
  const theme = useTheme();
  // En Android el ícono es una letra y crece con el tamaño de letra del sistema: se compensa.
  const glyph = Platform.OS === 'android' ? size / PixelRatio.getFontScale() : size;
  return (
    <SymbolView
      name={ICONS[name]}
      size={glyph}
      tintColor={theme[color]}
      style={[styles.box, { width: size, height: size }]}
    />
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});
