--NEBRITRAVEL - Queries del backend


/* 1. USUARIOS, SESIÓN Y PREFERENCIAS */

-- 1.1 Registrar usuario 
INSERT INTO USUARIO (email, password_hash, nombre, apellido)
VALUES (?, ?, ?, ?);

-- 1.2 Crear preferencias por defecto del nuevo usuario
INSERT INTO PREFERENCIAS_USUARIO (usuario_id) VALUES (?);

-- 1.3 Crear cuenta de puntos del nuevo usuario (saldo 0)
INSERT INTO CUENTA_PUNTOS (usuario_id) VALUES (?);

-- 1.4 Comprobar si un email ya existe
SELECT usuario_id FROM USUARIO WHERE email = ?;

-- 1.5 Login: usuario por email 
SELECT u.usuario_id, u.nombre, u.apellido, u.email, u.password_hash,
       a.administrador_id, a.rol
FROM USUARIO u
LEFT JOIN ADMINISTRADOR a ON a.usuario_id = u.usuario_id AND a.activo = TRUE
WHERE u.email = ? AND u.estado = 'activo';

-- 1.6 Crear sesión 
INSERT INTO SESION (usuario_id, token_hash, expira_en, ip_hash)
VALUES (?, ?, ?, ?);

-- 1.7 Validar sesión (middleware de autenticación)
SELECT s.sesion_id, s.usuario_id
FROM SESION s
JOIN USUARIO u ON u.usuario_id = s.usuario_id
WHERE s.token_hash = ?
  AND s.cerrada_en IS NULL
  AND s.expira_en > NOW()
  AND u.estado = 'activo';

-- 1.8 Cerrar sesión (logout)
UPDATE SESION SET cerrada_en = NOW()
WHERE token_hash = ? AND cerrada_en IS NULL;

-- 1.9 Consultar datos de un usuario con sus preferencias
SELECT u.usuario_id, u.nombre, u.apellido, u.email, u.fecha_registro,
       p.idioma, p.moneda, p.accesibilidad, p.consentimiento_autoguardado
FROM USUARIO u
LEFT JOIN PREFERENCIAS_USUARIO p ON p.usuario_id = u.usuario_id
WHERE u.usuario_id = ?;

-- 1.10 Modificar datos del usuario
UPDATE USUARIO SET nombre = ?, apellido = ? WHERE usuario_id = ?;

-- 1.11 Guardar preferencias
INSERT INTO PREFERENCIAS_USUARIO (usuario_id, idioma, moneda, accesibilidad, consentimiento_autoguardado)
VALUES (?, ?, ?, ?, ?)
ON DUPLICATE KEY UPDATE
    idioma = VALUES(idioma),
    moneda = VALUES(moneda),
    accesibilidad = VALUES(accesibilidad),
    consentimiento_autoguardado = VALUES(consentimiento_autoguardado);

-- 1.12 Dar de baja usuario (borrado lógico) y cerrar sus sesiones
UPDATE USUARIO SET estado = 'baja' WHERE usuario_id = ?;
UPDATE SESION SET cerrada_en = NOW() WHERE usuario_id = ? AND cerrada_en IS NULL;


/* 2. AUTOGUARDADO Y ACOMPAÑANTES */

-- 2.1 Listar datos autoguardados del usuario
SELECT dato_id, tipo_dato, valor_cifrado, creado_en
FROM DATOS_AUTOGUARDADOS
WHERE usuario_id = ? AND consentido = TRUE;

-- 2.2 Guardar un dato SOLO si el usuario ha dado consentimiento
INSERT INTO DATOS_AUTOGUARDADOS (usuario_id, tipo_dato, valor_cifrado, consentido)
SELECT p.usuario_id, ?, ?, TRUE
FROM PREFERENCIAS_USUARIO p
WHERE p.usuario_id = ? AND p.consentimiento_autoguardado = TRUE;

-- 2.3 Editar un dato autoguardado
UPDATE DATOS_AUTOGUARDADOS SET valor_cifrado = ?
WHERE dato_id = ? AND usuario_id = ?;

-- 2.4 Borrar un dato autoguardado
DELETE FROM DATOS_AUTOGUARDADOS WHERE dato_id = ? AND usuario_id = ?;

-- 2.5 Desactivar autoguardado y borrar todos los datos guardados
UPDATE PREFERENCIAS_USUARIO SET consentimiento_autoguardado = FALSE WHERE usuario_id = ?;
DELETE FROM DATOS_AUTOGUARDADOS WHERE usuario_id = ?;

-- 2.6 Listar acompañantes habituales
SELECT acompanante_id, nombre, apellido, documento_ref, fecha_nacimiento
FROM ACOMPANANTE_HABITUAL
WHERE usuario_id = ?
ORDER BY nombre;

-- 2.7 Añadir acompañante
INSERT INTO ACOMPANANTE_HABITUAL (usuario_id, nombre, apellido, documento_ref, fecha_nacimiento)
VALUES (?, ?, ?, ?, ?);

-- 2.8 Modificar acompañante
UPDATE ACOMPANANTE_HABITUAL
SET nombre = ?, apellido = ?, documento_ref = ?, fecha_nacimiento = ?
WHERE acompanante_id = ? AND usuario_id = ?;

-- 2.9 Eliminar acompañante
DELETE FROM ACOMPANANTE_HABITUAL WHERE acompanante_id = ? AND usuario_id = ?;


/* 3. CATÁLOGOS */

-- 3.1 Destinos
SELECT destino_id, nombre, pais, region
FROM DESTINO
WHERE nombre LIKE CONCAT(?, '%')
ORDER BY nombre
LIMIT 10;

-- 3.2 Aeropuertos con su destino
SELECT a.aeropuerto_id, a.codigo_iata, a.nombre, d.nombre AS ciudad, d.pais
FROM AEROPUERTO a
JOIN DESTINO d ON d.destino_id = a.destino_id
ORDER BY d.nombre;

-- 3.3 Aerolíneas
SELECT aerolinea_id, codigo_iata, nombre FROM AEROLINEA ORDER BY nombre;

-- 3.4 Servicios de hotel (filtros)
SELECT servicio_id, nombre, descripcion FROM SERVICIO ORDER BY nombre;

