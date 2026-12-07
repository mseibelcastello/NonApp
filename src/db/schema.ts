// Versión 1 del esquema. No editar una vez usada: los cambios van como migración nueva.
export const SCHEMA_V1 = `
CREATE TABLE usuario (
  id      INTEGER PRIMARY KEY,
  nombre  TEXT NOT NULL,
  email   TEXT NOT NULL UNIQUE
);

-- WITHOUT ROWID: obliga a indicar el DNI (SQLite no lo autogenera)
CREATE TABLE anciana (
  dni                   INTEGER NOT NULL PRIMARY KEY CHECK (dni > 0),
  usuario_id            INTEGER NOT NULL REFERENCES usuario(id),
  nombre                TEXT NOT NULL,
  fecha_nacimiento      TEXT NOT NULL,
  grupo_sanguineo       TEXT NOT NULL CHECK (grupo_sanguineo IN ('A+','A-','B+','B-','AB+','AB-','0+','0-')),
  alergias              TEXT,
  obra_social           TEXT,
  establecimiento_salud TEXT    -- de cabecera
) WITHOUT ROWID;

CREATE TABLE contacto (
  id            INTEGER PRIMARY KEY,
  anciana_dni INTEGER NOT NULL REFERENCES anciana(dni) ON UPDATE CASCADE,
  nombre        TEXT NOT NULL,
  vinculo       TEXT,
  telefono      TEXT NOT NULL
);

CREATE TABLE profesional (
  id           INTEGER PRIMARY KEY,
  anciana_dni INTEGER NOT NULL REFERENCES anciana(dni) ON UPDATE CASCADE,
  nombre       TEXT NOT NULL,
  especialidad TEXT,
  telefono     TEXT,
  establecimiento_atencion TEXT
);

CREATE TABLE medicamento (
  id                  INTEGER PRIMARY KEY,
  anciana_dni INTEGER NOT NULL REFERENCES anciana(dni) ON UPDATE CASCADE,
  nombre              TEXT NOT NULL,
  dosis_toma          REAL NOT NULL CHECK (dosis_toma > 0),
  unidad              TEXT NOT NULL,
  codigo_barras       TEXT UNIQUE,   -- para reconocer la caja al escanear
  unidades_por_caja   REAL CHECK (unidades_por_caja > 0),
  stock_actual        REAL NOT NULL DEFAULT 0,  -- puede quedar negativo: indica un desfasaje
  stock_minimo        REAL NOT NULL DEFAULT 0 CHECK (stock_minimo >= 0),
  fecha_inicio        TEXT,
  fecha_fin           TEXT,
  activo              INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0,1)),
  observacion         TEXT
);

CREATE TABLE horario (
  id             INTEGER PRIMARY KEY,
  medicamento_id INTEGER NOT NULL REFERENCES medicamento(id),
  hora           TEXT NOT NULL,   -- HH:MM
  dias_semana    TEXT NOT NULL    -- 1=lunes ... 7=domingo, ej. '1,3,5'
);

CREATE TABLE toma (
  id              INTEGER PRIMARY KEY,
  medicamento_id  INTEGER NOT NULL REFERENCES medicamento(id),
  horario_id      INTEGER REFERENCES horario(id) ON DELETE SET NULL,
  programada_para TEXT,
  registrada_en   TEXT NOT NULL,
  estado          TEXT NOT NULL CHECK (estado IN ('dada','pospuesta','omitida','exceso')),
  cantidad        REAL NOT NULL DEFAULT 0 CHECK (cantidad >= 0),
  motivo          TEXT,
  observacion     TEXT
);

CREATE TABLE movimiento_stock (
  id             INTEGER PRIMARY KEY,
  medicamento_id INTEGER NOT NULL REFERENCES medicamento(id),
  toma_id        INTEGER REFERENCES toma(id) ON DELETE SET NULL,
  tipo           TEXT NOT NULL CHECK (tipo IN ('reposicion','consumo','ajuste')),
  cantidad       REAL NOT NULL,   -- positiva suma, negativa resta
  fecha          TEXT NOT NULL,
  motivo         TEXT,
  observacion    TEXT
);

-- stock_actual se actualiza solo a partir de los movimientos
CREATE TRIGGER stock_alta AFTER INSERT ON movimiento_stock BEGIN
  UPDATE medicamento SET stock_actual = stock_actual + NEW.cantidad WHERE id = NEW.medicamento_id;
END;
CREATE TRIGGER stock_baja AFTER DELETE ON movimiento_stock BEGIN
  UPDATE medicamento SET stock_actual = stock_actual - OLD.cantidad WHERE id = OLD.medicamento_id;
END;
CREATE TRIGGER stock_cambio AFTER UPDATE OF cantidad, medicamento_id ON movimiento_stock BEGIN
  UPDATE medicamento SET stock_actual = stock_actual - OLD.cantidad WHERE id = OLD.medicamento_id;
  UPDATE medicamento SET stock_actual = stock_actual + NEW.cantidad WHERE id = NEW.medicamento_id;
END;

CREATE TABLE control (
  id               INTEGER PRIMARY KEY,
  anciana_dni INTEGER NOT NULL REFERENCES anciana(dni) ON UPDATE CASCADE,
  tipo             TEXT NOT NULL CHECK (tipo IN ('presion','glucosa','peso')),
  fecha_hora       TEXT NOT NULL,
  valor            REAL NOT NULL,   -- presión: sistólica
  valor_secundario REAL,            -- presión: diastólica
  unidad           TEXT NOT NULL,
  observacion      TEXT,
  CHECK (tipo <> 'presion' OR valor_secundario IS NOT NULL)
);

CREATE TABLE turno (
  id             INTEGER PRIMARY KEY,
  anciana_dni INTEGER NOT NULL REFERENCES anciana(dni) ON UPDATE CASCADE,
  profesional_id INTEGER NOT NULL REFERENCES profesional(id),
  fecha_hora     TEXT NOT NULL,
  -- el lugar es profesional.establecimiento_atencion
  estado         TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','realizado','cancelado')),
  resultado      TEXT,
  observacion    TEXT
);

CREATE TABLE estudio (
  id             INTEGER PRIMARY KEY,
  anciana_dni INTEGER NOT NULL REFERENCES anciana(dni) ON UPDATE CASCADE,
  profesional_id INTEGER REFERENCES profesional(id) ON DELETE SET NULL,
  turno_id       INTEGER REFERENCES turno(id) ON DELETE SET NULL,
  tipo           TEXT NOT NULL,
  fecha          TEXT NOT NULL,
  archivo_local  TEXT,   -- ruta en el celular
  drive_file_id  TEXT,   -- NULL hasta que se suba
  observacion    TEXT,
  CHECK (archivo_local IS NOT NULL OR drive_file_id IS NOT NULL)
);

CREATE TABLE atencion (
  id                   INTEGER PRIMARY KEY,
  anciana_dni INTEGER NOT NULL REFERENCES anciana(dni) ON UPDATE CASCADE,
  profesional_id       INTEGER NOT NULL REFERENCES profesional(id),
  tipo                 TEXT NOT NULL,
  dias_semana          TEXT,
  hora                 TEXT,
  sesiones_autorizadas INTEGER CHECK (sesiones_autorizadas >= 0),
  observacion          TEXT
);

CREATE TABLE sesion (
  id          INTEGER PRIMARY KEY,
  atencion_id INTEGER NOT NULL REFERENCES atencion(id),
  fecha_hora  TEXT NOT NULL,
  estado      TEXT NOT NULL DEFAULT 'programada'
              CHECK (estado IN ('programada','realizada','cancelada','ausente')),
  observacion TEXT
);

CREATE INDEX idx_toma_med_fecha    ON toma(medicamento_id, registrada_en);
CREATE INDEX idx_control_tipo_fecha ON control(tipo, fecha_hora);
CREATE INDEX idx_turno_fecha       ON turno(fecha_hora);
CREATE INDEX idx_sesion_atencion   ON sesion(atencion_id, fecha_hora);
`;

