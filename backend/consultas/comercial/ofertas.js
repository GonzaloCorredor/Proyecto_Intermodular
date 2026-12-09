import { aJSON, ejecutarConsulta, ejecutarTransaccion } from '../comun/consulta.js';

const listarOfertasProducto = (tipo_producto, producto_id, callback) => {
    ejecutarConsulta(
        `SELECT o.oferta_id, p.nombre AS proveedor, o.precio_actual, o.moneda,
                o.disponibilidad, o.condiciones,
                JSON_UNQUOTE(JSON_EXTRACT(o.condiciones, '$.url_reserva')) AS url_reserva,
                COALESCE((SELECT MAX(ph.registrado_en) FROM PRECIO_HISTORICO ph
                          WHERE ph.oferta_id = o.oferta_id), o.vigente_desde) AS actualizado_en
         FROM OFERTA o
         JOIN PROVEEDOR p ON p.proveedor_id = o.proveedor_id
         WHERE o.tipo_producto = ? AND o.producto_id = ?
           AND o.disponibilidad > 0 AND o.vigente_desde <= NOW()
           AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())
         ORDER BY o.precio_actual ASC;`,
        [tipo_producto, producto_id],
        callback
    );
};

const crearOferta = (
    proveedor_id,
    tipo_producto,
    producto_id,
    moneda,
    precio_actual,
    disponibilidad,
    condiciones,
    vigente_desde,
    vigente_hasta,
    callback
) => {
    ejecutarTransaccion(
        [
            {
                sql: `INSERT INTO OFERTA
                        (proveedor_id, tipo_producto, producto_id, moneda, precio_actual,
                         disponibilidad, condiciones, vigente_desde, vigente_hasta)
                      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
                parametros: [
                    proveedor_id,
                    tipo_producto,
                    producto_id,
                    moneda,
                    precio_actual,
                    disponibilidad,
                    aJSON(condiciones),
                    vigente_desde,
                    vigente_hasta
                ]
            },
            {
                sql: `INSERT INTO PRECIO_HISTORICO (oferta_id, precio)
                      VALUES (LAST_INSERT_ID(), ?);`,
                parametros: [precio_actual]
            }
        ],
        callback
    );
};

const actualizarPrecioOferta = (oferta_id, precio, callback) => {
    ejecutarTransaccion(
        [
            {
                sql: 'UPDATE OFERTA SET precio_actual = ? WHERE oferta_id = ?;',
                parametros: [precio, oferta_id]
            },
            {
                sql: `INSERT INTO PRECIO_HISTORICO (oferta_id, precio)
                      VALUES (?, ?);`,
                parametros: [oferta_id, precio]
            }
        ],
        callback
    );
};

const actualizarDisponibilidadOferta = (oferta_id, disponibilidad, callback) => {
    ejecutarConsulta(
        'UPDATE OFERTA SET disponibilidad = ? WHERE oferta_id = ?;',
        [disponibilidad, oferta_id],
        callback
    );
};

const listarHistorialPrecios = (oferta_id, callback) => {
    ejecutarConsulta(
        `SELECT registrado_en, precio
         FROM PRECIO_HISTORICO
         WHERE oferta_id = ?
         ORDER BY registrado_en;`,
        [oferta_id],
        callback
    );
};

const finalizarOferta = (oferta_id, callback) => {
    ejecutarConsulta(
        'UPDATE OFERTA SET vigente_hasta = NOW() WHERE oferta_id = ?;',
        [oferta_id],
        callback
    );
};

export {
    listarOfertasProducto,
    crearOferta,
    actualizarPrecioOferta,
    actualizarDisponibilidadOferta,
    listarHistorialPrecios,
    finalizarOferta
};
