import { aJSON, ejecutarConsulta, ejecutarTransaccion } from '../comun/consulta.js';

const listarHoteles = (moneda, callback) => {
    ejecutarConsulta(
        `SELECT h.hotel_id, h.nombre, h.categoria, h.direccion,
                d.nombre AS destino, d.pais, op.precio_desde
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
         ORDER BY h.categoria DESC, h.nombre;`,
        [moneda],
        callback
    );
};

const obtenerHotelPorId = (hotel_id, callback) => {
    ejecutarConsulta(
        `SELECT h.hotel_id, h.nombre, h.categoria, h.direccion, h.descripcion,
                d.nombre AS destino, d.pais, p.nombre AS proveedor
         FROM HOTEL h
         JOIN DESTINO d ON d.destino_id = h.destino_id
         JOIN PROVEEDOR p ON p.proveedor_id = h.proveedor_id
         WHERE h.hotel_id = ?;`,
        [hotel_id],
        callback
    );
};

const listarServiciosHotel = (hotel_id, callback) => {
    ejecutarConsulta(
        `SELECT s.servicio_id, s.nombre, hs.incluido, hs.detalle
         FROM HOTEL_SERVICIO hs
         JOIN SERVICIO s ON s.servicio_id = hs.servicio_id
         WHERE hs.hotel_id = ?
         ORDER BY s.nombre;`,
        [hotel_id],
        callback
    );
};

const listarHabitacionesHotel = (hotel_id, callback) => {
    ejecutarConsulta(
        `SELECT habitacion_id, tipo, capacidad_adultos, capacidad_ninos, caracteristicas
         FROM HABITACION
         WHERE hotel_id = ?;`,
        [hotel_id],
        callback
    );
};

const buscarHoteles = (
    moneda,
    fecha,
    ciudad,
    categoria,
    precioMin,
    precioMax,
    adultos,
    ninos,
    callback
) => {
    ejecutarConsulta(
        `SELECT h.hotel_id, h.nombre, h.categoria, h.direccion,
                d.nombre AS destino, op.precio_desde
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
         ORDER BY op.precio_desde ASC;`,
        [moneda, fecha, fecha, ciudad, categoria, precioMin, precioMax, adultos, ninos],
        callback
    );
};

const buscarHotelesPorServicios = (ciudad, servicios, callback) => {
    if (!Array.isArray(servicios) || servicios.length === 0) {
        return callback(new Error('Debes indicar al menos un servicio.'));
    }

    ejecutarConsulta(
        `SELECT h.hotel_id, h.nombre, h.categoria, d.nombre AS destino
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
         ORDER BY h.categoria DESC;`,
        [ciudad, servicios, servicios.length],
        callback
    );
};

const crearHotel = (
    proveedor_id,
    destino_id,
    nombre,
    categoria,
    direccion,
    descripcion,
    callback
) => {
    ejecutarConsulta(
        `INSERT INTO HOTEL
            (proveedor_id, destino_id, nombre, categoria, direccion, descripcion)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [proveedor_id, destino_id, nombre, categoria, direccion, descripcion],
        callback
    );
};

const modificarHotel = (
    hotel_id,
    proveedor_id,
    destino_id,
    nombre,
    categoria,
    direccion,
    descripcion,
    callback
) => {
    ejecutarConsulta(
        `UPDATE HOTEL
         SET proveedor_id = ?, destino_id = ?, nombre = ?, categoria = ?,
             direccion = ?, descripcion = ?
         WHERE hotel_id = ?;`,
        [
            proveedor_id,
            destino_id,
            nombre,
            categoria,
            direccion,
            descripcion,
            hotel_id
        ],
        callback
    );
};

const asignarServicioHotel = (hotel_id, servicio_id, incluido, detalle, callback) => {
    ejecutarConsulta(
        `INSERT INTO HOTEL_SERVICIO (hotel_id, servicio_id, incluido, detalle)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE incluido = VALUES(incluido), detalle = VALUES(detalle);`,
        [hotel_id, servicio_id, incluido, detalle],
        callback
    );
};

const quitarServicioHotel = (hotel_id, servicio_id, callback) => {
    ejecutarConsulta(
        'DELETE FROM HOTEL_SERVICIO WHERE hotel_id = ? AND servicio_id = ?;',
        [hotel_id, servicio_id],
        callback
    );
};

const crearHabitacion = (
    hotel_id,
    tipo,
    capacidad_adultos,
    capacidad_ninos,
    caracteristicas,
    callback
) => {
    ejecutarConsulta(
        `INSERT INTO HABITACION
            (hotel_id, tipo, capacidad_adultos, capacidad_ninos, caracteristicas)
         VALUES (?, ?, ?, ?, ?);`,
        [
            hotel_id,
            tipo,
            capacidad_adultos,
            capacidad_ninos,
            aJSON(caracteristicas)
        ],
        callback
    );
};

const eliminarHotel = (hotel_id, callback) => {
    ejecutarTransaccion(
        [
            {
                sql: `DELETE FROM PRECIO_HISTORICO WHERE oferta_id IN
                      (SELECT oferta_id FROM OFERTA
                       WHERE tipo_producto = 'hotel' AND producto_id = ?);`,
                parametros: [hotel_id]
            },
            {
                sql: "DELETE FROM OFERTA WHERE tipo_producto = 'hotel' AND producto_id = ?;",
                parametros: [hotel_id]
            },
            {
                sql: "DELETE FROM FAVORITO WHERE tipo_objetivo = 'hotel' AND objetivo_id = ?;",
                parametros: [hotel_id]
            },
            {
                sql: "DELETE FROM ALERTA_PRECIO WHERE tipo_producto = 'hotel' AND producto_id = ?;",
                parametros: [hotel_id]
            },
            {
                sql: 'DELETE FROM HOTEL WHERE hotel_id = ?;',
                parametros: [hotel_id]
            }
        ],
        callback
    );
};

export {
    listarHoteles,
    obtenerHotelPorId,
    listarServiciosHotel,
    listarHabitacionesHotel,
    buscarHoteles,
    buscarHotelesPorServicios,
    crearHotel,
    modificarHotel,
    asignarServicioHotel,
    quitarServicioHotel,
    crearHabitacion,
    eliminarHotel
};
