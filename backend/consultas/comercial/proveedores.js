import { ejecutarConsulta } from '../comun/consulta.js';

const obtenerProveedorPorId = (proveedor_id, callback) => {
    ejecutarConsulta(
        `SELECT proveedor_id, nombre, tipo, api_ref, activo
         FROM PROVEEDOR
         WHERE proveedor_id = ?;`,
        [proveedor_id],
        callback
    );
};

const crearProveedor = (nombre, tipo, api_ref, callback) => {
    ejecutarConsulta(
        'INSERT INTO PROVEEDOR (nombre, tipo, api_ref) VALUES (?, ?, ?);',
        [nombre, tipo, api_ref],
        callback
    );
};

const modificarProveedor = (proveedor_id, nombre, tipo, api_ref, callback) => {
    ejecutarConsulta(
        `UPDATE PROVEEDOR
         SET nombre = ?, tipo = ?, api_ref = ?
         WHERE proveedor_id = ?;`,
        [nombre, tipo, api_ref, proveedor_id],
        callback
    );
};

const desactivarProveedor = (proveedor_id, callback) => {
    ejecutarConsulta(
        'UPDATE PROVEEDOR SET activo = FALSE WHERE proveedor_id = ?;',
        [proveedor_id],
        callback
    );
};

const listarCanalesProveedor = (proveedor_id, callback) => {
    ejecutarConsulta(
        `SELECT proveedor_reserva_id, nombre, canal
         FROM PROVEEDOR_RESERVA
         WHERE proveedor_id = ?;`,
        [proveedor_id],
        callback
    );
};

const listarProveedores = (callback) => {
    ejecutarConsulta(
        `SELECT proveedor_id, nombre, tipo, api_ref, activo
         FROM PROVEEDOR
         ORDER BY nombre;`,
        callback
    );
};

export {
    listarProveedores,
    obtenerProveedorPorId,
    crearProveedor,
    modificarProveedor,
    desactivarProveedor,
    listarCanalesProveedor
};
