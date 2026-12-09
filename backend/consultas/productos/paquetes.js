import { ejecutarConsulta } from '../comun/consulta.js';

const buscarPaquetes = (
    moneda,
    fecha,
    categoriaCodigo,
    destino_id,
    precioMin,
    precioMax,
    nochesMin,
    nochesMax,
    excluirSoloAdultos,
    callback
) => {
    const categoria = categoriaCodigo ?? null;
    const destino = destino_id ?? null;
    const excluirSoloAdultosFiltro = excluirSoloAdultos ?? 0;

    ejecutarConsulta(
        `SELECT pq.paquete_id, pq.nombre, c.codigo AS categoria_codigo,
                c.nombre AS categoria, c.solo_adultos, d.nombre AS destino, d.pais,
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
         LEFT JOIN (SELECT paquete_id, SUM(noches) AS noches
                    FROM PAQUETE_HOTEL GROUP BY paquete_id) dur
                ON dur.paquete_id = pq.paquete_id
         WHERE pq.activo = TRUE
           AND (? IS NULL OR c.codigo = ?)
           AND (? IS NULL OR pq.destino_id = ?)
           AND op.precio_desde BETWEEN ? AND ?
           AND COALESCE(dur.noches, 0) BETWEEN ? AND ?
           AND (c.solo_adultos = FALSE OR ? = 0)
         ORDER BY op.precio_desde ASC;`,
        [
            moneda,
            fecha,
            fecha,
            categoria,
            categoria,
            destino,
            destino,
            precioMin,
            precioMax,
            nochesMin,
            nochesMax,
            excluirSoloAdultosFiltro
        ],
        callback
    );
};

const obtenerPaquetePorId = (paquete_id, callback) => {
    ejecutarConsulta(
        `SELECT pq.paquete_id, pq.nombre, pq.descripcion, pq.activo,
                c.codigo AS categoria_codigo, c.nombre AS categoria, c.solo_adultos,
                d.nombre AS destino, d.pais, p.nombre AS proveedor
         FROM PAQUETE pq
         JOIN CATEGORIA_PAQUETE c ON c.categoria_id = pq.categoria_id
         JOIN DESTINO d ON d.destino_id = pq.destino_id
         JOIN PROVEEDOR p ON p.proveedor_id = pq.proveedor_id
         WHERE pq.paquete_id = ?;`,
        [paquete_id],
        callback
    );
};

const listarHotelesPaquete = (paquete_id, callback) => {
    ejecutarConsulta(
        `SELECT h.hotel_id, h.nombre, h.categoria, ph.noches, ph.regimen
         FROM PAQUETE_HOTEL ph
         JOIN HOTEL h ON h.hotel_id = ph.hotel_id
         WHERE ph.paquete_id = ?;`,
        [paquete_id],
        callback
    );
};

const listarVuelosPaquete = (paquete_id, callback) => {
    ejecutarConsulta(
        `SELECT v.vuelo_id, v.numero_vuelo, pv.sentido,
                ao.codigo_iata AS origen, ad.codigo_iata AS destino
         FROM PAQUETE_VUELO pv
         JOIN VUELO v ON v.vuelo_id = pv.vuelo_id
         JOIN AEROPUERTO ao ON ao.aeropuerto_id = v.origen_id
         JOIN AEROPUERTO ad ON ad.aeropuerto_id = v.destino_id
         WHERE pv.paquete_id = ?;`,
        [paquete_id],
        callback
    );
};

const listarActividadesPaquete = (paquete_id, callback) => {
    ejecutarConsulta(
        `SELECT ac.actividad_id, ac.nombre, ac.edad_minima, ac.duracion_min,
                pa.orden, pa.incluida
         FROM PAQUETE_ACTIVIDAD pa
         JOIN ACTIVIDAD ac ON ac.actividad_id = pa.actividad_id
         WHERE pa.paquete_id = ?
         ORDER BY pa.orden;`,
        [paquete_id],
        callback
    );
};

const obtenerDesglosePrecioPaquete = (paquete_id, callback) => {
    ejecutarConsulta(
        `SELECT 'hotel' AS tipo_item, h.hotel_id AS item_id, h.nombre,
                ph.noches AS cantidad, TRUE AS incluido,
                (SELECT MIN(o.precio_actual) FROM OFERTA o
                 WHERE o.tipo_producto = 'hotel' AND o.producto_id = h.hotel_id
                   AND o.disponibilidad > 0
                   AND o.vigente_desde <= NOW()
                   AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())) AS precio_unitario
         FROM PAQUETE_HOTEL ph
         JOIN HOTEL h ON h.hotel_id = ph.hotel_id
         WHERE ph.paquete_id = ?
         UNION ALL
         SELECT 'vuelo', v.vuelo_id, CONCAT(v.numero_vuelo, ' (', pv.sentido, ')'), 1, TRUE,
                (SELECT MIN(o.precio_actual) FROM OFERTA o
                 WHERE o.tipo_producto = 'vuelo' AND o.producto_id = v.vuelo_id
                   AND o.disponibilidad > 0
                   AND o.vigente_desde <= NOW()
                   AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW()))
         FROM PAQUETE_VUELO pv
         JOIN VUELO v ON v.vuelo_id = pv.vuelo_id
         WHERE pv.paquete_id = ?
         UNION ALL
         SELECT 'actividad', ac.actividad_id, ac.nombre, 1, pa.incluida,
                (SELECT MIN(o.precio_actual) FROM OFERTA o
                 WHERE o.tipo_producto = 'actividad' AND o.producto_id = ac.actividad_id
                   AND o.disponibilidad > 0
                   AND o.vigente_desde <= NOW()
                   AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW()))
         FROM PAQUETE_ACTIVIDAD pa
         JOIN ACTIVIDAD ac ON ac.actividad_id = pa.actividad_id
         WHERE pa.paquete_id = ?;`,
        [paquete_id, paquete_id, paquete_id, paquete_id],
        callback
    );
};

