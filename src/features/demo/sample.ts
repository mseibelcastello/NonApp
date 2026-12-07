import type { SQLiteDatabase } from 'expo-sqlite';

import { saveAppointment, saveCare, saveCenter, saveProfessional, listCenters, listProfessionals } from '@/db';
import { localDateTime } from '@/features/medications/logic';
import { addDays } from '@/features/medications/treatment';

/** Datos inventados con fechas pasadas, para probar la confirmación. Solo en modo prueba. */
export async function addPastSamples(db: SQLiteDatabase) {
  const today = localDateTime(new Date()).slice(0, 10);
  const professionalName = 'Dra. Ejemplo (prueba)';
  const centerName = 'Centro de prueba';

  const professional = async () => (await listProfessionals(db)).find((p) => p.nombre === professionalName);
  if (!(await professional())) {
    await saveProfessional(db, null, {
      nombre: professionalName,
      especialidad: 'Clínica',
      telefono: null,
      establecimiento_atencion: null,
    });
  }
  await saveAppointment(db, null, {
    profesional_id: (await professional())!.id,
    fecha_hora: `${addDays(today, -1)}T10:00`,
    observacion: 'Turno de prueba',
  });

  const center = async () => (await listCenters(db)).find((c) => c.nombre === centerName);
  if (!(await center())) await saveCenter(db, null, { nombre: centerName, direccion: null, telefono: null });
  await saveCare(
    db,
    null,
    {
      centro_id: (await center())!.id,
      tipo: 'Kinesiología de prueba',
      dias_semana: '1,2,3,4,5,6,7',
      hora: '10:00',
      sesiones_autorizadas: 5,
      observacion: null,
    },
    `${addDays(today, -2)}T00:00`,
  );
}