-- 3.5 Categorías de paquete (RF14)
SELECT categoria_id, codigo, nombre, solo_adultos FROM CATEGORIA_PAQUETE ORDER BY nombre;

-- 3.6 Proveedores activos
SELECT proveedor_id, nombre, tipo FROM PROVEEDOR WHERE activo = TRUE ORDER BY nombre;

-- 3.7 Destinos populares (por reservas de hotel y paquete no canceladas)
SELECT destino_id, nombre, pais, SUM(total) AS total_reservas
FROM (
    SELECT d.destino_id, d.nombre, d.pais, COUNT(*) AS total
    FROM RESERVA r
    JOIN HOTEL h ON r.tipo_producto = 'hotel' AND h.hotel_id = r.producto_id
    JOIN DESTINO d ON d.destino_id = h.destino_id
    WHERE r.estado <> 'cancelada'
    GROUP BY d.destino_id, d.nombre, d.pais
    UNION ALL
    SELECT d.destino_id, d.nombre, d.pais, COUNT(*) AS total
    FROM RESERVA r
    JOIN PAQUETE pq ON r.tipo_producto = 'paquete' AND pq.paquete_id = r.producto_id
    JOIN DESTINO d ON d.destino_id = pq.destino_id
    WHERE r.estado <> 'cancelada'
    GROUP BY d.destino_id, d.nombre, d.pais
) x
GROUP BY destino_id, nombre, pais
ORDER BY total_reservas DESC
LIMIT 5;


/* 4. HOTELES */

-- 4.1 Listar hoteles con su precio más bajo vigente
SELECT h.hotel_id, h.nombre, h.categoria, h.direccion, d.nombre AS destino, d.pais,
       op.precio_desde
FROM HOTEL h
JOIN DESTINO d ON d.destino_id = h.destino_id
LEFT JOIN (
    SELECT o.producto_id AS hotel_id, MIN(o.precio_actual) AS precio_desde
    FROM OFERTA o
    WHERE o.tipo_producto = 'hotel' AND o.moneda = ?
      AND o.disponibilidad > 0 AND o.vigente_desde <= NOW()
      AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())
    GROUP BY o.producto_id
) op ON op.hotel_id = h.hotel_id
ORDER BY h.categoria DESC, h.nombre;

-- 4.2 Detalle de un hotel
SELECT h.hotel_id, h.nombre, h.categoria, h.direccion, h.descripcion,
       d.nombre AS destino, d.pais, p.nombre AS proveedor
FROM HOTEL h
JOIN DESTINO d ON d.destino_id = h.destino_id
JOIN PROVEEDOR p ON p.proveedor_id = h.proveedor_id
WHERE h.hotel_id = ?;

-- 4.3 Servicios de un hotel
SELECT s.servicio_id, s.nombre, hs.incluido, hs.detalle
FROM HOTEL_SERVICIO hs
JOIN SERVICIO s ON s.servicio_id = hs.servicio_id
WHERE hs.hotel_id = ?
ORDER BY s.nombre;

-- 4.4 Habitaciones de un hotel
SELECT habitacion_id, tipo, capacidad_adultos, capacidad_ninos, caracteristicas
FROM HABITACION
WHERE hotel_id = ?;

-- 4.5 BUSCAR hoteles con filtros
SELECT h.hotel_id, h.nombre, h.categoria, h.direccion, d.nombre AS destino, op.precio_desde
FROM HOTEL h
JOIN DESTINO d ON d.destino_id = h.destino_id
JOIN (
    SELECT o.producto_id AS hotel_id, MIN(o.precio_actual) AS precio_desde
    FROM OFERTA o
    WHERE o.tipo_producto = 'hotel' AND o.moneda = ? AND o.disponibilidad > 0
      AND o.vigente_desde <= ? AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= ?)
    GROUP BY o.producto_id
) op ON op.hotel_id = h.hotel_id
WHERE d.nombre LIKE CONCAT('%', ?, '%')
  AND h.categoria >= ?
  AND op.precio_desde BETWEEN ? AND ?
  AND EXISTS (SELECT 1 FROM HABITACION hb
              WHERE hb.hotel_id = h.hotel_id
                AND hb.capacidad_adultos >= ? AND hb.capacidad_ninos >= ?)
ORDER BY op.precio_desde ASC;

-- 4.6 Hoteles de un destino que tengan TODOS los servicios pedidos
SELECT h.hotel_id, h.nombre, h.categoria, d.nombre AS destino
FROM HOTEL h
JOIN DESTINO d ON d.destino_id = h.destino_id
WHERE d.nombre LIKE CONCAT('%', ?, '%')
  AND h.hotel_id IN (
      SELECT hs.hotel_id
      FROM HOTEL_SERVICIO hs
      WHERE hs.servicio_id IN (?) AND hs.incluido = TRUE
      GROUP BY hs.hotel_id
      HAVING COUNT(DISTINCT hs.servicio_id) = ?
  )
ORDER BY h.categoria DESC;

-- 4.7 Crear hotel (admin)
INSERT INTO HOTEL (proveedor_id, destino_id, nombre, categoria, direccion, descripcion)
VALUES (?, ?, ?, ?, ?, ?);

-- 4.8 Modificar hotel (admin)
UPDATE HOTEL
SET proveedor_id = ?, destino_id = ?, nombre = ?, categoria = ?, direccion = ?, descripcion = ?
WHERE hotel_id = ?;

-- 4.9 Asignar (o actualizar) servicio de un hotel
INSERT INTO HOTEL_SERVICIO (hotel_id, servicio_id, incluido, detalle)
VALUES (?, ?, ?, ?)
ON DUPLICATE KEY UPDATE incluido = VALUES(incluido), detalle = VALUES(detalle);

-- 4.10 Quitar servicio de un hotel
DELETE FROM HOTEL_SERVICIO WHERE hotel_id = ? AND servicio_id = ?;

-- 4.11 Crear habitación
INSERT INTO HABITACION (hotel_id, tipo, capacidad_adultos, capacidad_ninos, caracteristicas)
VALUES (?, ?, ?, ?, ?);

