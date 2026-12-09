import { ejecutarConsulta, ejecutarTransaccion } from '../comun/consulta.js';

const listarDatosAutoguardados = (usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT dato_id, tipo_dato, valor_cifrado, creado_en
         FROM DATOS_AUTOGUARDADOS
         WHERE usuario_id = ? AND consentido = TRUE;`,
        [usuario_id],
        callback
    );
};

const guardarDatoAutoguardado = (usuario_id, tipo_dato, valor_cifrado, callback) => {
    ejecutarConsulta(
        `INSERT INTO DATOS_AUTOGUARDADOS (usuario_id, tipo_dato, valor_cifrado, consentido)
         SELECT p.usuario_id, ?, ?, TRUE
         FROM PREFERENCIAS_USUARIO p
         WHERE p.usuario_id = ? AND p.consentimiento_autoguardado = TRUE;`,
        [tipo_dato, valor_cifrado, usuario_id],
        callback
    );
};

const editarDatoAutoguardado = (dato_id, usuario_id, valor_cifrado, callback) => {
    ejecutarConsulta(
        `UPDATE DATOS_AUTOGUARDADOS SET valor_cifrado = ?
         WHERE dato_id = ? AND usuario_id = ?;`,
        [valor_cifrado, dato_id, usuario_id],
        callback
    );
};

const borrarDatoAutoguardado = (dato_id, usuario_id, callback) => {
    ejecutarConsulta(
        'DELETE FROM DATOS_AUTOGUARDADOS WHERE dato_id = ? AND usuario_id = ?;',
        [dato_id, usuario_id],
        callback
    );
};

const desactivarAutoguardado = (usuario_id, callback) => {
    ejecutarTransaccion(
        [
            {
                sql: `UPDATE PREFERENCIAS_USUARIO
                      SET consentimiento_autoguardado = FALSE
                      WHERE usuario_id = ?;`,
                parametros: [usuario_id]
            },
            {
                sql: 'DELETE FROM DATOS_AUTOGUARDADOS WHERE usuario_id = ?;',
                parametros: [usuario_id]
            }
        ],
        callback
    );
};

const listarAcompanantes = (usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT acompanante_id, nombre, apellido, documento_ref, fecha_nacimiento
         FROM ACOMPANANTE_HABITUAL
         WHERE usuario_id = ?
         ORDER BY nombre;`,
        [usuario_id],
        callback
    );
};

const anadirAcompanante = (
    usuario_id,
    nombre,
    apellido,
    documento_ref,
    fecha_nacimiento,
    callback
) => {
    ejecutarConsulta(
        `INSERT INTO ACOMPANANTE_HABITUAL
            (usuario_id, nombre, apellido, documento_ref, fecha_nacimiento)
         VALUES (?, ?, ?, ?, ?);`,
        [usuario_id, nombre, apellido, documento_ref, fecha_nacimiento],
        callback
    );
};

const modificarAcompanante = (
    acompanante_id,
    usuario_id,
    nombre,
    apellido,
    documento_ref,
    fecha_nacimiento,
    callback
) => {
    ejecutarConsulta(
        `UPDATE ACOMPANANTE_HABITUAL
         SET nombre = ?, apellido = ?, documento_ref = ?, fecha_nacimiento = ?
         WHERE acompanante_id = ? AND usuario_id = ?;`,
        [
            nombre,
            apellido,
            documento_ref,
            fecha_nacimiento,
            acompanante_id,
            usuario_id
        ],
        callback
    );
};

const eliminarAcompanante = (acompanante_id, usuario_id, callback) => {
    ejecutarConsulta(
        'DELETE FROM ACOMPANANTE_HABITUAL WHERE acompanante_id = ? AND usuario_id = ?;',
        [acompanante_id, usuario_id],
        callback
    );
};

export {
    listarDatosAutoguardados,
    guardarDatoAutoguardado,
    editarDatoAutoguardado,
    borrarDatoAutoguardado,
    desactivarAutoguardado,
    listarAcompanantes,
    anadirAcompanante,
    modificarAcompanante,
    eliminarAcompanante
};
