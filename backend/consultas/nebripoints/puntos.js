import { ejecutarConsulta, ejecutarTransaccion } from '../comun/consulta.js';

const obtenerSaldo = (usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT cuenta_puntos_id, saldo, actualizado_en
         FROM CUENTA_PUNTOS
         WHERE usuario_id = ?;`,
        [usuario_id],
        callback
    );
};

const listarMovimientos = (usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT m.movimiento_id, m.tipo, m.puntos, m.referencia_movimiento,
                m.creado_en, m.caduca_en, m.reserva_id, rp.nombre AS regla
         FROM MOVIMIENTO_PUNTOS m
         JOIN CUENTA_PUNTOS cp ON cp.cuenta_puntos_id = m.cuenta_puntos_id
         LEFT JOIN REGLA_PUNTOS rp ON rp.regla_id = m.regla_id
         WHERE cp.usuario_id = ?
         ORDER BY m.creado_en DESC, m.movimiento_id DESC;`,
        [usuario_id],
        callback
    );
};

const calcularPuntosCompra = (total, usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT FLOOR(? * rp.factor) AS puntos_a_ganar,
                (SELECT cp.saldo FROM CUENTA_PUNTOS cp
                 WHERE cp.usuario_id = ?) AS puntos_aplicables
         FROM REGLA_PUNTOS rp
         WHERE rp.evento = 'compra' AND rp.vigente = TRUE
         ORDER BY rp.factor DESC
         LIMIT 1;`,
        [total, usuario_id],
        callback
    );
};

const asignarPuntosReserva = (reserva_id, callback) => {
    ejecutarConsulta(
        `INSERT INTO MOVIMIENTO_PUNTOS
            (cuenta_puntos_id, regla_id, reserva_id, tipo, puntos,
             referencia_movimiento, caduca_en)
         SELECT cp.cuenta_puntos_id, rp.regla_id, r.reserva_id, 'ganado',
                FLOOR(r.total * rp.factor),
                CONCAT('RESERVA-', r.reserva_id, '-GANADO'),
                DATE_ADD(CURDATE(), INTERVAL 12 MONTH)
         FROM RESERVA r
         JOIN CUENTA_PUNTOS cp ON cp.usuario_id = r.usuario_id
         JOIN REGLA_PUNTOS rp ON rp.evento = 'compra' AND rp.vigente = TRUE
         WHERE r.reserva_id = ? AND r.estado = 'confirmada'
           AND NOT EXISTS (SELECT 1 FROM MOVIMIENTO_PUNTOS m
                           WHERE m.reserva_id = r.reserva_id AND m.tipo = 'ganado')
         ORDER BY rp.factor DESC
         LIMIT 1;`,
        [reserva_id],
        callback
    );
};

const actualizarSaldo = (cuenta_puntos_id, puntos, callback) => {
    ejecutarConsulta(
        'UPDATE CUENTA_PUNTOS SET saldo = saldo + ? WHERE cuenta_puntos_id = ?;',
        [puntos, cuenta_puntos_id],
        callback
    );
};

const canjearPuntos = (
    cuenta_puntos_id,
    reserva_id,
    puntos,
    referencia_movimiento,
    descripcion,
    valor,
    callback
) => {
    ejecutarTransaccion(
        [
            {
                sql: `INSERT INTO MOVIMIENTO_PUNTOS
                        (cuenta_puntos_id, reserva_id, tipo, puntos, referencia_movimiento)
                      VALUES (?, ?, 'canjeado', ?, ?);`,
                parametros: [
                    cuenta_puntos_id,
                    reserva_id,
                    puntos,
                    referencia_movimiento
                ]
            },
            {
                sql: `INSERT INTO CANJE_PUNTOS
                        (cuenta_puntos_id, movimiento_id, descripcion, valor)
                      VALUES (?, LAST_INSERT_ID(), ?, ?);`,
                parametros: [cuenta_puntos_id, descripcion, valor]
            },
            {
                sql: `UPDATE CUENTA_PUNTOS SET saldo = saldo - ?
                      WHERE cuenta_puntos_id = ?;`,
                parametros: [puntos, cuenta_puntos_id]
            }
        ],
        callback
    );
};

const revertirPuntosReserva = (reserva_id, callback) => {
    ejecutarConsulta(
        `INSERT INTO MOVIMIENTO_PUNTOS
            (cuenta_puntos_id, reserva_id, tipo, puntos,
             referencia_movimiento, reversa_de_id)
         SELECT m.cuenta_puntos_id, m.reserva_id, 'reversa', -m.puntos,
                CONCAT('REVERSA-', m.movimiento_id), m.movimiento_id
         FROM MOVIMIENTO_PUNTOS m
         WHERE m.reserva_id = ? AND m.tipo = 'ganado'
           AND NOT EXISTS (SELECT 1 FROM MOVIMIENTO_PUNTOS x
                           WHERE x.reversa_de_id = m.movimiento_id
                             AND x.tipo = 'reversa');`,
        [reserva_id],
        callback
    );
};

const listarPuntosPorCaducar = (callback) => {
    ejecutarConsulta(
        `SELECT m.movimiento_id, m.cuenta_puntos_id, m.puntos
         FROM MOVIMIENTO_PUNTOS m
         WHERE m.tipo = 'ganado' AND m.caduca_en < CURDATE()
           AND NOT EXISTS (SELECT 1 FROM MOVIMIENTO_PUNTOS x
                           WHERE x.reversa_de_id = m.movimiento_id);`,
        callback
    );
};

const registrarCaducidadPuntos = (callback) => {
    ejecutarConsulta(
        `INSERT INTO MOVIMIENTO_PUNTOS
            (cuenta_puntos_id, tipo, puntos, referencia_movimiento, reversa_de_id)
         SELECT m.cuenta_puntos_id, 'caducado', -m.puntos,
                CONCAT('CADUCIDAD-', m.movimiento_id), m.movimiento_id
         FROM MOVIMIENTO_PUNTOS m
         WHERE m.tipo = 'ganado' AND m.caduca_en < CURDATE()
           AND NOT EXISTS (SELECT 1 FROM MOVIMIENTO_PUNTOS x
                           WHERE x.reversa_de_id = m.movimiento_id);`,
        callback
    );
};

const listarReglasPuntos = (callback) => {
    ejecutarConsulta(
        `SELECT regla_id, nombre, evento, factor, vigente
         FROM REGLA_PUNTOS
         ORDER BY vigente DESC, nombre;`,
        callback
    );
};

const crearReglaPuntos = (nombre, evento, factor, callback) => {
    ejecutarConsulta(
        'INSERT INTO REGLA_PUNTOS (nombre, evento, factor) VALUES (?, ?, ?);',
        [nombre, evento, factor],
        callback
    );
};

const modificarReglaPuntos = (
    regla_id,
    nombre,
    evento,
    factor,
    vigente,
    callback
) => {
    ejecutarConsulta(
        `UPDATE REGLA_PUNTOS
         SET nombre = ?, evento = ?, factor = ?, vigente = ?
         WHERE regla_id = ?;`,
        [nombre, evento, factor, vigente, regla_id],
        callback
    );
};

const listarMovimientosAdmin = (callback) => {
    ejecutarConsulta(
        `SELECT m.movimiento_id, u.email, m.tipo, m.puntos,
                m.referencia_movimiento, m.creado_en
         FROM MOVIMIENTO_PUNTOS m
         JOIN CUENTA_PUNTOS cp ON cp.cuenta_puntos_id = m.cuenta_puntos_id
         JOIN USUARIO u ON u.usuario_id = cp.usuario_id
         ORDER BY m.creado_en DESC
         LIMIT 100;`,
        callback
    );
};

const auditarSaldos = (callback) => {
    ejecutarConsulta(
        `SELECT cp.cuenta_puntos_id, cp.usuario_id, cp.saldo,
                COALESCE(SUM(m.puntos), 0) AS suma_movimientos
         FROM CUENTA_PUNTOS cp
         LEFT JOIN MOVIMIENTO_PUNTOS m ON m.cuenta_puntos_id = cp.cuenta_puntos_id
         GROUP BY cp.cuenta_puntos_id, cp.usuario_id, cp.saldo
         HAVING cp.saldo <> COALESCE(SUM(m.puntos), 0);`,
        callback
    );
};

export {
    obtenerSaldo,
    listarMovimientos,
    calcularPuntosCompra,
    asignarPuntosReserva,
    actualizarSaldo,
    canjearPuntos,
    revertirPuntosReserva,
    listarPuntosPorCaducar,
    registrarCaducidadPuntos,
    listarReglasPuntos,
    crearReglaPuntos,
    modificarReglaPuntos,
    listarMovimientosAdmin,
    auditarSaldos
};