// Versión 2: tomas cada varios días y tratamientos hasta terminar la caja.
export const SCHEMA_V2 = `
ALTER TABLE medicamento ADD COLUMN intervalo_dias INTEGER NOT NULL DEFAULT 1 CHECK (intervalo_dias >= 1);
ALTER TABLE medicamento ADD COLUMN hasta_terminar INTEGER NOT NULL DEFAULT 0 CHECK (hasta_terminar IN (0,1));
`;

// Versión 3: desde cuándo rige cada horario, para saber qué tomas quedaron atrasadas.
export const SCHEMA_V3 = `
ALTER TABLE horario ADD COLUMN creado_en TEXT;
UPDATE horario SET creado_en = strftime('%Y-%m-%dT%H:%M', 'now', 'localtime');
`;

// Versión 4: pulsaciones junto con la presión.
export const SCHEMA_V4 = `
ALTER TABLE control ADD COLUMN pulso INTEGER CHECK (pulso > 0);
`;

// Versión 5: controles que hay que hacer periódicamente.
export const SCHEMA_V5 = `
CREATE TABLE control_programado (
  id          INTEGER PRIMARY KEY,
  anciana_dni INTEGER NOT NULL REFERENCES anciana(dni) ON UPDATE CASCADE,
  tipo        TEXT NOT NULL CHECK (tipo IN ('presion','glucosa','peso')),
  hora        TEXT NOT NULL,
  dias_semana TEXT NOT NULL,
  UNIQUE (tipo, hora)
);
`;