-- 4.12 Eliminar hotel (admin).
DELETE FROM PRECIO_HISTORICO WHERE oferta_id IN
    (SELECT oferta_id FROM OFERTA WHERE tipo_producto = 'hotel' AND producto_id = ?);
DELETE FROM OFERTA WHERE tipo_producto = 'hotel' AND producto_id = ?;
DELETE FROM FAVORITO WHERE tipo_objetivo = 'hotel' AND objetivo_id = ?;
DELETE FROM ALERTA_PRECIO WHERE tipo_producto = 'hotel' AND producto_id = ?;
DELETE FROM HOTEL WHERE hotel_id = ?;


/* 5. VUELOS  Las fechas de salida/llegada salen de OFERTA.condiciones*/

-- 5.1 Listar vuelos con ruta, nº de escalas y precio más bajo
SELECT v.vuelo_id, v.numero_vuelo, v.tipo_trayecto, a.nombre AS aerolinea,
       ao.codigo_iata AS origen, ad.codigo_iata AS destino,
       COALESCE(esc.total, 0) AS escalas, op.precio_desde
FROM VUELO v
JOIN AEROLINEA a ON a.aerolinea_id = v.aerolinea_id
JOIN AEROPUERTO ao ON ao.aeropuerto_id = v.origen_id
JOIN AEROPUERTO ad ON ad.aeropuerto_id = v.destino_id
LEFT JOIN (SELECT vuelo_id, COUNT(*) AS total FROM ESCALA GROUP BY vuelo_id) esc
       ON esc.vuelo_id = v.vuelo_id
LEFT JOIN (
    SELECT o.producto_id AS vuelo_id, MIN(o.precio_actual) AS precio_desde
    FROM OFERTA o
    WHERE o.tipo_producto = 'vuelo' AND o.moneda = ? AND o.disponibilidad > 0
      AND o.vigente_desde <= NOW() AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())
    GROUP BY o.producto_id
) op ON op.vuelo_id = v.vuelo_id
ORDER BY ao.codigo_iata, ad.codigo_iata;

-- 5.2 Detalle de un vuelo
SELECT v.vuelo_id, v.numero_vuelo, v.tipo_trayecto,
       a.nombre AS aerolinea, a.codigo_iata AS aerolinea_iata,
       ao.nombre AS origen_nombre, ao.codigo_iata AS origen_iata, ao.zona_horaria AS origen_zona,
       ad.nombre AS destino_nombre, ad.codigo_iata AS destino_iata, ad.zona_horaria AS destino_zona,
       p.nombre AS proveedor
FROM VUELO v
JOIN AEROLINEA a ON a.aerolinea_id = v.aerolinea_id
JOIN AEROPUERTO ao ON ao.aeropuerto_id = v.origen_id
JOIN AEROPUERTO ad ON ad.aeropuerto_id = v.destino_id
JOIN PROVEEDOR p ON p.proveedor_id = v.proveedor_id
WHERE v.vuelo_id = ?;

-- 5.3 Escalas de un vuelo (en orden)
SELECT e.escala_id, e.orden, ap.codigo_iata, ap.nombre AS aeropuerto, e.llegada, e.salida
FROM ESCALA e
JOIN AEROPUERTO ap ON ap.aeropuerto_id = e.aeropuerto_id
WHERE e.vuelo_id = ?
ORDER BY e.orden;

-- 5.4 BUSCAR vuelos de ida (RF4, RF8)
SELECT v.vuelo_id, v.numero_vuelo, a.nombre AS aerolinea,
       ao.codigo_iata AS origen, ad.codigo_iata AS destino,
       COALESCE(esc.total, 0) AS escalas,
       JSON_UNQUOTE(JSON_EXTRACT(o.condiciones, '$.fecha_salida'))  AS fecha_salida,
       JSON_UNQUOTE(JSON_EXTRACT(o.condiciones, '$.fecha_llegada')) AS fecha_llegada,
       o.oferta_id, o.precio_actual, o.moneda, p.nombre AS proveedor
FROM VUELO v
JOIN AEROLINEA a ON a.aerolinea_id = v.aerolinea_id
JOIN AEROPUERTO ao ON ao.aeropuerto_id = v.origen_id
JOIN AEROPUERTO ad ON ad.aeropuerto_id = v.destino_id
LEFT JOIN (SELECT vuelo_id, COUNT(*) AS total FROM ESCALA GROUP BY vuelo_id) esc
       ON esc.vuelo_id = v.vuelo_id
JOIN OFERTA o ON o.tipo_producto = 'vuelo' AND o.producto_id = v.vuelo_id
             AND o.moneda = ? AND o.disponibilidad > 0
             AND o.vigente_desde <= NOW() AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())
JOIN PROVEEDOR p ON p.proveedor_id = o.proveedor_id
WHERE ao.codigo_iata = ? AND ad.codigo_iata = ?
  AND DATE(JSON_UNQUOTE(JSON_EXTRACT(o.condiciones, '$.fecha_salida'))) = ?
  AND COALESCE(esc.total, 0) <= ?
  AND (? IS NULL OR a.aerolinea_id = ?)
ORDER BY o.precio_actual ASC;

-- 5.5 Vuelos con fechas flexibles
SELECT v.vuelo_id, a.nombre AS aerolinea, COALESCE(esc.total, 0) AS escalas,
       JSON_UNQUOTE(JSON_EXTRACT(o.condiciones, '$.fecha_salida')) AS fecha_salida,
       o.precio_actual, o.moneda
FROM VUELO v
JOIN AEROLINEA a ON a.aerolinea_id = v.aerolinea_id
JOIN AEROPUERTO ao ON ao.aeropuerto_id = v.origen_id
JOIN AEROPUERTO ad ON ad.aeropuerto_id = v.destino_id
LEFT JOIN (SELECT vuelo_id, COUNT(*) AS total FROM ESCALA GROUP BY vuelo_id) esc
       ON esc.vuelo_id = v.vuelo_id
JOIN OFERTA o ON o.tipo_producto = 'vuelo' AND o.producto_id = v.vuelo_id
             AND o.moneda = ? AND o.disponibilidad > 0
             AND o.vigente_desde <= NOW() AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())
