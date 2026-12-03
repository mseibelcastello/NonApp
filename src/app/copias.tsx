import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { ItemList } from '@/components/organisms';
import { ListTemplate } from '@/components/templates';
import { listBackups, useSync } from '@/features/sync';
import type { DriveFile } from '@/services/drive';

export default function BackupsScreen() {
  const { restore } = useSync();
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [message, setMessage] = useState('Buscando copias...');

  useEffect(() => {
    listBackups()
      .then((found) => {
        setFiles(found);
        setMessage('Todavía no hay copias.');
      })
      .catch((error: Error) => setMessage(error.message));
  }, []);

  function confirm(file: DriveFile) {
    Alert.alert('Restaurar copia', `Se reemplazarán los datos actuales por "${file.name}".`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Restaurar',
        style: 'destructive',
        onPress: () => {
          router.back();
          restore(file.id);
        },
      },
    ]);
  }

  return (
    <ListTemplate>
      <ItemList
        emptyMessage={message}
        items={files.map((file) => ({
          id: file.id,
          title: new Date(file.createdTime).toLocaleString('es-AR'),
          subtitle: file.name,
          onPress: () => confirm(file),
        }))}
      />
    </ListTemplate>
  );
}