const crearPaquete = (
    proveedor_id,
    categoria_id,
    destino_id,
    nombre,
    descripcion,
    callback
) => {
    ejecutarConsulta(
        `INSERT INTO PAQUETE (proveedor_id, categoria_id, destino_id, nombre, descripcion)
         VALUES (?, ?, ?, ?, ?);`,
        [proveedor_id, categoria_id, destino_id, nombre, descripcion],
        callback
    );
};

const editarPaquete = (
    paquete_id,
    proveedor_id,
    categoria_id,
    destino_id,
    nombre,
    descripcion,
    callback
) => {
    ejecutarConsulta(
        `UPDATE PAQUETE
         SET proveedor_id = ?, categoria_id = ?, destino_id = ?, nombre = ?, descripcion = ?
         WHERE paquete_id = ?;`,
        [proveedor_id, categoria_id, destino_id, nombre, descripcion, paquete_id],
        callback
    );
};

const cambiarEstadoPaquete = (paquete_id, activo, callback) => {
    ejecutarConsulta(
        'UPDATE PAQUETE SET activo = ? WHERE paquete_id = ?;',
        [activo, paquete_id],
        callback
    );
};

const anadirHotelPaquete = (paquete_id, hotel_id, noches, regimen, callback) => {
    ejecutarConsulta(
        `INSERT INTO PAQUETE_HOTEL (paquete_id, hotel_id, noches, regimen)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE noches = VALUES(noches), regimen = VALUES(regimen);`,
        [paquete_id, hotel_id, noches, regimen],
        callback
    );
};

const anadirVueloPaquete = (paquete_id, vuelo_id, sentido, callback) => {
    ejecutarConsulta(
        `INSERT INTO PAQUETE_VUELO (paquete_id, vuelo_id, sentido)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE sentido = VALUES(sentido);`,
        [paquete_id, vuelo_id, sentido],
        callback
    );
};

const anadirActividadPaquete = (
    paquete_id,
    actividad_id,
    orden,
    incluida,
    callback
) => {
    ejecutarConsulta(
        `INSERT INTO PAQUETE_ACTIVIDAD (paquete_id, actividad_id, orden, incluida)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE orden = VALUES(orden), incluida = VALUES(incluida);`,
        [paquete_id, actividad_id, orden, incluida],
        callback
    );
};

const quitarHotelPaquete = (paquete_id, hotel_id, callback) => {
    ejecutarConsulta(
        'DELETE FROM PAQUETE_HOTEL WHERE paquete_id = ? AND hotel_id = ?;',
        [paquete_id, hotel_id],
        callback
    );
};

const quitarVueloPaquete = (paquete_id, vuelo_id, callback) => {
    ejecutarConsulta(
        'DELETE FROM PAQUETE_VUELO WHERE paquete_id = ? AND vuelo_id = ?;',
        [paquete_id, vuelo_id],
        callback
    );
};

const quitarActividadPaquete = (paquete_id, actividad_id, callback) => {
    ejecutarConsulta(
        'DELETE FROM PAQUETE_ACTIVIDAD WHERE paquete_id = ? AND actividad_id = ?;',
        [paquete_id, actividad_id],
        callback
    );
};

const listarActividadesDestino = (destino_id, callback) => {
    ejecutarConsulta(
        `SELECT actividad_id, nombre, edad_minima, duracion_min
         FROM ACTIVIDAD
         WHERE destino_id = ?
         ORDER BY nombre;`,
        [destino_id],
        callback
    );
};

export {
    buscarPaquetes,
    obtenerPaquetePorId,
    listarHotelesPaquete,
    listarVuelosPaquete,
    listarActividadesPaquete,
    obtenerDesglosePrecioPaquete,
    crearPaquete,
    editarPaquete,
    cambiarEstadoPaquete,
    anadirHotelPaquete,
    anadirVueloPaquete,
    anadirActividadPaquete,
    quitarHotelPaquete,
    quitarVueloPaquete,
    quitarActividadPaquete,
    listarActividadesDestino
};