WHERE ao.codigo_iata = ? AND ad.codigo_iata = ?
  AND DATE(JSON_UNQUOTE(JSON_EXTRACT(o.condiciones, '$.fecha_salida')))
      BETWEEN DATE_SUB(?, INTERVAL ? DAY) AND DATE_ADD(?, INTERVAL ? DAY)
ORDER BY o.precio_actual ASC;

-- 5.6 Comparador: vuelo más barato por aerolínea en una ruta
SELECT a.aerolinea_id, a.nombre AS aerolinea, MIN(o.precio_actual) AS precio_minimo
FROM VUELO v
JOIN AEROLINEA a ON a.aerolinea_id = v.aerolinea_id
JOIN AEROPUERTO ao ON ao.aeropuerto_id = v.origen_id
JOIN AEROPUERTO ad ON ad.aeropuerto_id = v.destino_id
JOIN OFERTA o ON o.tipo_producto = 'vuelo' AND o.producto_id = v.vuelo_id
             AND o.moneda = ? AND o.disponibilidad > 0
             AND o.vigente_desde <= NOW() AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())
WHERE ao.codigo_iata = ? AND ad.codigo_iata = ?
GROUP BY a.aerolinea_id, a.nombre
ORDER BY precio_minimo;

-- 5.7 Crear vuelo (admin)
INSERT INTO VUELO (proveedor_id, aerolinea_id, origen_id, destino_id, numero_vuelo, tipo_trayecto)
VALUES (?, ?, ?, ?, ?, ?);

-- 5.8 Modificar vuelo (admin)
UPDATE VUELO
SET proveedor_id = ?, aerolinea_id = ?, origen_id = ?, destino_id = ?,
    numero_vuelo = ?, tipo_trayecto = ?
WHERE vuelo_id = ?;

-- 5.9 Añadir escala a un vuelo
INSERT INTO ESCALA (vuelo_id, aeropuerto_id, orden, llegada, salida)
VALUES (?, ?, ?, ?, ?);

/* 6. PAQUETES  (RF14-RF17) */

-- 6.1 BUSCAR / FILTRAR paquetes

SELECT pq.paquete_id, pq.nombre, c.codigo AS categoria_codigo, c.nombre AS categoria,
       c.solo_adultos, d.nombre AS destino, d.pais,
       COALESCE(dur.noches, 0) AS noches, op.precio_desde
FROM PAQUETE pq
JOIN CATEGORIA_PAQUETE c ON c.categoria_id = pq.categoria_id
JOIN DESTINO d ON d.destino_id = pq.destino_id
JOIN (
    SELECT o.producto_id AS paquete_id, MIN(o.precio_actual) AS precio_desde
    FROM OFERTA o
    WHERE o.tipo_producto = 'paquete' AND o.moneda = ? AND o.disponibilidad > 0
      AND o.vigente_desde <= ? AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= ?)
    GROUP BY o.producto_id
) op ON op.paquete_id = pq.paquete_id
LEFT JOIN (SELECT paquete_id, SUM(noches) AS noches FROM PAQUETE_HOTEL GROUP BY paquete_id) dur
       ON dur.paquete_id = pq.paquete_id
WHERE pq.activo = TRUE
  AND (? IS NULL OR c.codigo = ?)
  AND (? IS NULL OR pq.destino_id = ?)
  AND op.precio_desde BETWEEN ? AND ?
  AND COALESCE(dur.noches, 0) BETWEEN ? AND ?
  AND (c.solo_adultos = FALSE OR ? = 0)
ORDER BY op.precio_desde ASC;

-- 6.2 Detalle de un paquete
SELECT pq.paquete_id, pq.nombre, pq.descripcion, pq.activo,
       c.codigo AS categoria_codigo, c.nombre AS categoria, c.solo_adultos,
       d.nombre AS destino, d.pais, p.nombre AS proveedor
FROM PAQUETE pq
JOIN CATEGORIA_PAQUETE c ON c.categoria_id = pq.categoria_id
JOIN DESTINO d ON d.destino_id = pq.destino_id
JOIN PROVEEDOR p ON p.proveedor_id = pq.proveedor_id
WHERE pq.paquete_id = ?;

-- 6.3 Contenido del paquete: alojamiento, transporte y actividades
SELECT h.hotel_id, h.nombre, h.categoria, ph.noches, ph.regimen
FROM PAQUETE_HOTEL ph
JOIN HOTEL h ON h.hotel_id = ph.hotel_id
WHERE ph.paquete_id = ?;

SELECT v.vuelo_id, v.numero_vuelo, pv.sentido,
       ao.codigo_iata AS origen, ad.codigo_iata AS destino
FROM PAQUETE_VUELO pv
JOIN VUELO v ON v.vuelo_id = pv.vuelo_id
JOIN AEROPUERTO ao ON ao.aeropuerto_id = v.origen_id
JOIN AEROPUERTO ad ON ad.aeropuerto_id = v.destino_id
WHERE pv.paquete_id = ?;

SELECT ac.actividad_id, ac.nombre, ac.edad_minima, ac.duracion_min, pa.orden, pa.incluida
FROM PAQUETE_ACTIVIDAD pa
JOIN ACTIVIDAD ac ON ac.actividad_id = pa.actividad_id
WHERE pa.paquete_id = ?
ORDER BY pa.orden;

-- 6.4 Desglose de precio del paquete.
SELECT 'hotel' AS tipo_item, h.hotel_id AS item_id, h.nombre, ph.noches AS cantidad, TRUE AS incluido,
       (SELECT MIN(o.precio_actual) FROM OFERTA o
        WHERE o.tipo_producto = 'hotel' AND o.producto_id = h.hotel_id AND o.disponibilidad > 0
          AND o.vigente_desde <= NOW() AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())) AS precio_unitario
FROM PAQUETE_HOTEL ph JOIN HOTEL h ON h.hotel_id = ph.hotel_id
WHERE ph.paquete_id = ?
UNION ALL
SELECT 'vuelo', v.vuelo_id, CONCAT(v.numero_vuelo, ' (', pv.sentido, ')'), 1, TRUE,
       (SELECT MIN(o.precio_actual) FROM OFERTA o
        WHERE o.tipo_producto = 'vuelo' AND o.producto_id = v.vuelo_id AND o.disponibilidad > 0
          AND o.vigente_desde <= NOW() AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW()))
