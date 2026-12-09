import { ejecutarConsulta } from '../comun/consulta.js';

const listarVuelos = (moneda, callback) => {
    ejecutarConsulta(
        `SELECT v.vuelo_id, v.numero_vuelo, v.tipo_trayecto, a.nombre AS aerolinea,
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
         ORDER BY ao.codigo_iata, ad.codigo_iata;`,
        [moneda],
        callback
    );
};

const obtenerVueloPorId = (vuelo_id, callback) => {
    ejecutarConsulta(
        `SELECT v.vuelo_id, v.numero_vuelo, v.tipo_trayecto,
                a.nombre AS aerolinea, a.codigo_iata AS aerolinea_iata,
                ao.nombre AS origen_nombre, ao.codigo_iata AS origen_iata,
                ao.zona_horaria AS origen_zona,
                ad.nombre AS destino_nombre, ad.codigo_iata AS destino_iata,
                ad.zona_horaria AS destino_zona,
                p.nombre AS proveedor
         FROM VUELO v
         JOIN AEROLINEA a ON a.aerolinea_id = v.aerolinea_id
         JOIN AEROPUERTO ao ON ao.aeropuerto_id = v.origen_id
         JOIN AEROPUERTO ad ON ad.aeropuerto_id = v.destino_id
         JOIN PROVEEDOR p ON p.proveedor_id = v.proveedor_id
         WHERE v.vuelo_id = ?;`,
        [vuelo_id],
        callback
    );
};

const listarEscalasVuelo = (vuelo_id, callback) => {
    ejecutarConsulta(
        `SELECT e.escala_id, e.orden, ap.codigo_iata, ap.nombre AS aeropuerto,
                e.llegada, e.salida
         FROM ESCALA e
         JOIN AEROPUERTO ap ON ap.aeropuerto_id = e.aeropuerto_id
         WHERE e.vuelo_id = ?
         ORDER BY e.orden;`,
        [vuelo_id],
        callback
    );
};

const buscarVuelos = (
    moneda,
    origen,
    destino,
    fecha,
    maxEscalas,
    aerolinea_id,
    callback
) => {
    const aerolinea = aerolinea_id ?? null;

    ejecutarConsulta(
        `SELECT v.vuelo_id, v.numero_vuelo, a.nombre AS aerolinea,
                ao.codigo_iata AS origen, ad.codigo_iata AS destino,
                COALESCE(esc.total, 0) AS escalas,
                JSON_UNQUOTE(JSON_EXTRACT(o.condiciones, '$.fecha_salida')) AS fecha_salida,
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
                      AND o.vigente_desde <= NOW()
                      AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())
         JOIN PROVEEDOR p ON p.proveedor_id = o.proveedor_id
         WHERE ao.codigo_iata = ? AND ad.codigo_iata = ?
           AND DATE(JSON_UNQUOTE(JSON_EXTRACT(o.condiciones, '$.fecha_salida'))) = ?
           AND COALESCE(esc.total, 0) <= ?
           AND (? IS NULL OR a.aerolinea_id = ?)
         ORDER BY o.precio_actual ASC;`,
        [moneda, origen, destino, fecha, maxEscalas, aerolinea, aerolinea],
        callback
    );
};

const buscarVuelosFlexibles = (moneda, origen, destino, fecha, dias, callback) => {
    ejecutarConsulta(
        `SELECT v.vuelo_id, a.nombre AS aerolinea, COALESCE(esc.total, 0) AS escalas,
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
                      AND o.vigente_desde <= NOW()
                      AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())
         WHERE ao.codigo_iata = ? AND ad.codigo_iata = ?
           AND DATE(JSON_UNQUOTE(JSON_EXTRACT(o.condiciones, '$.fecha_salida')))
               BETWEEN DATE_SUB(?, INTERVAL ? DAY) AND DATE_ADD(?, INTERVAL ? DAY)
         ORDER BY o.precio_actual ASC;`,
        [moneda, origen, destino, fecha, dias, fecha, dias],
        callback
    );
};

