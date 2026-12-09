import { ejecutarConsulta } from '../comun/consulta.js';

const listarContenidosPublicados = (callback) => {
    ejecutarConsulta(
        `SELECT contenido_id, tipo, titulo, cuerpo, publicado_en
         FROM CONTENIDO
         WHERE estado = 'publicado'
         ORDER BY publicado_en DESC;`,
        callback
    );
};

const listarContenidosAdmin = (callback) => {
    ejecutarConsulta(
        `SELECT c.contenido_id, c.tipo, c.titulo, c.estado, c.publicado_en,
                u.nombre AS autor
         FROM CONTENIDO c
         JOIN ADMINISTRADOR a ON a.administrador_id = c.administrador_id
         JOIN USUARIO u ON u.usuario_id = a.usuario_id
         ORDER BY c.contenido_id DESC;`,
        callback
    );
};

const crearContenido = (administrador_id, tipo, titulo, cuerpo, callback) => {
    ejecutarConsulta(
        `INSERT INTO CONTENIDO (administrador_id, tipo, titulo, cuerpo)
         VALUES (?, ?, ?, ?);`,
        [administrador_id, tipo, titulo, cuerpo],
        callback
    );
};

const modificarContenido = (contenido_id, tipo, titulo, cuerpo, callback) => {
    ejecutarConsulta(
        `UPDATE CONTENIDO
         SET tipo = ?, titulo = ?, cuerpo = ?
         WHERE contenido_id = ?;`,
        [tipo, titulo, cuerpo, contenido_id],
        callback
    );
};

const publicarContenido = (contenido_id, callback) => {
    ejecutarConsulta(
        `UPDATE CONTENIDO
         SET estado = 'publicado', publicado_en = NOW()
         WHERE contenido_id = ?;`,
        [contenido_id],
        callback
    );
};

const despublicarContenido = (contenido_id, callback) => {
    ejecutarConsulta(
        `UPDATE CONTENIDO
         SET estado = 'borrador', publicado_en = NULL
         WHERE contenido_id = ?;`,
        [contenido_id],
        callback
    );
};

const eliminarContenido = (contenido_id, callback) => {
    ejecutarConsulta(
        'DELETE FROM CONTENIDO WHERE contenido_id = ?;',
        [contenido_id],
        callback
    );
};

export {
    listarContenidosPublicados,
    listarContenidosAdmin,
    crearContenido,
    modificarContenido,
    publicarContenido,
    despublicarContenido,
    eliminarContenido
};