FROM PAQUETE_VUELO pv JOIN VUELO v ON v.vuelo_id = pv.vuelo_id
WHERE pv.paquete_id = ?
UNION ALL
SELECT 'actividad', ac.actividad_id, ac.nombre, 1, pa.incluida,
       (SELECT MIN(o.precio_actual) FROM OFERTA o
        WHERE o.tipo_producto = 'actividad' AND o.producto_id = ac.actividad_id AND o.disponibilidad > 0
          AND o.vigente_desde <= NOW() AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW()))
FROM PAQUETE_ACTIVIDAD pa JOIN ACTIVIDAD ac ON ac.actividad_id = pa.actividad_id
WHERE pa.paquete_id = ?;

-- 6.5 Crear paquete con categoría (admin, RF17)
INSERT INTO PAQUETE (proveedor_id, categoria_id, destino_id, nombre, descripcion)
VALUES (?, ?, ?, ?, ?);

-- 6.6 Editar paquete / cambiar categoría (admin)
UPDATE PAQUETE
SET proveedor_id = ?, categoria_id = ?, destino_id = ?, nombre = ?, descripcion = ?
WHERE paquete_id = ?;

-- 6.7 Activar / desactivar paquete (admin)
UPDATE PAQUETE SET activo = ? WHERE paquete_id = ?;

-- 6.8 Componer el paquete: añadir hotel, vuelo o actividad
INSERT INTO PAQUETE_HOTEL (paquete_id, hotel_id, noches, regimen)
VALUES (?, ?, ?, ?)
ON DUPLICATE KEY UPDATE noches = VALUES(noches), regimen = VALUES(regimen);

INSERT INTO PAQUETE_VUELO (paquete_id, vuelo_id, sentido)
VALUES (?, ?, ?)
ON DUPLICATE KEY UPDATE sentido = VALUES(sentido);

INSERT INTO PAQUETE_ACTIVIDAD (paquete_id, actividad_id, orden, incluida)
VALUES (?, ?, ?, ?)
ON DUPLICATE KEY UPDATE orden = VALUES(orden), incluida = VALUES(incluida);

-- 6.9 Quitar componentes del paquete
DELETE FROM PAQUETE_HOTEL WHERE paquete_id = ? AND hotel_id = ?;
DELETE FROM PAQUETE_VUELO WHERE paquete_id = ? AND vuelo_id = ?;
DELETE FROM PAQUETE_ACTIVIDAD WHERE paquete_id = ? AND actividad_id = ?;

-- 6.10 Actividades de un destino (para componer paquetes)
SELECT actividad_id, nombre, edad_minima, duracion_min
FROM ACTIVIDAD
WHERE destino_id = ?
ORDER BY nombre;


/* 7. OFERTAS, PRECIO HISTÓRICO Y PROVEEDORES */

-- 7.1 Ofertas vigentes de un producto, de más barata a más cara
SELECT o.oferta_id, p.nombre AS proveedor, o.precio_actual, o.moneda, o.disponibilidad,
       o.condiciones,
       JSON_UNQUOTE(JSON_EXTRACT(o.condiciones, '$.url_reserva')) AS url_reserva,
       COALESCE((SELECT MAX(ph.registrado_en) FROM PRECIO_HISTORICO ph
                 WHERE ph.oferta_id = o.oferta_id), o.vigente_desde) AS actualizado_en
FROM OFERTA o
JOIN PROVEEDOR p ON p.proveedor_id = o.proveedor_id
WHERE o.tipo_producto = ? AND o.producto_id = ?
  AND o.disponibilidad > 0 AND o.vigente_desde <= NOW()
  AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())
ORDER BY o.precio_actual ASC;

-- 7.2 Crear oferta y registrar su primer precio en el histórico
INSERT INTO OFERTA (proveedor_id, tipo_producto, producto_id, moneda, precio_actual,
                    disponibilidad, condiciones, vigente_desde, vigente_hasta)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
INSERT INTO PRECIO_HISTORICO (oferta_id, precio) VALUES (LAST_INSERT_ID(), ?);

-- 7.3 Actualizar precio de una oferta (guardando el histórico)
UPDATE OFERTA SET precio_actual = ? WHERE oferta_id = ?;
INSERT INTO PRECIO_HISTORICO (oferta_id, precio) VALUES (?, ?);

-- 7.4 Actualizar disponibilidad
UPDATE OFERTA SET disponibilidad = ? WHERE oferta_id = ?;

-- 7.5 Historial de precios de una oferta
SELECT registrado_en, precio
FROM PRECIO_HISTORICO
WHERE oferta_id = ?
ORDER BY registrado_en;

-- 7.6 Finalizar una oferta (deja de ser vigente sin borrar su histórico)
UPDATE OFERTA SET vigente_hasta = NOW() WHERE oferta_id = ?;

-- 7.7 Proveedores: detalle, crear, modificar y desactivar
SELECT proveedor_id, nombre, tipo, api_ref, activo FROM PROVEEDOR WHERE proveedor_id = ?;
INSERT INTO PROVEEDOR (nombre, tipo, api_ref) VALUES (?, ?, ?);
UPDATE PROVEEDOR SET nombre = ?, tipo = ?, api_ref = ? WHERE proveedor_id = ?;
UPDATE PROVEEDOR SET activo = FALSE WHERE proveedor_id = ?;


/* 8. FAVORITOS  (RF19)*/

-- 8.1 Añadir a favoritos (hotel, vuelo o paquete). IGNORE evita el duplicado (UNIQUE)
INSERT IGNORE INTO FAVORITO (usuario_id, tipo_objetivo, objetivo_id) VALUES (?, ?, ?);

-- 8.2 Hoteles favoritos
SELECT f.favorito_id, h.hotel_id, h.nombre, h.categoria, d.nombre AS destino, f.creado_en
FROM FAVORITO f
JOIN HOTEL h ON f.tipo_objetivo = 'hotel' AND h.hotel_id = f.objetivo_id
JOIN DESTINO d ON d.destino_id = h.destino_id
WHERE f.usuario_id = ?
ORDER BY f.creado_en DESC;

