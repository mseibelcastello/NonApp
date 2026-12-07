import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Icon, type IconName } from '@/components/atoms';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const TABS: Record<string, { label: string; icon: IconName; raised?: boolean }> = {
  medicamentos: { label: 'Remedios', icon: 'pill' },
  tomas: { label: 'Tomas', icon: 'takes' },
  index: { label: 'Inicio', icon: 'home', raised: true },
  red: { label: 'Contactos', icon: 'people' },
  perfil: { label: 'Perfil', icon: 'person' },
};

/** Barra flotante con el inicio al centro. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { backgroundColor: theme.background, paddingBottom: insets.bottom + Spacing.sm }]}>
      <View style={[styles.bar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          if (!tab) return null;
          const focused = state.index === index;
          const color = focused ? 'primary' : 'textSecondary';
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              style={styles.tab}
              onPress={() => {
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}>
              {tab.raised ? (
                <View style={[styles.raised, { backgroundColor: theme.primary, borderColor: theme.background }]}>
                  <Icon name={tab.icon} size={30} color="onPrimary" />
                </View>
              ) : (
                <Icon name={tab.icon} color={color} />
              )}
              <AppText variant="small" color={color} numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.label}>
                {tab.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: Spacing.sm, paddingTop: Spacing.lg },
  bar: { flexDirection: 'row', borderRadius: Radius.full, borderWidth: 1, paddingVertical: Spacing.xs },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', minHeight: TouchTarget, gap: 2 },
  raised: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 4,
    marginTop: -32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 12 },
});
