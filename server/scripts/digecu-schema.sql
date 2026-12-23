CREATE SCHEMA IF NOT EXISTS digecu;

CREATE TABLE digecu.provincia (
  id_provincia bigint PRIMARY KEY,
  nombre varchar(255),
  nombre_antes_76 varchar(255),
  orden integer
);

CREATE TABLE digecu.municipio (
  id_municipio bigint PRIMARY KEY,
  geo_path text,
  nombre varchar(256),
  provincia_id_provincia bigint REFERENCES digecu.provincia(id_provincia),
  pos_x real,
  pos_y real,
  geo_codigo varchar(256)
);
CREATE INDEX ix_municipio_provincia ON digecu.municipio(provincia_id_provincia);

CREATE TABLE digecu.localidad (
  id_localidad bigint PRIMARY KEY,
  comunicaciones varchar(255),
  emigraciones varchar(255),
  fuentes_trabajo varchar(255),
  gentilicio varchar(255),
  inmigraciones varchar(255),
  latitud varchar(128),
  longitud varchar(128),
  lugares_depende varchar(255),
  nombre varchar(256),
  zona varchar(255),
  provincia_id_provincia bigint REFERENCES digecu.provincia(id_provincia),
  municipio varchar(255),
  numero varchar(255),
  categoria varchar(255),
  feria_fiestas varchar(255),
  matrimonios_localidades varchar(255),
  tipo varchar(128),
  centros_docentes varchar(255),
  orden integer,
  codigo_municipio varchar(128),
  ajustes varchar(255),
  pos_x real,
  pos_y real
);
CREATE INDEX ix_localidad_provincia ON digecu.localidad(provincia_id_provincia);
CREATE INDEX ix_localidad_nombre ON digecu.localidad(nombre);

CREATE TABLE digecu.lema (
  id_lema bigint PRIMARY KEY,
  exclamacion boolean,
  lema varchar(255)
);
CREATE INDEX ix_lema_lema ON digecu.lema(lema);

CREATE TABLE digecu.marcagramatical (
  id_marca bigint PRIMARY KEY,
  marca varchar(255),
  descripcion varchar(255),
  orden integer
);

CREATE TABLE digecu.lexicotema (
  id_tema bigint PRIMARY KEY,
  nombre varchar(255),
  orden integer
);

CREATE TABLE digecu.compuesto (
  id_compuesto bigint PRIMARY KEY,
  compuesto varchar(255),
  exclamacion boolean,
  lema_id_lema bigint REFERENCES digecu.lema(id_lema)
);
CREATE INDEX ix_compuesto_lema ON digecu.compuesto(lema_id_lema);

CREATE TABLE digecu.variante (
  id_variante bigint PRIMARY KEY,
  variantes_texto varchar(255),
  lema_id_lema bigint REFERENCES digecu.lema(id_lema)
);
CREATE INDEX ix_variante_lema ON digecu.variante(lema_id_lema);

CREATE TABLE digecu.geosinonimo (
  id_geosinonimo bigint PRIMARY KEY,
  geosinonimo_texto varchar(255),
  lema_id_lema bigint REFERENCES digecu.lema(id_lema)
);
CREATE INDEX ix_geosinonimo_lema ON digecu.geosinonimo(lema_id_lema);

CREATE TABLE digecu.unidad (
  id_unidad bigint PRIMARY KEY,
  exclamacion boolean,
  unidad varchar(255),
  lema_id_lema bigint REFERENCES digecu.lema(id_lema)
);
CREATE INDEX ix_unidad_lema ON digecu.unidad(lema_id_lema);

CREATE TABLE digecu.lexicopregunta (
  id_pregunta bigint PRIMARY KEY,
  pregunta text,
  lexicotema_id_tema bigint REFERENCES digecu.lexicotema(id_tema),
  cotejo text,
  entrada text,
  orden integer,
  definicion text,
  subcampo varchar(256),
  activa bytea,
  cientifico varchar(255)
);
CREATE INDEX ix_lexicopregunta_tema ON digecu.lexicopregunta(lexicotema_id_tema);

CREATE TABLE digecu.definicion (
  id_definicion bigint PRIMARY KEY,
  definicion varchar(255),
  observacion varchar(255),
  orden integer,
  respuesta varchar(255),
  compuesto_id_compuesto bigint REFERENCES digecu.compuesto(id_compuesto),
  lema_id_lema bigint REFERENCES digecu.lema(id_lema),
  marca_gramatical_id_marca bigint REFERENCES digecu.marcagramatical(id_marca),
  pregunta_id_pregunta bigint REFERENCES digecu.lexicopregunta(id_pregunta),
  referencia_lema_id_lema bigint REFERENCES digecu.lema(id_lema),
  unidad_id_unidad bigint REFERENCES digecu.unidad(id_unidad),
  no_mostrar integer
);
CREATE INDEX ix_definicion_lema ON digecu.definicion(lema_id_lema);
CREATE INDEX ix_definicion_pregunta ON digecu.definicion(pregunta_id_pregunta);
CREATE INDEX ix_definicion_marca ON digecu.definicion(marca_gramatical_id_marca);
CREATE INDEX ix_definicion_compuesto ON digecu.definicion(compuesto_id_compuesto);
CREATE INDEX ix_definicion_unidad ON digecu.definicion(unidad_id_unidad);

CREATE TABLE digecu.definicion_geosinonimo (
  definicion_id_definicion bigint NOT NULL REFERENCES digecu.definicion(id_definicion),
  geosinonimo_id_geosinonimo bigint NOT NULL REFERENCES digecu.geosinonimo(id_geosinonimo)
);
CREATE INDEX ix_dg_definicion ON digecu.definicion_geosinonimo(definicion_id_definicion);
CREATE INDEX ix_dg_geosinonimo ON digecu.definicion_geosinonimo(geosinonimo_id_geosinonimo);

CREATE TABLE digecu.definicion_localidad (
  definicion_id_definicion bigint NOT NULL REFERENCES digecu.definicion(id_definicion),
  localidad_id_localidad bigint NOT NULL REFERENCES digecu.localidad(id_localidad)
);
CREATE INDEX ix_dl_definicion ON digecu.definicion_localidad(definicion_id_definicion);
CREATE INDEX ix_dl_localidad ON digecu.definicion_localidad(localidad_id_localidad);

CREATE TABLE digecu.definicion_variante (
  definicion_id_definicion bigint NOT NULL REFERENCES digecu.definicion(id_definicion),
  variante_id_variante bigint NOT NULL REFERENCES digecu.variante(id_variante)
);
CREATE INDEX ix_dv_definicion ON digecu.definicion_variante(definicion_id_definicion);
CREATE INDEX ix_dv_variante ON digecu.definicion_variante(variante_id_variante);

CREATE TABLE digecu.repertorio (
  id_repertorio bigint PRIMARY KEY,
  categoria_palabra varchar(50),
  en_diccionario boolean,
  marca_geografica varchar(50),
  marca_gramatical varchar(50),
  observacion text,
  registro varchar(50),
  respuesta varchar(512),
  pregunta_id_pregunta bigint REFERENCES digecu.lexicopregunta(id_pregunta),
  decu boolean,
  observacion_fon text,
  observacion_graf text,
  observacion_morf text
);
CREATE INDEX ix_repertorio_pregunta ON digecu.repertorio(pregunta_id_pregunta);