-- 8.3 Vuelos favoritos
SELECT f.favorito_id, v.vuelo_id, v.numero_vuelo, a.nombre AS aerolinea,
       ao.codigo_iata AS origen, ad.codigo_iata AS destino, f.creado_en
FROM FAVORITO f
JOIN VUELO v ON f.tipo_objetivo = 'vuelo' AND v.vuelo_id = f.objetivo_id
JOIN AEROLINEA a ON a.aerolinea_id = v.aerolinea_id
JOIN AEROPUERTO ao ON ao.aeropuerto_id = v.origen_id
JOIN AEROPUERTO ad ON ad.aeropuerto_id = v.destino_id
WHERE f.usuario_id = ?
ORDER BY f.creado_en DESC;

-- 8.4 Paquetes favoritos
SELECT f.favorito_id, pq.paquete_id, pq.nombre, c.nombre AS categoria, d.nombre AS destino, f.creado_en
FROM FAVORITO f
JOIN PAQUETE pq ON f.tipo_objetivo = 'paquete' AND pq.paquete_id = f.objetivo_id
JOIN CATEGORIA_PAQUETE c ON c.categoria_id = pq.categoria_id
JOIN DESTINO d ON d.destino_id = pq.destino_id
WHERE f.usuario_id = ?
ORDER BY f.creado_en DESC;

-- 8.5 Quitar de favoritos
DELETE FROM FAVORITO WHERE favorito_id = ? AND usuario_id = ?;


/* 9. ALERTAS DE PRECIO */

-- 9.1 Crear alerta (hotel, vuelo o paquete)
INSERT INTO ALERTA_PRECIO (usuario_id, tipo_producto, producto_id, precio_objetivo, moneda)
VALUES (?, ?, ?, ?, ?);

-- 9.2 Alertas activas de un usuario con el nombre del producto
SELECT ap.alerta_id, ap.tipo_producto, ap.producto_id, ap.precio_objetivo, ap.moneda,
       ap.ultima_notificacion,
       CASE ap.tipo_producto
            WHEN 'hotel'   THEN h.nombre
            WHEN 'vuelo'   THEN CONCAT(ao.codigo_iata, ' - ', ad.codigo_iata)
            WHEN 'paquete' THEN pq.nombre
       END AS producto
FROM ALERTA_PRECIO ap
LEFT JOIN HOTEL h ON ap.tipo_producto = 'hotel' AND h.hotel_id = ap.producto_id
LEFT JOIN VUELO v ON ap.tipo_producto = 'vuelo' AND v.vuelo_id = ap.producto_id
LEFT JOIN AEROPUERTO ao ON ao.aeropuerto_id = v.origen_id
LEFT JOIN AEROPUERTO ad ON ad.aeropuerto_id = v.destino_id
LEFT JOIN PAQUETE pq ON ap.tipo_producto = 'paquete' AND pq.paquete_id = ap.producto_id
WHERE ap.usuario_id = ? AND ap.activa = TRUE;

-- 9.3 Desactivar alerta
UPDATE ALERTA_PRECIO SET activa = FALSE WHERE alerta_id = ? AND usuario_id = ?;

-- 9.4 Eliminar alerta
DELETE FROM ALERTA_PRECIO WHERE alerta_id = ? AND usuario_id = ?;

-- 9.5 Alertas disparadas (cualquier tipo)
SELECT ap.alerta_id, u.email, ap.tipo_producto, ap.producto_id,
       ap.precio_objetivo, MIN(o.precio_actual) AS precio_actual
FROM ALERTA_PRECIO ap
JOIN USUARIO u ON u.usuario_id = ap.usuario_id
JOIN OFERTA o ON o.tipo_producto = ap.tipo_producto AND o.producto_id = ap.producto_id
             AND o.moneda = ap.moneda AND o.disponibilidad > 0
             AND o.vigente_desde <= NOW() AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())
WHERE ap.activa = TRUE AND u.estado = 'activo'
  AND (ap.ultima_notificacion IS NULL OR ap.ultima_notificacion < DATE_SUB(NOW(), INTERVAL 1 DAY))
GROUP BY ap.alerta_id, u.email, ap.tipo_producto, ap.producto_id, ap.precio_objetivo
HAVING MIN(o.precio_actual) <= ap.precio_objetivo;

-- 9.6 Marcar alerta como notificada
UPDATE ALERTA_PRECIO SET ultima_notificacion = NOW() WHERE alerta_id = ?;


/* 10. RESERVAS Y PAGOS  (RF11, RF22) */

-- 10.1 Crear reserva (estado 'pendiente')
INSERT INTO RESERVA (usuario_id, tipo_producto, producto_id, fecha_inicio, fecha_fin, total, moneda)
VALUES (?, ?, ?, ?, ?, ?, ?);

-- 10.2 Añadir líneas a la reserva (datos_viaje = JSON con viajeros, habitación, etc.)
INSERT INTO DETALLE_RESERVA (reserva_id, tipo_item, item_id, cantidad, precio_unitario, datos_viaje)
VALUES (?, ?, ?, ?, ?, ?);

-- 10.3 Recalcular el total de la reserva a partir de sus líneas
UPDATE RESERVA r
SET r.total = (SELECT COALESCE(SUM(d.cantidad * d.precio_unitario), 0)
               FROM DETALLE_RESERVA d WHERE d.reserva_id = r.reserva_id)
WHERE r.reserva_id = ?;

-- 10.4 Reservas de un usuario
SELECT r.reserva_id, r.tipo_producto, r.producto_id, r.fecha_inicio, r.fecha_fin,
       r.estado, r.total, r.moneda,
       (SELECT COUNT(*) FROM DETALLE_RESERVA d WHERE d.reserva_id = r.reserva_id) AS lineas
FROM RESERVA r
WHERE r.usuario_id = ?
ORDER BY r.fecha_inicio DESC;

-- 10.5 Detalle de una reserva: cabecera, líneas y pagos
SELECT r.reserva_id, r.tipo_producto, r.producto_id, r.fecha_inicio, r.fecha_fin,
       r.estado, r.total, r.moneda
FROM RESERVA r
WHERE r.reserva_id = ? AND r.usuario_id = ?;

