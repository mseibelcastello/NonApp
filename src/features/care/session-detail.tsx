import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Badge, Button } from '@/components/atoms';
import { CallButton, ObservationField, ReasonModal, Section } from '@/components/molecules';
import { Radius, Spacing } from '@/constants/theme';
import { saveSession, type Care, type Session, type SessionState } from '@/db';
import { formatDay } from '@/features/appointments/logic';
import { useTheme } from '@/hooks/use-theme';

import { progress, SESSION_LABELS } from './logic';

export type SessionDetailProps = {
  care: Care;
  /** AAAA-MM-DDTHH:MM */
  date: string;
  /** `null` si todavía no se dijo qué pasó. */
  session: Session | null;
  onChange: () => void;
  onEdit: (id: number) => void;
  onCare: () => void;
};

export function SessionDetail({ care, date, session, onChange, onEdit, onCare }: SessionDetailProps) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const { count, note: left } = progress(care.realizadas, care.sesiones_autorizadas);

  async function record(state: SessionState, reason = '') {
    setBusy(true);
    setError(null);
    try {
      await saveSession(db, null, {
        atencion_id: care.id,
        fecha_hora: date,
        estado: state,
        observacion: [reason, note.trim()].filter(Boolean).join('. ') || null,
      });
      onChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
    setBusy(false);
  }

  return (
    <>
      <View style={[styles.card, { backgroundColor: theme.surface }]}>
        <AppText variant="subtitle">{formatDay(date)}</AppText>
        {care.hora ? <AppText variant="title" color="primary">{date.slice(11)}</AppText> : null}
        <AppText variant="title">{care.tipo}</AppText>
        <View style={styles.center}>
          <View style={styles.where}>
            <AppText variant="subtitle">{care.centro}</AppText>
            {care.direccion ? <AppText color="textSecondary">{care.direccion}</AppText> : null}
          </View>
          {care.telefono ? <CallButton phone={care.telefono} name={care.centro} /> : null}
        </View>
        <AppText color="textSecondary">
          {count} · {left}
        </AppText>
        {session ? (
          <Badge label={SESSION_LABELS[session.estado]} tone={session.estado === 'realizada' ? 'done' : 'late'} />
        ) : null}
        {session?.observacion ? <AppText>{session.observacion}</AppText> : null}
      </View>

      {session ? (
        <Button icon="edit" title="Cambiar lo registrado" onPress={() => onEdit(session.id)} />
      ) : (
        <Section title="¿Qué pasó?">
          <ObservationField value={note} onChangeText={setNote} />
          <Button title={SESSION_LABELS.realizada} disabled={busy} onPress={() => record('realizada')} />
          <Button title={SESSION_LABELS.ausente} variant="secondary" disabled={busy} onPress={() => setAsking(true)} />
          <Button title={SESSION_LABELS.cancelada} variant="secondary" disabled={busy} onPress={() => record('cancelada')} />
          <AppText color="textSecondary">Solo “Asistió” descuenta una sesión.</AppText>
        </Section>
      )}
      {asking ? (
        <ReasonModal
          onCancel={() => setAsking(false)}
          onSave={(reason) => {
            setAsking(false);
            record('ausente', reason);
          }}
        />
      ) : null}
      {error ? <AppText color="danger">{error}</AppText> : null}
      <Button title="Ver la atención completa" variant="secondary" onPress={onCare} />
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.md },
  center: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  where: { flex: 1 },
});
