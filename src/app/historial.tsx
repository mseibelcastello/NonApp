import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';
import { FlatList, StyleSheet } from 'react-native';

import { EmptyState } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { Spacing } from '@/constants/theme';
import { listControls, type ControlType } from '@/db';
import { ControlRow } from '@/features/controls/control-row';
import { KINDS } from '@/features/controls/logic';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function HistoryScreen() {
  const { tipo } = useLocalSearchParams<{ tipo: ControlType }>();
  const load = useCallback((db: SQLiteDatabase) => listControls(db, tipo), [tipo]);
  const { data, error } = useFocusQuery(load);

  return (
    <ScreenTemplate>
      <Stack.Screen options={{ title: `Historial de ${KINDS[tipo].label.toLowerCase()}` }} />
      <FlatList
        data={data ?? []}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={styles.content}
        ListEmptyComponent={<EmptyState message={error ?? 'Todavía no hay registros.'} />}
        renderItem={({ item }) => (
          <ControlRow
            control={item}
            onPress={() => router.push({ pathname: '/control', params: { tipo, id: item.id } })}
          />
        )}
      />
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md },
});
