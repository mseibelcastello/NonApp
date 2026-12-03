import { useState } from 'react';

import { AppText, Button } from '@/components/atoms';
import { FormField, ListItem } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { listContacts, listProfessionals } from '@/db';
import { useFocusQuery } from '@/hooks/use-focus-query';
import { sendWhatsApp } from '@/services/whatsapp';
import type { SQLiteDatabase } from 'expo-sqlite';

async function listRecipients(db: SQLiteDatabase) {
  const contacts = await listContacts(db);
  const professionals = await listProfessionals(db);
  return [
    ...contacts.map((c) => ({ key: `c${c.id}`, name: c.nombre, detail: c.vinculo, phone: c.telefono })),
    ...professionals
      .filter((p) => p.telefono)
      .map((p) => ({ key: `p${p.id}`, name: p.nombre, detail: p.especialidad, phone: p.telefono! })),
  ];
}

export default function MessageScreen() {
  const { data, error } = useFocusQuery(listRecipients);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const empty = !message.trim();

  const send = (phone?: string) =>
    sendWhatsApp(message, phone).catch(() => setFailure('No se pudo abrir WhatsApp.'));

  return (
    <FormTemplate>
      <FormField label="Mensaje" placeholder="Escribí el mensaje..." value={message} onChangeText={setMessage} multiline />
      <Button title="Elegir en WhatsApp" disabled={empty} onPress={() => send()} />
      {failure || error ? <AppText color="danger">{failure ?? error}</AppText> : null}
      <AppText variant="subtitle">O enviar a un contacto</AppText>
      {data?.map((r) => (
        <ListItem
          key={r.key}
          title={r.name}
          subtitle={r.detail ?? undefined}
          trailing={<Button title="Enviar" disabled={empty} onPress={() => send(r.phone)} />}
        />
      ))}
    </FormTemplate>
  );
}
