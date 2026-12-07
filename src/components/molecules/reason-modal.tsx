import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Button, Input } from '@/components/atoms';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const COMMON = ['Se sentía mal', 'No tenía quién la lleve', 'Se olvidó'];

export type ReasonModalProps = {
  /** Con motivo vacío si se guarda sin escribir nada. */
  onSave: (reason: string) => void;
  onCancel: () => void;
};

/** Pregunta por qué faltó. Montarlo solo mientras se está preguntando. */
export function ReasonModal({ onSave, onCancel }: ReasonModalProps) {
  const theme = useTheme();
  const [reason, setReason] = useState('');
  return (
    <Modal transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <ScrollView
          style={[styles.box, { backgroundColor: theme.background }]}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          <AppText variant="subtitle">¿Por qué faltó?</AppText>
          {COMMON.map((option) => (
            <Button
              key={option}
              title={reason === option ? `✓ ${option}` : option}
              variant={reason === option ? 'primary' : 'secondary'}
              onPress={() => setReason(option)}
            />
          ))}
          <Input
            accessibilityLabel="Otro motivo"
            placeholder="Otro motivo..."
            value={COMMON.includes(reason) ? '' : reason}
            onChangeText={setReason}
          />
          <Button title="Guardar que faltó" onPress={() => onSave(reason.trim())} />
          <Button title="Volver" variant="secondary" onPress={onCancel} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: Spacing.lg, backgroundColor: 'rgba(0,0,0,0.6)' },
  box: { flexGrow: 0, borderRadius: Radius.md },
  content: { gap: Spacing.sm, padding: Spacing.lg },
});
