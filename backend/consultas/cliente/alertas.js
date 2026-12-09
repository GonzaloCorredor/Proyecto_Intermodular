import { ejecutarConsulta } from '../comun/consulta.js';

const crearAlerta = (
    usuario_id,
    tipo_producto,
    producto_id,
    precio_objetivo,
    moneda,
    callback
) => {
    ejecutarConsulta(
        `INSERT INTO ALERTA_PRECIO
            (usuario_id, tipo_producto, producto_id, precio_objetivo, moneda)
         VALUES (?, ?, ?, ?, ?);`,
        [usuario_id, tipo_producto, producto_id, precio_objetivo, moneda],
        callback
    );
};

const listarAlertasUsuario = (usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT ap.alerta_id, ap.tipo_producto, ap.producto_id, ap.precio_objetivo,
                ap.moneda, ap.ultima_notificacion,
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
         WHERE ap.usuario_id = ? AND ap.activa = TRUE;`,
        [usuario_id],
        callback
    );
};

const desactivarAlerta = (alerta_id, usuario_id, callback) => {
    ejecutarConsulta(
        'UPDATE ALERTA_PRECIO SET activa = FALSE WHERE alerta_id = ? AND usuario_id = ?;',
        [alerta_id, usuario_id],
        callback
    );
};

const eliminarAlerta = (alerta_id, usuario_id, callback) => {
    ejecutarConsulta(
        'DELETE FROM ALERTA_PRECIO WHERE alerta_id = ? AND usuario_id = ?;',
        [alerta_id, usuario_id],
        callback
    );
};

const listarAlertasDisparadas = (callback) => {
    ejecutarConsulta(
        `SELECT ap.alerta_id, u.email, ap.tipo_producto, ap.producto_id,
                ap.precio_objetivo, MIN(o.precio_actual) AS precio_actual
         FROM ALERTA_PRECIO ap
         JOIN USUARIO u ON u.usuario_id = ap.usuario_id
         JOIN OFERTA o ON o.tipo_producto = ap.tipo_producto
                      AND o.producto_id = ap.producto_id
                      AND o.moneda = ap.moneda AND o.disponibilidad > 0
                      AND o.vigente_desde <= NOW()
                      AND (o.vigente_hasta IS NULL OR o.vigente_hasta >= NOW())
         WHERE ap.activa = TRUE AND u.estado = 'activo'
           AND (ap.ultima_notificacion IS NULL
                OR ap.ultima_notificacion < DATE_SUB(NOW(), INTERVAL 1 DAY))
         GROUP BY ap.alerta_id, u.email, ap.tipo_producto, ap.producto_id, ap.precio_objetivo
         HAVING MIN(o.precio_actual) <= ap.precio_objetivo;`,
        callback
    );
};

const marcarAlertaNotificada = (alerta_id, callback) => {
    ejecutarConsulta(
        'UPDATE ALERTA_PRECIO SET ultima_notificacion = NOW() WHERE alerta_id = ?;',
        [alerta_id],
        callback
    );
};

export {
    crearAlerta,
    listarAlertasUsuario,
    desactivarAlerta,
    eliminarAlerta,
    listarAlertasDisparadas,
    marcarAlertaNotificada
};
