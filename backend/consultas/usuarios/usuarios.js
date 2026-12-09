import { aJSON, ejecutarConsulta, ejecutarTransaccion } from '../comun/consulta.js';

const registrarUsuario = (email, password_hash, nombre, apellido, callback) => {
    ejecutarConsulta(
        'INSERT INTO USUARIO (email, password_hash, nombre, apellido) VALUES (?, ?, ?, ?);',
        [email, password_hash, nombre, apellido],
        callback
    );
};

const registrarUsuarioCompleto = (email, password_hash, nombre, apellido, callback) => {
    ejecutarTransaccion(
        [
            {
                sql: 'INSERT INTO USUARIO (email, password_hash, nombre, apellido) VALUES (?, ?, ?, ?);',
                parametros: [email, password_hash, nombre, apellido]
            },
            {
                sql: 'INSERT INTO PREFERENCIAS_USUARIO (usuario_id) VALUES (LAST_INSERT_ID());',
                parametros: []
            },
            {
                sql: 'INSERT INTO CUENTA_PUNTOS (usuario_id) VALUES (LAST_INSERT_ID());',
                parametros: []
            }
        ],
        callback
    );
};

const crearPreferenciasPorDefecto = (usuario_id, callback) => {
    ejecutarConsulta(
        'INSERT INTO PREFERENCIAS_USUARIO (usuario_id) VALUES (?);',
        [usuario_id],
        callback
    );
};

const crearCuentaPuntos = (usuario_id, callback) => {
    ejecutarConsulta(
        'INSERT INTO CUENTA_PUNTOS (usuario_id) VALUES (?);',
        [usuario_id],
        callback
    );
};

const existeEmail = (email, callback) => {
    ejecutarConsulta(
        'SELECT usuario_id FROM USUARIO WHERE email = ?;',
        [email],
        callback
    );
};

const buscarUsuarioPorEmail = (email, callback) => {
    ejecutarConsulta(
        `SELECT u.usuario_id, u.nombre, u.apellido, u.email, u.password_hash,
                a.administrador_id, a.rol
         FROM USUARIO u
         LEFT JOIN ADMINISTRADOR a ON a.usuario_id = u.usuario_id AND a.activo = TRUE
         WHERE u.email = ? AND u.estado = 'activo';`,
        [email],
        callback
    );
};

const crearSesion = (usuario_id, token_hash, expira_en, ip_hash, callback) => {
    ejecutarConsulta(
        'INSERT INTO SESION (usuario_id, token_hash, expira_en, ip_hash) VALUES (?, ?, ?, ?);',
        [usuario_id, token_hash, expira_en, ip_hash],
        callback
    );
};

const validarSesion = (token_hash, callback) => {
    ejecutarConsulta(
        `SELECT s.sesion_id, s.usuario_id
         FROM SESION s
         JOIN USUARIO u ON u.usuario_id = s.usuario_id
         WHERE s.token_hash = ?
           AND s.cerrada_en IS NULL
           AND s.expira_en > NOW()
           AND u.estado = 'activo';`,
        [token_hash],
        callback
    );
};

const cerrarSesion = (token_hash, callback) => {
    ejecutarConsulta(
        `UPDATE SESION SET cerrada_en = NOW()
         WHERE token_hash = ? AND cerrada_en IS NULL;`,
        [token_hash],
        callback
    );
};

const buscarDatosPerfil = (usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT u.usuario_id, u.nombre, u.apellido, u.email, u.fecha_registro,
                p.idioma, p.moneda, p.accesibilidad, p.consentimiento_autoguardado
         FROM USUARIO u
         LEFT JOIN PREFERENCIAS_USUARIO p ON p.usuario_id = u.usuario_id
         WHERE u.usuario_id = ?;`,
        [usuario_id],
        callback
    );
};

const modificarUsuario = (usuario_id, nombre, apellido, callback) => {
    ejecutarConsulta(
        'UPDATE USUARIO SET nombre = ?, apellido = ? WHERE usuario_id = ?;',
        [nombre, apellido, usuario_id],
        callback
    );
};

const guardarPreferencias = (
    usuario_id,
    idioma,
    moneda,
    accesibilidad,
    consentimiento_autoguardado,
    callback
) => {
    ejecutarConsulta(
        `INSERT INTO PREFERENCIAS_USUARIO
            (usuario_id, idioma, moneda, accesibilidad, consentimiento_autoguardado)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            idioma = VALUES(idioma),
            moneda = VALUES(moneda),
            accesibilidad = VALUES(accesibilidad),
            consentimiento_autoguardado = VALUES(consentimiento_autoguardado);`,
        [
            usuario_id,
            idioma,
            moneda,
            aJSON(accesibilidad),
            consentimiento_autoguardado
        ],
        callback
    );
};

const darDeBajaUsuario = (usuario_id, callback) => {
    ejecutarTransaccion(
        [
            {
                sql: "UPDATE USUARIO SET estado = 'baja' WHERE usuario_id = ?;",
                parametros: [usuario_id]
            },
            {
                sql: `UPDATE SESION SET cerrada_en = NOW()
                      WHERE usuario_id = ? AND cerrada_en IS NULL;`,
                parametros: [usuario_id]
            }
        ],
        callback
    );
};

export {
    registrarUsuario,
    registrarUsuarioCompleto,
    crearPreferenciasPorDefecto,
    crearCuentaPuntos,
    existeEmail,
    buscarUsuarioPorEmail,
    crearSesion,
    validarSesion,
    cerrarSesion,
    buscarDatosPerfil,
    modificarUsuario,
    guardarPreferencias,
    darDeBajaUsuario
};
