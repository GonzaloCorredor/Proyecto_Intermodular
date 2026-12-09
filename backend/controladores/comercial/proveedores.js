import {
    crearProveedor,
    desactivarProveedor,
    listarCanalesProveedor,
    listarProveedores,
    modificarProveedor,
    obtenerProveedorPorId
} from '../../consultas/comercial/index.js';
import { HttpError, consultar, responder } from '../comun/http.js';
import { cuerpo, entero, texto } from '../comun/validacion.js';

const idProveedor = (req) => entero(req.params.id, 'id');

const listar = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarProveedores));
    } catch (error) {
        next(error);
    }
};

const obtenerPorId = async (req, res, next) => {
    try {
        const filas = await consultar(obtenerProveedorPorId, idProveedor(req));

        if (filas.length === 0) {
            throw new HttpError(404, 'Proveedor no encontrado.');
        }

        return responder(res, filas[0]);
    } catch (error) {
        next(error);
    }
};

const crear = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            crearProveedor,
            texto(datos.nombre, 'nombre', { max: 150 }),
            texto(datos.tipo, 'tipo', { max: 30 }),
            texto(datos.api_ref, 'api_ref', { obligatorio: false, max: 255 })
        );

        return responder(res, { proveedor_id: resultado.insertId }, 201);
    } catch (error) {
        next(error);
    }
};

const modificar = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            modificarProveedor,
            idProveedor(req),
            texto(datos.nombre, 'nombre', { max: 150 }),
            texto(datos.tipo, 'tipo', { max: 30 }),
            texto(datos.api_ref, 'api_ref', { obligatorio: false, max: 255 })
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const eliminar = async (req, res, next) => {
    try {
        const resultado = await consultar(desactivarProveedor, idProveedor(req));

        return responder(res, {
            ok: true,
            afectados: resultado.affectedRows,
            nota: 'El proveedor se desactiva (borrado lógico).'
        });
    } catch (error) {
        next(error);
    }
};

const canales = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarCanalesProveedor, idProveedor(req)));
    } catch (error) {
        next(error);
    }
};

export { listar, obtenerPorId, crear, modificar, eliminar, canales };
