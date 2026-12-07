import { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { Section } from '@/components/molecules';

import { allowReminders, sendTestReminder } from './notifications';

/** Estado de los avisos, para el perfil. */
export function ReminderSettings() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const check = () => allowReminders().then(setAllowed, () => setAllowed(false));
    check();
    // Al volver de los ajustes del celular puede haber cambiado.
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => app.remove();
  }, []);

  if (allowed === null) return null;
  return (
    <Section title="Recordatorios">
      {allowed ? (
        <>
          <AppText>Activados para remedios, controles y turnos.</AppText>
          <Button
            title="Probar un aviso"
            variant="secondary"
            onPress={() =>
              sendTestReminder().then(
                () => setMessage('Llega en 5 segundos.'),
                (e: Error) => setMessage(e.message),
              )
            }
          />
        </>
      ) : (
        <>
          <AppText color="danger">Los avisos están desactivados en este celular.</AppText>
          <Button title="Abrir ajustes" onPress={() => Linking.openSettings()} />
        </>
      )}
      {message ? <AppText>{message}</AppText> : null}
    </Section>
  );
}