SELECT detalle_id, tipo_item, item_id, cantidad, precio_unitario,
       cantidad * precio_unitario AS subtotal, datos_viaje
FROM DETALLE_RESERVA
WHERE reserva_id = ?;

SELECT pg.pago_id, pg.referencia_externa, pg.importe, pg.estado, pg.pagado_en,
       pr.nombre AS pasarela, pr.canal
FROM PAGO pg
JOIN PROVEEDOR_RESERVA pr ON pr.proveedor_reserva_id = pg.proveedor_reserva_id
WHERE pg.reserva_id = ?;

-- 10.6 Cancelar reserva 
UPDATE RESERVA SET estado = 'cancelada'
WHERE reserva_id = ? AND usuario_id = ? AND estado IN ('pendiente', 'confirmada');

-- 10.7 Canales/pasarelas de un proveedor
SELECT proveedor_reserva_id, nombre, canal
FROM PROVEEDOR_RESERVA
WHERE proveedor_id = ?;

-- 10.8 Iniciar pago
INSERT INTO PAGO (reserva_id, proveedor_reserva_id, referencia_externa, importe)
SELECT r.reserva_id, ?, ?, r.total
FROM RESERVA r
WHERE r.reserva_id = ? AND r.estado = 'pendiente';

-- 10.9 Confirmar pago (callback de la pasarela) y confirmar la reserva
UPDATE PAGO SET estado = 'pagado', pagado_en = NOW()
WHERE referencia_externa = ? AND estado = 'pendiente';
UPDATE RESERVA SET estado = 'confirmada'
WHERE reserva_id = ? AND estado = 'pendiente';

-- 10.10 Pago fallido
UPDATE PAGO SET estado = 'fallido' WHERE referencia_externa = ? AND estado = 'pendiente';


/* 11. PROGRAMA DE PUNTOS  (RF24-RF30, RNF19)*/

-- 11.1 Saldo del usuario
SELECT cuenta_puntos_id, saldo, actualizado_en FROM CUENTA_PUNTOS WHERE usuario_id = ?;

-- 11.2 Historial de movimientos (ganados, canjeados, caducados, reversas)
SELECT m.movimiento_id, m.tipo, m.puntos, m.referencia_movimiento, m.creado_en, m.caduca_en,
       m.reserva_id, rp.nombre AS regla
FROM MOVIMIENTO_PUNTOS m
JOIN CUENTA_PUNTOS cp ON cp.cuenta_puntos_id = m.cuenta_puntos_id
LEFT JOIN REGLA_PUNTOS rp ON rp.regla_id = m.regla_id
WHERE cp.usuario_id = ?
ORDER BY m.creado_en DESC, m.movimiento_id DESC;

-- 11.3 Puntos que se ganarán con una compra y puntos aplicables 
SELECT FLOOR(? * rp.factor) AS puntos_a_ganar,
       (SELECT cp.saldo FROM CUENTA_PUNTOS cp WHERE cp.usuario_id = ?) AS puntos_aplicables
FROM REGLA_PUNTOS rp
WHERE rp.evento = 'compra' AND rp.vigente = TRUE
ORDER BY rp.factor DESC
LIMIT 1;

-- 11.4 Asignar puntos por reserva CONFIRMADA
INSERT INTO MOVIMIENTO_PUNTOS (cuenta_puntos_id, regla_id, reserva_id, tipo, puntos,
                               referencia_movimiento, caduca_en)
SELECT cp.cuenta_puntos_id, rp.regla_id, r.reserva_id, 'ganado', FLOOR(r.total * rp.factor),
       CONCAT('RESERVA-', r.reserva_id, '-GANADO'), DATE_ADD(CURDATE(), INTERVAL 12 MONTH)
FROM RESERVA r
JOIN CUENTA_PUNTOS cp ON cp.usuario_id = r.usuario_id
JOIN REGLA_PUNTOS rp ON rp.evento = 'compra' AND rp.vigente = TRUE
WHERE r.reserva_id = ? AND r.estado = 'confirmada'
  AND NOT EXISTS (SELECT 1 FROM MOVIMIENTO_PUNTOS m
                  WHERE m.reserva_id = r.reserva_id AND m.tipo = 'ganado')
ORDER BY rp.factor DESC
LIMIT 1;

-- 11.5 Aplicar el movimiento al saldo (el CHECK saldo >= 0 impide saldos negativos)
UPDATE CUENTA_PUNTOS SET saldo = saldo + ? WHERE cuenta_puntos_id = ?;

-- 11.6 Canjear puntos 
INSERT INTO MOVIMIENTO_PUNTOS (cuenta_puntos_id, reserva_id, tipo, puntos, referencia_movimiento)
VALUES (?, ?, 'canjeado', ?, ?);
INSERT INTO CANJE_PUNTOS (cuenta_puntos_id, movimiento_id, descripcion, valor)
VALUES (?, LAST_INSERT_ID(), ?, ?);
UPDATE CUENTA_PUNTOS SET saldo = saldo - ? WHERE cuenta_puntos_id = ?;

-- 11.7 Revertir los puntos de una reserva cancelada (RF28). Una sola reversa por movimiento.
INSERT INTO MOVIMIENTO_PUNTOS (cuenta_puntos_id, reserva_id, tipo, puntos,
                               referencia_movimiento, reversa_de_id)
SELECT m.cuenta_puntos_id, m.reserva_id, 'reversa', -m.puntos,
       CONCAT('REVERSA-', m.movimiento_id), m.movimiento_id
FROM MOVIMIENTO_PUNTOS m
WHERE m.reserva_id = ? AND m.tipo = 'ganado'
  AND NOT EXISTS (SELECT 1 FROM MOVIMIENTO_PUNTOS x
                  WHERE x.reversa_de_id = m.movimiento_id AND x.tipo = 'reversa');

-- 11.8 Puntos pendientes de caducar
SELECT m.movimiento_id, m.cuenta_puntos_id, m.puntos
FROM MOVIMIENTO_PUNTOS m
WHERE m.tipo = 'ganado' AND m.caduca_en < CURDATE()
  AND NOT EXISTS (SELECT 1 FROM MOVIMIENTO_PUNTOS x
                  WHERE x.reversa_de_id = m.movimiento_id);

