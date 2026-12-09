import { aJSON, ejecutarConsulta, ejecutarTransaccion } from '../comun/consulta.js';

const crearReserva = (
    usuario_id,
    tipo_producto,
    producto_id,
    fecha_inicio,
    fecha_fin,
    total,
    moneda,
    callback
) => {
    ejecutarConsulta(
        `INSERT INTO RESERVA
            (usuario_id, tipo_producto, producto_id, fecha_inicio, fecha_fin, total, moneda)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [usuario_id, tipo_producto, producto_id, fecha_inicio, fecha_fin, total, moneda],
        callback
    );
};

const anadirDetalleReserva = (
    reserva_id,
    tipo_item,
    item_id,
    cantidad,
    precio_unitario,
    datos_viaje,
    callback
) => {
    ejecutarConsulta(
        `INSERT INTO DETALLE_RESERVA
            (reserva_id, tipo_item, item_id, cantidad, precio_unitario, datos_viaje)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [
            reserva_id,
            tipo_item,
            item_id,
            cantidad,
            precio_unitario,
            aJSON(datos_viaje)
        ],
        callback
    );
};

const recalcularTotalReserva = (reserva_id, callback) => {
    ejecutarConsulta(
        `UPDATE RESERVA r
         SET r.total = (SELECT COALESCE(SUM(d.cantidad * d.precio_unitario), 0)
                        FROM DETALLE_RESERVA d WHERE d.reserva_id = r.reserva_id)
         WHERE r.reserva_id = ?;`,
        [reserva_id],
        callback
    );
};

const listarReservasUsuario = (usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT r.reserva_id, r.tipo_producto, r.producto_id, r.fecha_inicio,
                r.fecha_fin, r.estado, r.total, r.moneda,
                (SELECT COUNT(*) FROM DETALLE_RESERVA d
                 WHERE d.reserva_id = r.reserva_id) AS lineas
         FROM RESERVA r
         WHERE r.usuario_id = ?
         ORDER BY r.fecha_inicio DESC;`,
        [usuario_id],
        callback
    );
};

const obtenerReservaPorId = (reserva_id, usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT r.reserva_id, r.tipo_producto, r.producto_id, r.fecha_inicio,
                r.fecha_fin, r.estado, r.total, r.moneda
         FROM RESERVA r
         WHERE r.reserva_id = ? AND r.usuario_id = ?;`,
        [reserva_id, usuario_id],
        callback
    );
};

const obtenerReservaPorIdAdmin = (reserva_id, callback) => {
    ejecutarConsulta(
        `SELECT r.reserva_id, r.usuario_id, r.tipo_producto, r.producto_id,
                r.fecha_inicio, r.fecha_fin, r.estado, r.total, r.moneda
         FROM RESERVA r
         WHERE r.reserva_id = ?;`,
        [reserva_id],
        callback
    );
};

const listarDetallesReserva = (reserva_id, callback) => {
    ejecutarConsulta(
        `SELECT detalle_id, tipo_item, item_id, cantidad, precio_unitario,
                cantidad * precio_unitario AS subtotal, datos_viaje
         FROM DETALLE_RESERVA
         WHERE reserva_id = ?;`,
        [reserva_id],
        callback
    );
};

const listarPagosReserva = (reserva_id, callback) => {
    ejecutarConsulta(
        `SELECT pg.pago_id, pg.referencia_externa, pg.importe, pg.estado,
                pg.pagado_en, pr.nombre AS pasarela, pr.canal
         FROM PAGO pg
         JOIN PROVEEDOR_RESERVA pr ON pr.proveedor_reserva_id = pg.proveedor_reserva_id
         WHERE pg.reserva_id = ?;`,
        [reserva_id],
        callback
    );
};

const cancelarReserva = (reserva_id, usuario_id, callback) => {
    ejecutarConsulta(
        `UPDATE RESERVA SET estado = 'cancelada'
         WHERE reserva_id = ? AND usuario_id = ?
           AND estado IN ('pendiente', 'confirmada');`,
        [reserva_id, usuario_id],
        callback
    );
};

const iniciarPago = (reserva_id, proveedor_reserva_id, referencia_externa, callback) => {
    ejecutarConsulta(
        `INSERT INTO PAGO (reserva_id, proveedor_reserva_id, referencia_externa, importe)
         SELECT r.reserva_id, ?, ?, r.total
         FROM RESERVA r
         WHERE r.reserva_id = ? AND r.estado = 'pendiente';`,
        [proveedor_reserva_id, referencia_externa, reserva_id],
        callback
    );
};

const confirmarPago = (referencia_externa, reserva_id, callback) => {
    ejecutarTransaccion(
        [
            {
                sql: `UPDATE PAGO SET estado = 'pagado', pagado_en = NOW()
                      WHERE referencia_externa = ? AND estado = 'pendiente';`,
                parametros: [referencia_externa]
            },
            {
                sql: `UPDATE RESERVA SET estado = 'confirmada'
                      WHERE reserva_id = ? AND estado = 'pendiente';`,
                parametros: [reserva_id]
            }
        ],
        callback
    );
};

const registrarPagoFallido = (referencia_externa, callback) => {
    ejecutarConsulta(
        `UPDATE PAGO SET estado = 'fallido'
         WHERE referencia_externa = ? AND estado = 'pendiente';`,
        [referencia_externa],
        callback
    );
};

export {
    crearReserva,
    anadirDetalleReserva,
    recalcularTotalReserva,
    listarReservasUsuario,
    obtenerReservaPorId,
    obtenerReservaPorIdAdmin,
    listarDetallesReserva,
    listarPagosReserva,
    cancelarReserva,
    iniciarPago,
    confirmarPago,
    registrarPagoFallido
};
