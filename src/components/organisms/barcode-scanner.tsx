import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type BarcodeScannerProps = {
  onScanned: (code: string) => void;
  onClose: () => void;
};

/** Cámara a pantalla completa. Se monta solo mientras se escanea y avisa una única vez. */
export function BarcodeScanner({ onScanned, onClose }: BarcodeScannerProps) {
  const theme = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const done = useRef(false);

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: theme.background }]}>
        {permission?.granted ? (
          <>
            <AppText variant="subtitle">Apuntá al código de barras de la caja</AppText>
            <CameraView
              style={styles.camera}
              barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'datamatrix'] }}
              onBarcodeScanned={({ data }) => {
                if (done.current || !data) return;
                done.current = true;
                onScanned(data);
              }}
            />
          </>
        ) : (
          <>
            <AppText>Para escanear hace falta permiso para usar la cámara.</AppText>
            {permission?.canAskAgain === false ? (
              <AppText>Activalo desde los ajustes del celular.</AppText>
            ) : (
              <Button title="Permitir cámara" onPress={requestPermission} />
            )}
          </>
        )}
        <Button title="Cancelar" variant="secondary" onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', gap: Spacing.md, padding: Spacing.lg },
  camera: { flex: 1 },
});