const compararAerolineas = (moneda, origen, destino, callback) => {
    ejecutarConsulta(
        `SELECT a.aerolinea_id, a.nombre AS aerolinea, MIN(o.precio_actual) AS precio_minimo
         FROM VUELO v
         JOIN AEROLINEA a ON a.aerolinea_id = v.aerolinea_id
         JOIN AEROPUERTO ao ON ao.aeropuerto_id = v.origen_id
         JOIN AEROPUERTO ad ON ad.aeropuerto_id = v.destino_id
         JOIN OFERTA o ON o.tipo_producto = 'vuelo' AND o.producto_id = v.vuelo_id
                      AND o.moneda = ? AND o.disponibilidad > 0
                      AND o.vigente_desde <= NOW()
                      AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())
         WHERE ao.codigo_iata = ? AND ad.codigo_iata = ?
         GROUP BY a.aerolinea_id, a.nombre
         ORDER BY precio_minimo;`,
        [moneda, origen, destino],
        callback
    );
};

const crearVuelo = (
    proveedor_id,
    aerolinea_id,
    origen_id,
    destino_id,
    numero_vuelo,
    tipo_trayecto,
    callback
) => {
    ejecutarConsulta(
        `INSERT INTO VUELO
            (proveedor_id, aerolinea_id, origen_id, destino_id, numero_vuelo, tipo_trayecto)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [
            proveedor_id,
            aerolinea_id,
            origen_id,
            destino_id,
            numero_vuelo,
            tipo_trayecto
        ],
        callback
    );
};

const modificarVuelo = (
    vuelo_id,
    proveedor_id,
    aerolinea_id,
    origen_id,
    destino_id,
    numero_vuelo,
    tipo_trayecto,
    callback
) => {
    ejecutarConsulta(
        `UPDATE VUELO
         SET proveedor_id = ?, aerolinea_id = ?, origen_id = ?, destino_id = ?,
             numero_vuelo = ?, tipo_trayecto = ?
         WHERE vuelo_id = ?;`,
        [
            proveedor_id,
            aerolinea_id,
            origen_id,
            destino_id,
            numero_vuelo,
            tipo_trayecto,
            vuelo_id
        ],
        callback
    );
};

const anadirEscala = (vuelo_id, aeropuerto_id, orden, llegada, salida, callback) => {
    ejecutarConsulta(
        `INSERT INTO ESCALA (vuelo_id, aeropuerto_id, orden, llegada, salida)
         VALUES (?, ?, ?, ?, ?);`,
        [vuelo_id, aeropuerto_id, orden, llegada, salida],
        callback
    );
};

const eliminarVuelo = (vuelo_id, callback) => {
    ejecutarTransaccion(
        [
            {
                sql: `DELETE FROM PRECIO_HISTORICO WHERE oferta_id IN
                      (SELECT oferta_id FROM OFERTA
                       WHERE tipo_producto = 'vuelo' AND producto_id = ?);`,
                parametros: [vuelo_id]
            },
            {
                sql: "DELETE FROM OFERTA WHERE tipo_producto = 'vuelo' AND producto_id = ?;",
                parametros: [vuelo_id]
            },
            {
                sql: "DELETE FROM FAVORITO WHERE tipo_objetivo = 'vuelo' AND objetivo_id = ?;",
                parametros: [vuelo_id]
            },
            {
                sql: "DELETE FROM ALERTA_PRECIO WHERE tipo_producto = 'vuelo' AND producto_id = ?;",
                parametros: [vuelo_id]
            },
            {
                sql: 'DELETE FROM PAQUETE_VUELO WHERE vuelo_id = ?;',
                parametros: [vuelo_id]
            },
            {
                sql: 'DELETE FROM ESCALA WHERE vuelo_id = ?;',
                parametros: [vuelo_id]
            },
            {
                sql: 'DELETE FROM VUELO WHERE vuelo_id = ?;',
                parametros: [vuelo_id]
            }
        ],
        callback
    );
};

export {
    listarVuelos,
    obtenerVueloPorId,
    listarEscalasVuelo,
    buscarVuelos,
    buscarVuelosFlexibles,
    compararAerolineas,
    crearVuelo,
    modificarVuelo,
    anadirEscala,
    eliminarVuelo
};
