import { router } from 'expo-router';

import { Card } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';

export default function NetworkScreen() {
  return (
    <FormTemplate>
      <Card icon="people" title="Familia y contactos" subtitle="Teléfonos de las personas cercanas"
        onPress={() => router.push('/contactos')} />
      <Card icon="doctor" title="Profesionales" subtitle="Médicos, kinesiólogos y otros"
        onPress={() => router.push('/profesionales')} />
      <Card icon="care" title="Centros" subtitle="Donde se hacen las atenciones externas"
        onPress={() => router.push('/centros')} />
      <Card icon="chat" title="Mensaje por WhatsApp" subtitle="Escribir y enviar a un contacto"
        onPress={() => router.push('/mensaje')} />
    </FormTemplate>
  );
}
