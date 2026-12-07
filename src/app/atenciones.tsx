import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { Radius, Spacing } from '@/constants/theme';
import { listCare } from '@/db';
import { progress } from '@/features/care/logic';
import { describeDays } from '@/features/medications/logic';
import { useFocusQuery } from '@/hooks/use-focus-query';
import { useTheme } from '@/hooks/use-theme';

export default function CareListScreen() {
  const theme = useTheme();
  const { data, error } = useFocusQuery(listCare);

  return (
    <FormTemplate>
      <Button icon="care" title="Nueva atención" onPress={() => router.push('/editar-atencion')} />
      <Button title="Centros" variant="secondary" onPress={() => router.push('/centros')} />
      {error ? <AppText color="danger">{error}</AppText> : null}
      {data?.length === 0 ? <EmptyState message="Todavía no hay atenciones, como kinesiología." /> : null}
      {data?.map((c) => {
        const { count, note } = progress(c.realizadas, c.sesiones_autorizadas);
        return (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/atencion', params: { id: c.id } })}
            style={({ pressed }) => [styles.item, { backgroundColor: theme.surface, opacity: pressed ? 0.7 : 1 }]}>
            <View style={styles.what}>
              <AppText variant="subtitle">{c.tipo}</AppText>
              <AppText>{c.centro}</AppText>
              <AppText variant="small" color="textSecondary">
                {[c.dias_semana ? describeDays(c.dias_semana) : null, c.hora].filter(Boolean).join(' · ')}
              </AppText>
            </View>
            <View style={styles.progress}>
              <AppText variant="subtitle" color="primary">{count}</AppText>
              <AppText variant="small" color="textSecondary" style={styles.center}>{note}</AppText>
            </View>
          </Pressable>
        );
      })}
    </FormTemplate>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, borderRadius: Radius.md },
  what: { flex: 1, gap: Spacing.xs },
  progress: { alignItems: 'center', maxWidth: 110 },
  center: { textAlign: 'center' },
});