// Versión 6: las atenciones externas son en un centro, no con un profesional.
// La tabla de sesiones se rehace junto con la de atenciones para no romper la clave foránea.
export const SCHEMA_V6 = `
CREATE TABLE centro (
  id          INTEGER PRIMARY KEY,
  anciana_dni INTEGER NOT NULL REFERENCES anciana(dni) ON UPDATE CASCADE,
  nombre      TEXT NOT NULL,
  direccion   TEXT,
  telefono    TEXT
);
INSERT INTO centro (id, anciana_dni, nombre, telefono)
  SELECT id, anciana_dni, COALESCE(establecimiento_atencion, nombre), telefono FROM profesional
  WHERE id IN (SELECT profesional_id FROM atencion);

CREATE TABLE atencion_nueva (
  id                   INTEGER PRIMARY KEY,
  anciana_dni          INTEGER NOT NULL REFERENCES anciana(dni) ON UPDATE CASCADE,
  centro_id            INTEGER NOT NULL REFERENCES centro(id),
  tipo                 TEXT NOT NULL,
  dias_semana          TEXT,
  hora                 TEXT,
  sesiones_autorizadas INTEGER CHECK (sesiones_autorizadas >= 0),
  observacion          TEXT,
  creado_en            TEXT
);
INSERT INTO atencion_nueva
  SELECT id, anciana_dni, profesional_id, tipo, dias_semana, hora, sesiones_autorizadas, observacion,
         strftime('%Y-%m-%dT%H:%M', 'now', 'localtime') FROM atencion;
CREATE TABLE sesion_nueva (
  id          INTEGER PRIMARY KEY,
  atencion_id INTEGER NOT NULL REFERENCES atencion_nueva(id),
  fecha_hora  TEXT NOT NULL,
  estado      TEXT NOT NULL DEFAULT 'programada'
              CHECK (estado IN ('programada','realizada','cancelada','ausente')),
  observacion TEXT
);
INSERT INTO sesion_nueva SELECT id, atencion_id, fecha_hora, estado, observacion FROM sesion;
DROP TABLE sesion;
DROP TABLE atencion;
ALTER TABLE atencion_nueva RENAME TO atencion;
ALTER TABLE sesion_nueva RENAME TO sesion;
CREATE INDEX idx_sesion_atencion ON sesion(atencion_id, fecha_hora);
`;
