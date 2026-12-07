import { useState } from 'react';

import { AppText, Button } from '@/components/atoms';
import { FormField, ListItem } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { listContacts, listProfessionals } from '@/db';
import { normalizePhone } from '@/features/contacts/phone';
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
  /** A quiénes ya se les abrió el chat con este mensaje. */
  const [sent, setSent] = useState<string[]>([]);
  const empty = !message.trim();

  async function send(key: string, phone?: string) {
    setFailure(null);
    try {
      await sendWhatsApp(message, phone);
      setSent((current) => (current.includes(key) ? current : [...current, key]));
    } catch {
      setFailure('No se pudo abrir WhatsApp.');
    }
  }

  function changeMessage(text: string) {
    setMessage(text);
    setSent([]);
  }

  return (
    <FormTemplate>
      <FormField label="Mensaje" placeholder="Escribí el mensaje..." value={message} onChangeText={changeMessage} multiline />
      <Button
        title={sent.includes('choose') ? '✓ Enviado · Elegir otra vez' : 'Elegir en WhatsApp'}
        disabled={empty}
        onPress={() => send('choose')}
      />
      {failure || error ? <AppText color="danger">{failure ?? error}</AppText> : null}
      <AppText variant="subtitle">O enviar a un contacto</AppText>
      {data?.map((r) => (
        <ListItem
          key={r.key}
          title={r.name}
          subtitle={r.detail ?? undefined}
          trailing={
            <Button
              title={sent.includes(r.key) ? '✓ Enviado' : 'Enviar'}
              variant={sent.includes(r.key) ? 'secondary' : 'primary'}
              disabled={empty}
              onPress={() => send(r.key, normalizePhone(r.phone) || r.phone)}
            />
          }
        />
      ))}
    </FormTemplate>
  );
}
