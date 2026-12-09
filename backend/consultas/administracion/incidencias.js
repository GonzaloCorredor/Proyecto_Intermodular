import { ejecutarConsulta } from '../comun/consulta.js';

const crearIncidencia = (usuario_id, reserva_id, asunto, descripcion, callback) => {
    ejecutarConsulta(
        `INSERT INTO INCIDENCIA (usuario_id, reserva_id, asunto, descripcion)
         VALUES (?, ?, ?, ?);`,
        [usuario_id, reserva_id, asunto, descripcion],
        callback
    );
};

const listarIncidenciasUsuario = (usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT incidencia_id, asunto, descripcion, estado, creada_en, reserva_id
         FROM INCIDENCIA
         WHERE usuario_id = ?
         ORDER BY creada_en DESC;`,
        [usuario_id],
        callback
    );
};

const listarIncidenciasPendientes = (callback) => {
    ejecutarConsulta(
        `SELECT i.incidencia_id, u.nombre, u.email, i.asunto, i.descripcion,
                i.creada_en, i.estado, i.reserva_id
         FROM INCIDENCIA i
         LEFT JOIN USUARIO u ON u.usuario_id = i.usuario_id
         WHERE i.estado = 'pendiente'
         ORDER BY i.creada_en ASC;`,
        callback
    );
};

const obtenerIncidenciaPorId = (incidencia_id, callback) => {
    ejecutarConsulta(
        `SELECT i.incidencia_id, i.asunto, i.descripcion, i.estado, i.creada_en,
                i.reserva_id, u.usuario_id, u.nombre, u.email,
                i.administrador_id, a.rol AS rol_administrador
         FROM INCIDENCIA i
         LEFT JOIN USUARIO u ON u.usuario_id = i.usuario_id
         LEFT JOIN ADMINISTRADOR a ON a.administrador_id = i.administrador_id
         WHERE i.incidencia_id = ?;`,
        [incidencia_id],
        callback
    );
};

const gestionarIncidencia = (incidencia_id, administrador_id, estado, callback) => {
    ejecutarConsulta(
        `UPDATE INCIDENCIA
         SET administrador_id = ?, estado = ?
         WHERE incidencia_id = ?;`,
        [administrador_id, estado, incidencia_id],
        callback
    );
};

export {
    crearIncidencia,
    listarIncidenciasUsuario,
    listarIncidenciasPendientes,
    obtenerIncidenciaPorId,
    gestionarIncidencia
};
