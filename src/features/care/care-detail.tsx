import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, Icon } from '@/components/atoms';
import { CallButton } from '@/components/molecules';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import type { Care, Session } from '@/db';
import { formatDay } from '@/features/appointments/logic';
import { describeDays } from '@/features/medications/logic';
import { useTheme } from '@/hooks/use-theme';

import { progress, SESSION_LABELS } from './logic';

export type CareDetailProps = {
  care: Care;
  sessions: Session[];
  /** Sin id, una sesión nueva. */
  onSession: (id?: number) => void;
  onEdit: () => void;
};

export function CareDetail({ care: c, sessions, onSession, onEdit }: CareDetailProps) {
  const theme = useTheme();
  const { count, note } = progress(c.realizadas, c.sesiones_autorizadas);
  const schedule = [c.dias_semana ? describeDays(c.dias_semana) : null, c.hora].filter(Boolean).join(' · ');

  return (
    <>
      <View style={[styles.block, styles.center, { backgroundColor: theme.surface }]}>
        <AppText color="primary" style={styles.count}>{count}</AppText>
        <AppText variant="subtitle">{note}</AppText>
      </View>
      <View style={[styles.block, styles.row, { backgroundColor: theme.surface }]}>
        <View style={styles.what}>
          <AppText variant="subtitle">{c.centro}</AppText>
          {schedule ? <AppText>{schedule}</AppText> : null}
          {c.direccion ? <AppText variant="small" color="textSecondary">{c.direccion}</AppText> : null}
          {c.observacion ? <AppText variant="small">{c.observacion}</AppText> : null}
        </View>
        {c.telefono ? <CallButton phone={c.telefono} name={c.centro} /> : null}
      </View>
      <Button icon="takes" title="Registrar sesión" onPress={() => onSession()} />
      {sessions.length ? <AppText variant="subtitle">Sesiones</AppText> : null}
      <View>
        {sessions.map((s) => (
          <Pressable
            key={s.id}
            accessibilityRole="button"
            accessibilityHint="Editar la sesión"
            onPress={() => onSession(s.id)}
            style={[styles.session, { borderBottomColor: theme.surface }]}>
            <View style={styles.what}>
              <AppText>{formatDay(s.fecha_hora)} · {s.fecha_hora.slice(11)}</AppText>
              <AppText variant="small" color={s.estado === 'realizada' ? 'done' : 'late'}>
                {SESSION_LABELS[s.estado]}
              </AppText>
              {s.observacion ? (
                <AppText variant="small" color="textSecondary" numberOfLines={1}>{s.observacion}</AppText>
              ) : null}
            </View>
            <Icon name="edit" size={20} color="primary" />
          </Pressable>
        ))}
      </View>
      <Button icon="edit" title="Editar atención" variant="secondary" onPress={onEdit} />
    </>
  );
}

const styles = StyleSheet.create({
  block: { padding: Spacing.md, borderRadius: Radius.md },
  center: { alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  what: { flex: 1 },
  count: { fontSize: 44, fontWeight: '700' },
  session: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: TouchTarget,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
});
