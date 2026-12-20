DROP DATABASE IF EXISTS emaki_db;
CREATE DATABASE emaki_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE emaki_db;
CREATE TABLE usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre_visible VARCHAR(40) NOT NULL,
  nombre_completo VARCHAR(100) NULL,
  correo VARCHAR(150) NOT NULL,
  clave_hash VARCHAR(255) NULL,
  correo_confirmado_en DATETIME NULL,
  avatar_url VARCHAR(255) NULL,
  zona_horaria VARCHAR(50) NOT NULL DEFAULT 'Europe/Madrid',
  idioma CHAR(2) NOT NULL DEFAULT 'es',
  notif_recordatorio BOOLEAN NOT NULL DEFAULT TRUE,
  notif_votaciones BOOLEAN NOT NULL DEFAULT TRUE,
  notif_recursos BOOLEAN NOT NULL DEFAULT TRUE,
  notif_resumen_semanal BOOLEAN NOT NULL DEFAULT FALSE,
  reducir_animaciones BOOLEAN NOT NULL DEFAULT FALSE,
  texto_mas_grande BOOLEAN NOT NULL DEFAULT FALSE,
  alto_contraste BOOLEAN NOT NULL DEFAULT FALSE,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  eliminado_en DATETIME NULL,
  UNIQUE KEY uq_usuarios_correo (correo),
  UNIQUE KEY uq_usuarios_nombre (nombre_visible)
) ENGINE=InnoDB;
CREATE TABLE cuentas_externas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  proveedor ENUM('google','discord') NOT NULL,
  proveedor_uid VARCHAR(100) NOT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cuenta_externa (proveedor, proveedor_uid),
  CONSTRAINT fk_cext_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE tokens_usuario (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  tipo ENUM('recuperar_clave','recordarme','confirmar_correo') NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expira_en DATETIME NOT NULL,
  usado_en DATETIME NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_token_hash (token_hash),
  KEY ix_token_usuario (usuario_id, tipo),
  CONSTRAINT fk_token_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE sistemas_juego (
  id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL,
  descripcion VARCHAR(150) NULL,
  UNIQUE KEY uq_sistema_nombre (nombre)
) ENGINE=InnoDB;
CREATE TABLE tematicas (
  id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(40) NOT NULL,
  UNIQUE KEY uq_tematica_nombre (nombre)
) ENGINE=InnoDB;
CREATE TABLE campanas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  gm_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(100) NOT NULL,
  lema VARCHAR(160) NULL,
  duracion ENUM('unica','corta','larga') NOT NULL DEFAULT 'larga',
  descripcion VARCHAR(300) NULL,
  portada_url VARCHAR(255) NULL,
  ambientacion ENUM('japon_feudal','edo','costa_piratas','personalizada') NULL,
  ambientacion_propia VARCHAR(120) NULL,
  tono ENUM('ligero','equilibrado','oscuro') NULL,
  mundo_resumen TEXT NULL,
  sistema_id SMALLINT UNSIGNED NULL,
  sistema_otro VARCHAR(80) NULL,
  plazas_jugador TINYINT UNSIGNED NOT NULL DEFAULT 4,
  frecuencia ENUM('semanal','quincenal','mensual','sin_fijar') NOT NULL DEFAULT 'sin_fijar',
  codigo_mesa VARCHAR(20) NOT NULL,
  color_calendario CHAR(7) NOT NULL DEFAULT '#2f5d46',
  estado ENUM('borrador','activa','en_pausa','terminada','archivada') NOT NULL DEFAULT 'borrador',
  paso_asistente TINYINT UNSIGNED NOT NULL DEFAULT 1,
  ver_misiones BOOLEAN NOT NULL DEFAULT TRUE,
  ver_recursos_revelados BOOLEAN NOT NULL DEFAULT TRUE,
  ver_fichas_ajenas BOOLEAN NOT NULL DEFAULT TRUE,
  ver_estado_grupo BOOLEAN NOT NULL DEFAULT TRUE,
  creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  eliminada_en DATETIME NULL,
  UNIQUE KEY uq_campana_codigo (codigo_mesa),
  KEY ix_campana_gm (gm_id, estado),
  FULLTEXT KEY ft_campana (titulo, descripcion),
  CONSTRAINT fk_campana_gm FOREIGN KEY (gm_id) REFERENCES usuarios(id),
  CONSTRAINT fk_campana_sistema FOREIGN KEY (sistema_id) REFERENCES sistemas_juego(id),
  CONSTRAINT ck_campana_plazas CHECK (plazas_jugador BETWEEN 1 AND 12)
) ENGINE=InnoDB;
CREATE TABLE campana_tematicas (
  campana_id INT UNSIGNED NOT NULL,
  tematica_id SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (campana_id, tematica_id),
  CONSTRAINT fk_ct_campana FOREIGN KEY (campana_id) REFERENCES campanas(id) ON DELETE CASCADE,
  CONSTRAINT fk_ct_tematica FOREIGN KEY (tematica_id) REFERENCES tematicas(id)
) ENGINE=InnoDB;
CREATE TABLE miembros_campana (
  campana_id INT UNSIGNED NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  rol ENUM('co_gm','jugador') NOT NULL DEFAULT 'jugador',
  estado ENUM('activo','expulsado','abandonado') NOT NULL DEFAULT 'activo',
  unido_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expulsado_en DATETIME NULL,
  expulsado_por INT UNSIGNED NULL,
  motivo_expulsion VARCHAR(300) NULL,
  PRIMARY KEY (campana_id, usuario_id),
  KEY ix_miembro_usuario (usuario_id, estado),
  CONSTRAINT fk_mc_campana FOREIGN KEY (campana_id) REFERENCES campanas(id) ON DELETE CASCADE,
  CONSTRAINT fk_mc_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  CONSTRAINT fk_mc_expulsor FOREIGN KEY (expulsado_por) REFERENCES usuarios(id)
) ENGINE=InnoDB;
CREATE TABLE invitaciones (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  campana_id INT UNSIGNED NOT NULL,
  invitado_usuario_id INT UNSIGNED NULL,
  invitado_correo VARCHAR(150) NULL,
  invitado_por INT UNSIGNED NOT NULL,
  mensaje VARCHAR(300) NULL,
  estado ENUM('pendiente','aceptada','rechazada','cancelada','caducada') NOT NULL DEFAULT 'pendiente',
  creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  respondida_en DATETIME NULL,
  KEY ix_inv_campana (campana_id, estado),
  KEY ix_inv_usuario (invitado_usuario_id, estado),
  CONSTRAINT fk_inv_campana FOREIGN KEY (campana_id) REFERENCES campanas(id) ON DELETE CASCADE,
  CONSTRAINT fk_inv_usuario FOREIGN KEY (invitado_usuario_id) REFERENCES usuarios(id),
  CONSTRAINT fk_inv_por FOREIGN KEY (invitado_por) REFERENCES usuarios(id),
  CONSTRAINT ck_inv_destino CHECK (invitado_usuario_id IS NOT NULL OR invitado_correo IS NOT NULL)
) ENGINE=InnoDB;
CREATE TABLE personajes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  campana_id INT UNSIGNED NULL,
  nombre VARCHAR(80) NOT NULL,
  clase_oficio VARCHAR(60) NULL,
  nivel TINYINT UNSIGNED NOT NULL DEFAULT 1,
  trasfondo TEXT NULL,
  imagen_url VARCHAR(255) NULL,
  vida_max SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  vida_actual SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  resistencia_max SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  resistencia_actual SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  estado_salud VARCHAR(40) NOT NULL DEFAULT 'Bien',
  experiencia INT UNSIGNED NOT NULL DEFAULT 0,
  experiencia_siguiente INT UNSIGNED NULL,
  -- estado: lo que vive el personaje en la historia (lo elige el jugador al editar la ficha)
  estado ENUM('activo','en_pausa','retirado') NOT NULL DEFAULT 'activo',
  -- activo = FALSE: personaje deshabilitado; sigue en la lista (en gris) pero no se puede jugar con él
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  eliminado_en DATETIME NULL,
  UNIQUE KEY uq_personaje_campana (campana_id, usuario_id),
  KEY ix_personaje_usuario (usuario_id),
  FULLTEXT KEY ft_personaje (nombre, clase_oficio),
  CONSTRAINT fk_pj_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  CONSTRAINT fk_pj_campana FOREIGN KEY (campana_id) REFERENCES campanas(id),
  CONSTRAINT ck_pj_nivel CHECK (nivel >= 1),
  CONSTRAINT ck_pj_vida CHECK (vida_actual <= vida_max),
  CONSTRAINT ck_pj_resist CHECK (resistencia_actual <= resistencia_max)
) ENGINE=InnoDB;
CREATE TABLE personaje_caracteristicas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  personaje_id INT UNSIGNED NOT NULL,
  nombre VARCHAR(30) NOT NULL,
  abreviatura VARCHAR(5) NULL,
  valor_base SMALLINT NOT NULL,
  orden TINYINT UNSIGNED NOT NULL DEFAULT 0,
  UNIQUE KEY uq_caract (personaje_id, nombre),
  CONSTRAINT fk_caract_pj FOREIGN KEY (personaje_id) REFERENCES personajes(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE personaje_habilidades (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  personaje_id INT UNSIGNED NOT NULL,
  nombre VARCHAR(60) NOT NULL,
  bonificador SMALLINT NOT NULL DEFAULT 0,
  CONSTRAINT fk_hab_pj FOREIGN KEY (personaje_id) REFERENCES personajes(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE personaje_inventario (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  personaje_id INT UNSIGNED NOT NULL,
  nombre VARCHAR(80) NOT NULL,
  detalle VARCHAR(120) NULL,
  tipo ENUM('arma','objeto','consumible','objeto_mision') NOT NULL DEFAULT 'objeto',
  cantidad SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  CONSTRAINT fk_inv_pj FOREIGN KEY (personaje_id) REFERENCES personajes(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE personaje_modificadores (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  personaje_id INT UNSIGNED NOT NULL,
  caracteristica VARCHAR(30) NOT NULL,
  valor SMALLINT NOT NULL,
  descripcion VARCHAR(100) NOT NULL,
  duracion VARCHAR(60) NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_mod_pj FOREIGN KEY (personaje_id) REFERENCES personajes(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE notas_personaje (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  personaje_id INT UNSIGNED NOT NULL,
  seccion ENUM('resumen','partida','pnj','pistas','lugares','libre','rapida') NOT NULL DEFAULT 'libre',
  titulo VARCHAR(120) NULL,
  contenido TEXT NOT NULL,
  partida_id INT UNSIGNED NULL,
  orden SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY ix_nota_pj (personaje_id, seccion),
  CONSTRAINT fk_nota_pj FOREIGN KEY (personaje_id) REFERENCES personajes(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE partidas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  campana_id INT UNSIGNED NOT NULL,
  numero SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  titulo VARCHAR(120) NULL,
  inicio DATETIME NOT NULL,
  fin_previsto DATETIME NULL,
  modalidad ENUM('presencial','en_linea') NOT NULL DEFAULT 'presencial',
  lugar VARCHAR(200) NULL,
  enlace_en_linea VARCHAR(255) NULL,
  nota_grupo VARCHAR(300) NULL,
  estado ENUM('programada','en_curso','cerrada','cancelada') NOT NULL DEFAULT 'programada',
  notas_trama_gm TEXT NULL,
  inicio_real DATETIME NULL,
  fin_real DATETIME NULL,
  resumen_plantilla ENUM('breve','cronica','hechos') NULL,
  resumen_texto TEXT NULL,
  resumen_estado ENUM('sin_resumen','borrador','publicado') NOT NULL DEFAULT 'sin_resumen',
  resumen_publicado_en DATETIME NULL,
  creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_partida_numero (campana_id, numero),
  KEY ix_partida_inicio (inicio, estado),
  CONSTRAINT fk_partida_campana FOREIGN KEY (campana_id) REFERENCES campanas(id) ON DELETE CASCADE,
  CONSTRAINT ck_partida_fin CHECK (fin_previsto IS NULL OR fin_previsto > inicio)
) ENGINE=InnoDB;
ALTER TABLE notas_personaje
  ADD CONSTRAINT fk_nota_partida FOREIGN KEY (partida_id) REFERENCES partidas(id) ON DELETE SET NULL;
CREATE TABLE partida_guion (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  partida_id INT UNSIGNED NOT NULL,
  orden SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  texto VARCHAR(200) NOT NULL,
  listo BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_guion_partida FOREIGN KEY (partida_id) REFERENCES partidas(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE partida_asistentes (
  partida_id INT UNSIGNED NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  personaje_id INT UNSIGNED NULL,
  estado ENUM('pendiente','confirmada','rechazada','quiza') NOT NULL DEFAULT 'pendiente',
  respondida_en DATETIME NULL,
  PRIMARY KEY (partida_id, usuario_id),
  CONSTRAINT fk_asis_partida FOREIGN KEY (partida_id) REFERENCES partidas(id) ON DELETE CASCADE,
  CONSTRAINT fk_asis_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  CONSTRAINT fk_asis_pj FOREIGN KEY (personaje_id) REFERENCES personajes(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE registro_partida (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  partida_id INT UNSIGNED NOT NULL,
  texto VARCHAR(250) NOT NULL,
  destacado BOOLEAN NOT NULL DEFAULT FALSE,
  registrado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_registro_partida (partida_id, registrado_en),
  CONSTRAINT fk_reg_partida FOREIGN KEY (partida_id) REFERENCES partidas(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE partida_experiencia (
  partida_id INT UNSIGNED NOT NULL,
  personaje_id INT UNSIGNED NOT NULL,
  puntos INT UNSIGNED NOT NULL,
  PRIMARY KEY (partida_id, personaje_id),
  CONSTRAINT fk_xp_partida FOREIGN KEY (partida_id) REFERENCES partidas(id) ON DELETE CASCADE,
  CONSTRAINT fk_xp_pj FOREIGN KEY (personaje_id) REFERENCES personajes(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE votaciones_fecha (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  campana_id INT UNSIGNED NOT NULL,
  creada_por INT UNSIGNED NOT NULL,
  titulo VARCHAR(150) NOT NULL,
  cierra_en DATETIME NOT NULL,
  estado ENUM('abierta','cerrada') NOT NULL DEFAULT 'abierta',
  opcion_ganadora_id INT UNSIGNED NULL,
  creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_vot_campana (campana_id, estado),
  CONSTRAINT fk_vot_campana FOREIGN KEY (campana_id) REFERENCES campanas(id) ON DELETE CASCADE,
  CONSTRAINT fk_vot_creador FOREIGN KEY (creada_por) REFERENCES usuarios(id)
) ENGINE=InnoDB;
CREATE TABLE votacion_opciones (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  votacion_id INT UNSIGNED NOT NULL,
  fecha_hora DATETIME NOT NULL,
  UNIQUE KEY uq_vot_opcion (votacion_id, fecha_hora),
  CONSTRAINT fk_vopc_vot FOREIGN KEY (votacion_id) REFERENCES votaciones_fecha(id) ON DELETE CASCADE
) ENGINE=InnoDB;
ALTER TABLE votaciones_fecha
  ADD CONSTRAINT fk_vot_ganadora FOREIGN KEY (opcion_ganadora_id) REFERENCES votacion_opciones(id) ON DELETE SET NULL;
CREATE TABLE votacion_votos (
  opcion_id INT UNSIGNED NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  votado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (opcion_id, usuario_id),
  CONSTRAINT fk_voto_opcion FOREIGN KEY (opcion_id) REFERENCES votacion_opciones(id) ON DELETE CASCADE,
  CONSTRAINT fk_voto_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;
CREATE TABLE misiones (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  campana_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(120) NOT NULL,
  descripcion TEXT NULL,
  tipo ENUM('principal','secundaria') NOT NULL DEFAULT 'secundaria',
  estado ENUM('activa','completada','fallida') NOT NULL DEFAULT 'activa',
  visible BOOLEAN NOT NULL DEFAULT FALSE,
  creada_en_partida_id INT UNSIGNED NULL,
  orden SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completada_en DATETIME NULL,
  KEY ix_mision_campana (campana_id, estado),
  CONSTRAINT fk_mision_campana FOREIGN KEY (campana_id) REFERENCES campanas(id) ON DELETE CASCADE,
  CONSTRAINT fk_mision_partida FOREIGN KEY (creada_en_partida_id) REFERENCES partidas(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE mision_pasos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  mision_id INT UNSIGNED NOT NULL,
  orden SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  texto VARCHAR(200) NOT NULL,
  completado BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_paso_mision FOREIGN KEY (mision_id) REFERENCES misiones(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE pistas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  campana_id INT UNSIGNED NOT NULL,
  mision_id INT UNSIGNED NULL,
  titulo VARCHAR(120) NOT NULL,
  texto TEXT NULL,
  visible BOOLEAN NOT NULL DEFAULT FALSE,
  descubierta_en_partida_id INT UNSIGNED NULL,
  creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pista_campana FOREIGN KEY (campana_id) REFERENCES campanas(id) ON DELETE CASCADE,
  CONSTRAINT fk_pista_mision FOREIGN KEY (mision_id) REFERENCES misiones(id) ON DELETE SET NULL,
  CONSTRAINT fk_pista_partida FOREIGN KEY (descubierta_en_partida_id) REFERENCES partidas(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE recursos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  campana_id INT UNSIGNED NOT NULL,
  subido_por INT UNSIGNED NOT NULL,
  tipo ENUM('mapa','archivo','imagen') NOT NULL,
  titulo VARCHAR(120) NOT NULL,
  archivo_url VARCHAR(255) NOT NULL,
  solo_gm BOOLEAN NOT NULL DEFAULT TRUE,
  partida_id INT UNSIGNED NULL,
  revelado_en DATETIME NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_recurso_campana (campana_id, tipo),
  CONSTRAINT fk_rec_campana FOREIGN KEY (campana_id) REFERENCES campanas(id) ON DELETE CASCADE,
  CONSTRAINT fk_rec_usuario FOREIGN KEY (subido_por) REFERENCES usuarios(id),
  CONSTRAINT fk_rec_partida FOREIGN KEY (partida_id) REFERENCES partidas(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE recursos_vistos (
  recurso_id INT UNSIGNED NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  visto_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (recurso_id, usuario_id),
  CONSTRAINT fk_rv_recurso FOREIGN KEY (recurso_id) REFERENCES recursos(id) ON DELETE CASCADE,
  CONSTRAINT fk_rv_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;
CREATE TABLE entradas_diario (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  campana_id INT UNSIGNED NOT NULL,
  partida_id INT UNSIGNED NULL,
  autor_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(120) NOT NULL,
  contenido TEXT NOT NULL,
  destacada BOOLEAN NOT NULL DEFAULT FALSE,
  creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY ix_diario_campana (campana_id, creada_en),
  FULLTEXT KEY ft_diario (titulo, contenido),
  CONSTRAINT fk_diario_campana FOREIGN KEY (campana_id) REFERENCES campanas(id) ON DELETE CASCADE,
  CONSTRAINT fk_diario_partida FOREIGN KEY (partida_id) REFERENCES partidas(id) ON DELETE SET NULL,
  CONSTRAINT fk_diario_autor FOREIGN KEY (autor_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;
CREATE TABLE comunicados (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  campana_id INT UNSIGNED NOT NULL,
  autor_id INT UNSIGNED NOT NULL,
  asunto VARCHAR(150) NOT NULL,
  mensaje TEXT NOT NULL,
  partida_id INT UNSIGNED NULL,
  enviar_correo BOOLEAN NOT NULL DEFAULT FALSE,
  fijado BOOLEAN NOT NULL DEFAULT FALSE,
  enviado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_com_campana (campana_id, enviado_en),
  CONSTRAINT fk_com_campana FOREIGN KEY (campana_id) REFERENCES campanas(id) ON DELETE CASCADE,
  CONSTRAINT fk_com_autor FOREIGN KEY (autor_id) REFERENCES usuarios(id),
  CONSTRAINT fk_com_partida FOREIGN KEY (partida_id) REFERENCES partidas(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE comunicado_destinatarios (
  comunicado_id INT UNSIGNED NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  leido_en DATETIME NULL,
  PRIMARY KEY (comunicado_id, usuario_id),
  CONSTRAINT fk_cd_comunicado FOREIGN KEY (comunicado_id) REFERENCES comunicados(id) ON DELETE CASCADE,
  CONSTRAINT fk_cd_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;
CREATE TABLE avisos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  tipo ENUM('invitacion','comunicado','expulsion','invitacion_aceptada','invitacion_rechazada',
                        'recurso_revelado','votacion_abierta','recordatorio','logro','sistema') NOT NULL,
  titulo VARCHAR(200) NOT NULL,
  cuerpo VARCHAR(500) NULL,
  campana_id INT UNSIGNED NULL,
  partida_id INT UNSIGNED NULL,
  invitacion_id INT UNSIGNED NULL,
  comunicado_id INT UNSIGNED NULL,
  como_gm BOOLEAN NOT NULL DEFAULT FALSE,
  requiere_respuesta BOOLEAN NOT NULL DEFAULT FALSE,
  leido_en DATETIME NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_aviso_usuario (usuario_id, leido_en, creado_en),
  CONSTRAINT fk_aviso_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  CONSTRAINT fk_aviso_campana FOREIGN KEY (campana_id) REFERENCES campanas(id) ON DELETE CASCADE,
  CONSTRAINT fk_aviso_partida FOREIGN KEY (partida_id) REFERENCES partidas(id) ON DELETE CASCADE,
  CONSTRAINT fk_aviso_invitacion FOREIGN KEY (invitacion_id) REFERENCES invitaciones(id) ON DELETE CASCADE,
  CONSTRAINT fk_aviso_comunicado FOREIGN KEY (comunicado_id) REFERENCES comunicados(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE medallas (
  id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(30) NOT NULL,
  nombre VARCHAR(60) NOT NULL,
  descripcion VARCHAR(200) NULL,
  UNIQUE KEY uq_medalla_codigo (codigo)
) ENGINE=InnoDB;
CREATE TABLE usuario_medallas (
  usuario_id INT UNSIGNED NOT NULL,
  medalla_id SMALLINT UNSIGNED NOT NULL,
  conseguida_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (usuario_id, medalla_id),
  CONSTRAINT fk_um_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  CONSTRAINT fk_um_medalla FOREIGN KEY (medalla_id) REFERENCES medallas(id)
) ENGINE=InnoDB;
DELIMITER $$
CREATE TRIGGER trg_partidas_numero BEFORE INSERT ON partidas
FOR EACH ROW
BEGIN
  IF NEW.numero = 0 THEN
    SET NEW.numero = (SELECT COALESCE(MAX(numero), 0) + 1 FROM partidas WHERE campana_id = NEW.campana_id);
  END IF;
END$$
DELIMITER ;
CREATE VIEW v_proximas_partidas AS
SELECT m.usuario_id,
       p.id AS partida_id, p.campana_id, c.titulo AS campana, c.color_calendario,
       p.numero, p.titulo, p.inicio, p.modalidad, p.lugar,
       (c.gm_id = m.usuario_id) AS dirige
FROM (SELECT usuario_id, campana_id FROM miembros_campana WHERE estado = 'activo'
      UNION
      SELECT gm_id, id FROM campanas) m
JOIN campanas c ON c.id = m.campana_id AND c.estado = 'activa' AND c.eliminada_en IS NULL
JOIN partidas p ON p.campana_id = c.id AND p.estado = 'programada' AND p.inicio >= UTC_TIMESTAMP();
CREATE VIEW v_estadisticas_usuario AS
SELECT u.id AS usuario_id,
  (SELECT COUNT(*) FROM partida_asistentes pa JOIN partidas p ON p.id = pa.partida_id
    WHERE pa.usuario_id = u.id AND pa.estado = 'confirmada' AND p.estado = 'cerrada') AS partidas_jugadas,
  (SELECT COUNT(*) FROM partidas p JOIN campanas c ON c.id = p.campana_id
    WHERE c.gm_id = u.id AND p.estado = 'cerrada') AS partidas_dirigidas,
  (SELECT COUNT(DISTINCT x.campana_id)
     FROM (SELECT usuario_id, campana_id FROM miembros_campana WHERE estado = 'activo'
           UNION SELECT gm_id, id FROM campanas) x
    WHERE x.usuario_id = u.id) AS campanas,
  (SELECT COALESCE(ROUND(SUM(TIMESTAMPDIFF(MINUTE, p.inicio_real, p.fin_real)) / 60, 1), 0)
     FROM partidas p
    WHERE p.estado = 'cerrada' AND p.fin_real IS NOT NULL
      AND (p.id IN (SELECT partida_id FROM partida_asistentes WHERE usuario_id = u.id AND estado = 'confirmada')
           OR p.campana_id IN (SELECT id FROM campanas WHERE gm_id = u.id))) AS horas_mesa
FROM usuarios u;
CREATE VIEW v_horas_por_mes_usuario AS
SELECT x.usuario_id,
       DATE_FORMAT(p.inicio_real, '%Y-%m') AS mes,
       ROUND(SUM(TIMESTAMPDIFF(MINUTE, p.inicio_real, p.fin_real)) / 60, 1) AS horas
FROM (SELECT partida_id, usuario_id FROM partida_asistentes WHERE estado = 'confirmada'
      UNION
      SELECT p2.id, c.gm_id FROM partidas p2 JOIN campanas c ON c.id = p2.campana_id) x
JOIN partidas p ON p.id = x.partida_id
WHERE p.estado = 'cerrada' AND p.fin_real IS NOT NULL
GROUP BY x.usuario_id, DATE_FORMAT(p.inicio_real, '%Y-%m');
INSERT INTO usuarios (id, nombre_visible, nombre_completo, correo, clave_hash, correo_confirmado_en) VALUES
 (1, 'Robinson', 'Robinson Tamayo', 'robinson@correo.com', '$2y$10$GrlQLl6zUAbgUr06ruvnzuqWJB7dJMnb4F7T7buA7fr4qXPj4Fm2.', NOW()),
 (2, 'Sara', 'Sara', 'sara@correo.com', '$2y$10$QnCOZvufBGTgXFpd8or..ufNB/Es1BxbRRbkxzZ946kxZqb7xD14S', NOW()),
 (3, 'Breixo', 'Breixo', 'breixo@correo.com', '$2y$10$NPa2zSr5LfgRq988N6U.T.chHYPTj6J8NJ2907BZvo1vFD5XNffPy', NOW()),
 (4, 'Héctor', 'Héctor', 'hector@correo.com', '$2y$10$oYLBlCIwi7cGTZdDC1FAEuCDBX3bYe8spbtSVt7r2au7RfkaKlmwK', NOW()),
 (5, 'Alba', 'Alba', 'alba@correo.com', '$2y$10$LzvQP6YjvyQCdVeHa2SbNOGgQeX0wB22m7bvTfiwlILfRXJt5O8Kq', NOW());
INSERT INTO sistemas_juego (id, nombre, descripcion) VALUES
 (1, 'Ryuutama', 'Viajes y estaciones; ideal para campañas largas.'),
 (2, 'La Leyenda de los Cinco Anillos', 'Honor, clanes y duelos.'),
 (3, 'D&D 5e', 'Fantasía clásica adaptable.'),
 (4, 'Fate', NULL),
 (5, 'La Llamada de Cthulhu', NULL),
 (6, 'Pathfinder', NULL);
INSERT INTO tematicas (nombre) VALUES
 ('Misterio'), ('Viaje'), ('Intriga palaciega'), ('Horror'), ('Acción'), ('Supervivencia'), ('Romance');
INSERT INTO medallas (codigo, nombre, descripcion) VALUES
 ('primer_tramo', 'Primer tramo', 'Juega tu primera partida.'),
 ('cronista', 'Cronista', 'Escribe tus primeras entradas en el diario.'),
 ('mesa_fiel', 'Mesa fiel', 'Asiste a todas las partidas de una campaña.'),
 ('diez_partidas','Diez partidas','Juega diez partidas.'),
 ('narrador', 'Narrador', 'Dirige tu primera campaña completa.'),
 ('cartografo', 'Cartógrafo', 'Revela diez mapas a tu mesa.');
INSERT INTO campanas (id, gm_id, titulo, lema, duracion, descripcion, ambientacion, tono, mundo_resumen,
                      sistema_id, plazas_jugador, frecuencia, codigo_mesa, color_calendario, estado, paso_asistente) VALUES
 (1, 2, 'Las Cenizas de Kōya', NULL, 'larga', 'Un monje desaparecido y un sello roto.', 'japon_feudal', 'equilibrado',
     NULL, 3, 5, 'quincenal', 'KOYA-4821', '#b5483a', 'activa', 3),
 (2, 1, 'Bosque Hueco', 'Nadie cruza el bosque dos veces por el mismo camino.', 'larga',
     'Un bosque que cambia de sitio cada luna y los viajeros que intentan cruzarlo.', 'japon_feudal', 'equilibrado',
     'Un bosque que cambia de sitio cada luna. Los aldeanos lo llaman Hueco porque se traga a quien no respeta sus santuarios.',
     1, 4, 'semanal', 'HUECO-7310', '#2f5d46', 'activa', 3),
 (3, 3, 'La Costa de Sal', NULL, 'larga', 'Contrabandistas, faros apagados y una deuda con la marea.', 'costa_piratas', NULL, NULL, 1, 4, 'quincenal', 'COSTA-2208', '#3b6ea5', 'activa', 3),
 (4, 4, 'El Valle Dormido', NULL, 'corta', 'Un valle donde nadie despierta después de la primera nevada.', 'personalizada', 'oscuro', NULL, 4, 4, 'mensual', 'VALLE-5150', '#7a6a5a', 'en_pausa', 3),
 (5, 5, 'El Faro de las Grullas', NULL, 'corta', 'Una isla de grullas de papel y un faro que guarda la memoria del pueblo.', 'edo', 'ligero', NULL, 1, 4, 'quincenal', 'GRULLA-3907', '#b8862b', 'activa', 3);
INSERT INTO campana_tematicas (campana_id, tematica_id) VALUES (2, 1), (2, 2), (1, 1);
INSERT INTO miembros_campana (campana_id, usuario_id, rol) VALUES
 (1, 1, 'jugador'), (1, 3, 'jugador'), (1, 4, 'jugador'), (1, 5, 'jugador'),
 (2, 2, 'jugador'), (2, 3, 'co_gm'), (2, 4, 'jugador'), (2, 5, 'jugador'),
 (3, 1, 'jugador'),
 (4, 1, 'jugador'), (4, 3, 'jugador'),
 (5, 2, 'jugador');
INSERT INTO invitaciones (campana_id, invitado_usuario_id, invitado_por, mensaje) VALUES
 (1, 5, 2, 'Nos falta una exploradora para el viaje al templo. ¿Te animas?'),
 (5, 1, 5, 'Busco a alguien que lleve el diario de la isla. ¿Te vienes a la mesa?');
INSERT INTO personajes (id, usuario_id, campana_id, nombre, clase_oficio, nivel, trasfondo,
                        vida_max, vida_actual, resistencia_max, resistencia_actual, estado_salud, experiencia, experiencia_siguiente) VALUES
 (1, 1, 1, 'Aiko, la errante', 'Exploradora', 4, 'Creció en un monasterio de montaña y busca a su maestro desaparecido.', 31, 24, 18, 12, 'Herida leve', 1800, 2700),
 (2, 2, 2, 'Hana', NULL, 1, NULL, 12, 12, 10, 10, 'Bien', 0, NULL),
 (3, 3, 2, 'Ren', NULL, 1, NULL, 12, 12, 10, 10, 'Bien', 0, NULL),
 (4, 4, 2, 'Mizu', 'Mercader errante', 3, NULL, 16, 16, 12, 9, 'Bien', 0, NULL),
 (5, 5, 2, 'Kiri', NULL, 1, NULL, 12, 12, 10, 10, 'Bien', 0, NULL),
 (6, 1, 3, 'Tomás Vela', 'Navegante', 2, 'Hijo de farero; conoce cada roca de la costa y le debe dinero a medio puerto.', 18, 14, 12, 10, 'Bien', 600, 900),
 (7, 1, 4, 'Brann', 'Herrero', 6, 'Forja campanas para despertar al valle.', 44, 40, 20, 18, 'Bien', 5200, 6500),
 (8, 1, NULL, 'Nieve', 'Curandera', 3, 'Dejó la orden de sanadoras tras una noche que no quiere recordar.', 22, 0, 14, 0, 'Inconsciente', 1100, 1800),
 (9, 3, 1, 'Kenji', 'Monje guerrero', 4, NULL, 28, 28, 16, 16, 'Bien', 1700, 2700),
 (10, 4, 1, 'Tsubaki', 'Ronin', 4, NULL, 33, 30, 14, 14, 'Bien', 1750, 2700);
UPDATE personajes SET estado = 'en_pausa' WHERE id = 7;
UPDATE personajes SET estado = 'retirado' WHERE id = 8;
INSERT INTO personaje_caracteristicas (personaje_id, nombre, abreviatura, valor_base, orden) VALUES
 (1, 'Fuerza', 'FUE', 10, 1), (1, 'Destreza', 'DES', 16, 2), (1, 'Mente', 'MEN', 13, 3), (1, 'Espíritu', 'ESP', 12, 4),
 (6, 'Fuerza', 'FUE', 12, 1), (6, 'Destreza', 'DES', 14, 2), (6, 'Mente', 'MEN', 13, 3), (6, 'Espíritu', 'ESP', 10, 4),
 (7, 'Fuerza', 'FUE', 17, 1), (7, 'Destreza', 'DES', 10, 2), (7, 'Mente', 'MEN', 11, 3), (7, 'Espíritu', 'ESP', 12, 4),
 (8, 'Fuerza', 'FUE', 8, 1), (8, 'Destreza', 'DES', 12, 2), (8, 'Mente', 'MEN', 15, 3), (8, 'Espíritu', 'ESP', 16, 4);
INSERT INTO personaje_habilidades (personaje_id, nombre, bonificador) VALUES
 (1, 'Supervivencia', 3), (1, 'Percepción', 2), (1, 'Sigilo', 2), (1, 'Medicina', 1);
INSERT INTO personaje_inventario (personaje_id, nombre, detalle, tipo, cantidad) VALUES
 (1, 'Arco corto', '1d6', 'arma', 1),
 (1, 'Cuerda de cáñamo', '15 m', 'objeto', 1),
 (1, 'Raciones de viaje', 'Se gastan una al día', 'consumible', 6),
 (1, 'Sello roto', NULL, 'objeto_mision', 1);
INSERT INTO personaje_modificadores (personaje_id, caracteristica, valor, descripcion, duracion) VALUES
 (1, 'Destreza', 2, 'Bendición de la brisa', 'Hasta el final de la escena'),
 (1, 'Espíritu', -1, 'Cansancio del viaje', 'Hasta descansar');
INSERT INTO partidas (campana_id, titulo, inicio, fin_previsto, modalidad, lugar, enlace_en_linea, estado, inicio_real, fin_real,
                      resumen_plantilla, resumen_texto, resumen_estado, resumen_publicado_en) VALUES
 (1, 'La noche del puente', '2026-11-07 17:00:00', '2026-11-07 21:00:00', 'en_linea', 'Discord', NULL, 'cerrada',
     '2026-11-07 17:05:00', '2026-11-07 20:50:00', 'breve', 'Cruzamos con la niebla hasta las rodillas.', 'publicado', '2026-11-07 21:30:00'),
 (1, NULL, '2026-12-27 17:00:00', '2026-12-27 21:00:00', 'en_linea', 'Discord', NULL, 'programada', NULL, NULL, NULL, NULL, 'sin_resumen', NULL),
 (2, 'El puente de cuerda', '2026-11-14 16:00:00', '2026-11-14 20:00:00', 'presencial', 'Casa de Robinson · C/ Mayor 12, Madrid', NULL, 'cerrada',
     '2026-11-14 16:05:00', '2026-11-14 19:55:00', 'cronica', NULL, 'borrador', NULL),
 (2, NULL, '2026-11-28 16:00:00', '2026-11-28 20:00:00', 'presencial', 'Casa de Robinson · C/ Mayor 12, Madrid', NULL, 'programada', NULL, NULL, NULL, NULL, 'sin_resumen', NULL),
 (1, 'El templo de la ladera', '2027-01-10 17:00:00', '2027-01-10 21:00:00', 'en_linea', 'Discord', NULL, 'programada', NULL, NULL, NULL, NULL, 'sin_resumen', NULL),
 (3, 'Faros apagados', '2026-12-05 18:00:00', '2026-12-05 22:00:00', 'presencial', 'Casa de Breixo', NULL, 'cerrada',
     '2026-12-05 18:10:00', '2026-12-05 21:45:00', NULL, NULL, 'sin_resumen', NULL),
 (3, NULL, '2027-01-03 18:00:00', '2027-01-03 22:00:00', 'presencial', 'Casa de Breixo', NULL, 'programada', NULL, NULL, NULL, NULL, 'sin_resumen', NULL),
 (4, 'La primera nevada', '2026-10-17 17:00:00', '2026-10-17 20:00:00', 'en_linea', 'Discord', NULL, 'cerrada',
     '2026-10-17 17:00:00', '2026-10-17 20:15:00', NULL, NULL, 'sin_resumen', NULL);
INSERT INTO partida_asistentes (partida_id, usuario_id, personaje_id, estado) VALUES
 (1, 1, 1, 'confirmada'), (1, 3, NULL, 'confirmada'),
 (3, 2, 2, 'confirmada'), (3, 3, 3, 'confirmada'), (3, 4, 4, 'confirmada'), (3, 5, 5, 'confirmada'),
 (4, 2, 2, 'confirmada'), (4, 3, 3, 'confirmada'), (4, 4, 4, 'confirmada'), (4, 5, 5, 'pendiente'),
 (2, 1, 1, 'pendiente'), (5, 1, 1, 'pendiente'),
 (6, 1, 6, 'confirmada'), (7, 1, 6, 'pendiente'), (8, 1, 7, 'confirmada');
-- Resúmenes que escribe el jugador al guardar una partida (Modo partida → «Guardar partida»)
INSERT INTO notas_personaje (personaje_id, seccion, titulo, contenido, partida_id) VALUES
 (1, 'partida', 'La noche del puente', 'Cruzamos el puente con la niebla hasta las rodillas. El monje Ren nos esperaba al otro lado con medio sello en la mano. Aiko guardó la otra mitad sin decir nada al grupo.', 1),
 (6, 'partida', 'Faros apagados', 'Encendimos el faro del cabo a tiempo, pero alguien había cambiado el aceite por agua de mar. Tomás sospecha del capitán Oyama.', 6),
 (7, 'partida', 'La primera nevada', 'Brann forjó la primera campana. Nadie despertó, pero la nieve dejó de caer durante una hora.', 8);
INSERT INTO partida_guion (partida_id, orden, texto, listo) VALUES
 (4, 1, 'Recordar lo ocurrido en la partida 3', TRUE),
 (4, 2, 'Escena del mercado flotante', TRUE),
 (4, 3, 'Encuentro: el zorro del camino', TRUE),
 (4, 4, 'Cierre: la invitación del anciano', FALSE);
INSERT INTO registro_partida (partida_id, texto, destacado) VALUES
 (1, 'El grupo cruza el puente con la niebla', TRUE),
 (3, 'Aiko encuentra la carta', TRUE);
INSERT INTO misiones (id, campana_id, titulo, tipo, estado, visible) VALUES
 (1, 1, 'Encontrar al monje perdido', 'principal', 'activa', TRUE),
 (2, 1, 'Reunir provisiones', 'secundaria', 'activa', TRUE);
INSERT INTO mision_pasos (mision_id, orden, texto, completado) VALUES
 (1, 1, 'Seguir el rastro hasta el monasterio', TRUE),
 (1, 2, 'Cruzar el puente', TRUE),
 (1, 3, 'Llegar al templo de la ladera', FALSE),
 (2, 1, 'Comprar raciones', TRUE),
 (2, 2, 'Conseguir abrigo para la montaña', FALSE);
INSERT INTO pistas (campana_id, mision_id, titulo, texto, visible) VALUES
 (1, 1, 'El sello roto', 'Media pieza de cera con un carácter que nadie reconoce.', TRUE),
 (1, NULL, 'Huellas en la ceniza', 'Dos pares de pies; uno descalzo.', TRUE);
INSERT INTO recursos (campana_id, subido_por, tipo, titulo, archivo_url, solo_gm, partida_id, revelado_en) VALUES
 (1, 2, 'mapa', 'Templo de la ladera', '/uploads/templo-ladera.png', FALSE, 1, '2026-11-07 19:00:00'),
 (1, 2, 'archivo', 'Carta del monje Ren', '/uploads/carta-ren.pdf', TRUE, NULL, NULL);
INSERT INTO entradas_diario (campana_id, partida_id, autor_id, titulo, contenido, destacada) VALUES
 (1, 1, 2, 'La noche del puente',
  'Cruzamos con la niebla hasta las rodillas. El monje nos esperaba al otro lado, sin decir palabra, con el sello en la mano.', TRUE);
INSERT INTO comunicados (id, campana_id, autor_id, asunto, mensaje, partida_id) VALUES
 (1, 1, 2, 'La partida 8 pasa a las 19:00', 'Empezamos una hora más tarde el sábado. Mismo enlace de Discord.', 2);
INSERT INTO comunicado_destinatarios (comunicado_id, usuario_id, leido_en) VALUES
 (1, 1, NOW()), (1, 3, NULL), (1, 4, NULL), (1, 5, NULL);
INSERT INTO avisos (usuario_id, tipo, titulo, cuerpo, campana_id, invitacion_id, requiere_respuesta) VALUES
 (5, 'invitacion', 'Sara te invita a «Las Cenizas de Kōya»', 'D&D 5e · Japón feudal mítico · jugarías como jugador', 1, 1, TRUE),
 (1, 'invitacion', 'Alba te invita a «El Faro de las Grullas»', 'Ryuutama · Japón Edo · jugarías como jugador', 5, 2, TRUE);
INSERT INTO votaciones_fecha (id, campana_id, creada_por, titulo, cierra_en) VALUES
 (1, 1, 2, '¿Cuándo jugamos la partida 9?', '2026-11-26 22:00:00');
INSERT INTO votacion_opciones (votacion_id, fecha_hora) VALUES
 (1, '2026-11-28 17:00:00'), (1, '2026-11-29 16:00:00'), (1, '2026-12-05 17:00:00');
INSERT INTO votacion_votos (opcion_id, usuario_id) VALUES (1, 1), (3, 1);
INSERT INTO usuario_medallas (usuario_id, medalla_id) VALUES (1, 1);