import { FlatList, StyleSheet, type FlatListProps } from 'react-native';

import { EmptyState, ListItem, type ListItemProps } from '@/components/molecules';
import { Spacing } from '@/constants/theme';

export type ItemListEntry = ListItemProps & { id: string };

export type ItemListProps = Omit<FlatListProps<ItemListEntry>, 'data' | 'renderItem'> & {
  items: readonly ItemListEntry[];
  emptyMessage: string;
};

export function ItemList({ items, emptyMessage, contentContainerStyle, ...rest }: ItemListProps) {
  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item: { id, ...props } }) => <ListItem {...props} />}
      ListEmptyComponent={<EmptyState message={emptyMessage} />}
      contentContainerStyle={[styles.content, contentContainerStyle]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.sm, padding: Spacing.md },
});