-- 11.9 Registrar la caducidad de los puntos vencidos (el saldo se ajusta con 11.5)
INSERT INTO MOVIMIENTO_PUNTOS (cuenta_puntos_id, tipo, puntos, referencia_movimiento, reversa_de_id)
SELECT m.cuenta_puntos_id, 'caducado', -m.puntos, CONCAT('CADUCIDAD-', m.movimiento_id), m.movimiento_id
FROM MOVIMIENTO_PUNTOS m
WHERE m.tipo = 'ganado' AND m.caduca_en < CURDATE()
  AND NOT EXISTS (SELECT 1 FROM MOVIMIENTO_PUNTOS x WHERE x.reversa_de_id = m.movimiento_id);

-- 11.10 Reglas de puntos (admin, RF30): listar, crear, modificar, desactivar
SELECT regla_id, nombre, evento, factor, vigente FROM REGLA_PUNTOS ORDER BY vigente DESC, nombre;
INSERT INTO REGLA_PUNTOS (nombre, evento, factor) VALUES (?, ?, ?);
UPDATE REGLA_PUNTOS SET nombre = ?, evento = ?, factor = ?, vigente = ? WHERE regla_id = ?;

-- 11.11 Revisar movimientos de puntos (admin)
SELECT m.movimiento_id, u.email, m.tipo, m.puntos, m.referencia_movimiento, m.creado_en
FROM MOVIMIENTO_PUNTOS m
JOIN CUENTA_PUNTOS cp ON cp.cuenta_puntos_id = m.cuenta_puntos_id
JOIN USUARIO u ON u.usuario_id = cp.usuario_id
ORDER BY m.creado_en DESC
LIMIT 100;

-- 11.12 Auditoría (RNF19): cuentas cuyo saldo no coincide con la suma de sus movimientos
SELECT cp.cuenta_puntos_id, cp.usuario_id, cp.saldo,
       COALESCE(SUM(m.puntos), 0) AS suma_movimientos
FROM CUENTA_PUNTOS cp
LEFT JOIN MOVIMIENTO_PUNTOS m ON m.cuenta_puntos_id = cp.cuenta_puntos_id
GROUP BY cp.cuenta_puntos_id, cp.usuario_id, cp.saldo
HAVING cp.saldo <> COALESCE(SUM(m.puntos), 0);


/* 12. INCIDENCIAS, CONTENIDOS Y ADMINISTRACIÓN  (RF17, RF32) */

-- 12.1 Usuario crea incidencia (reserva_id puede ser NULL)
INSERT INTO INCIDENCIA (usuario_id, reserva_id, asunto, descripcion)
VALUES (?, ?, ?, ?);

-- 12.2 Incidencias de un usuario
SELECT incidencia_id, asunto, descripcion, estado, creada_en, reserva_id
FROM INCIDENCIA
WHERE usuario_id = ?
ORDER BY creada_en DESC;

-- 12.3 Admin: incidencias pendientes
SELECT i.incidencia_id, u.nombre, u.email, i.asunto, i.descripcion, i.creada_en, i.estado, i.reserva_id
FROM INCIDENCIA i
LEFT JOIN USUARIO u ON u.usuario_id = i.usuario_id
WHERE i.estado = 'pendiente'
ORDER BY i.creada_en ASC;

-- 12.4 Admin: gestionar incidencia (asignarse y cambiar estado)
UPDATE INCIDENCIA SET administrador_id = ?, estado = ? WHERE incidencia_id = ?;

-- 12.5 Contenidos publicados (público)
SELECT contenido_id, tipo, titulo, cuerpo, publicado_en
FROM CONTENIDO
WHERE estado = 'publicado'
ORDER BY publicado_en DESC;

-- 12.6 Admin: gestionar contenidos
SELECT c.contenido_id, c.tipo, c.titulo, c.estado, c.publicado_en, u.nombre AS autor
FROM CONTENIDO c
JOIN ADMINISTRADOR a ON a.administrador_id = c.administrador_id
JOIN USUARIO u ON u.usuario_id = a.usuario_id
ORDER BY c.contenido_id DESC;
INSERT INTO CONTENIDO (administrador_id, tipo, titulo, cuerpo) VALUES (?, ?, ?, ?);
UPDATE CONTENIDO SET tipo = ?, titulo = ?, cuerpo = ? WHERE contenido_id = ?;
UPDATE CONTENIDO SET estado = 'publicado', publicado_en = NOW() WHERE contenido_id = ?;
UPDATE CONTENIDO SET estado = 'borrador', publicado_en = NULL WHERE contenido_id = ?;
DELETE FROM CONTENIDO WHERE contenido_id = ?;

-- 12.7 Admin: panel resumen
SELECT
  (SELECT COUNT(*) FROM USUARIO WHERE estado = 'activo')        AS usuarios,
  (SELECT COUNT(*) FROM HOTEL)                                  AS hoteles,
  (SELECT COUNT(*) FROM VUELO)                                  AS vuelos,
  (SELECT COUNT(*) FROM PAQUETE WHERE activo = TRUE)            AS paquetes_activos,
  (SELECT COUNT(*) FROM RESERVA WHERE estado = 'confirmada')    AS reservas_confirmadas,
  (SELECT COALESCE(SUM(saldo), 0) FROM CUENTA_PUNTOS)           AS puntos_en_circulacion,
  (SELECT COUNT(*) FROM INCIDENCIA WHERE estado = 'pendiente')  AS incidencias_pendientes;


/* 13. ÍNDICES ADICIONALES*/

CREATE INDEX idx_oferta_vigencia ON OFERTA (vigente_desde, vigente_hasta);
CREATE INDEX idx_mov_cuenta ON MOVIMIENTO_PUNTOS (cuenta_puntos_id, creado_en);
CREATE INDEX idx_mov_reserva ON MOVIMIENTO_PUNTOS (reserva_id, tipo);
CREATE INDEX idx_sesion_token ON SESION (token_hash);
CREATE INDEX idx_incidencia_estado ON INCIDENCIA (estado, creada_en);
CREATE INDEX idx_alerta_activa ON ALERTA_PRECIO (activa);