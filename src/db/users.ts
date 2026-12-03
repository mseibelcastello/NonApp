import type { SQLiteDatabase } from 'expo-sqlite';

export async function saveUser(db: SQLiteDatabase, user: { name: string; email: string }) {
  await db.runAsync(
    'INSERT INTO usuario (nombre, email) VALUES (?, ?) ON CONFLICT(email) DO UPDATE SET nombre = excluded.nombre WHERE nombre <> excluded.nombre',
    user.name,
    user.email,
  );
}
