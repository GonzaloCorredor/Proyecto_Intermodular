import {
    crearContenido,
    despublicarContenido,
    eliminarContenido,
    listarContenidosAdmin,
    listarContenidosPublicados,
    modificarContenido,
    publicarContenido
} from '../../consultas/administracion/index.js';
import { HttpError, consultar, responder } from '../comun/http.js';
import { cuerpo, entero, texto } from '../comun/validacion.js';

const idContenido = (req) => entero(req.params.id, 'id');

const publicados = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarContenidosPublicados));
    } catch (error) {
        next(error);
    }
};

const listarAdmin = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarContenidosAdmin));
    } catch (error) {
        next(error);
    }
};

const crear = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            crearContenido,
            entero(datos.administrador_id, 'administrador_id'),
            texto(datos.tipo, 'tipo', { max: 30 }).toLowerCase(),
            texto(datos.titulo, 'titulo', { max: 180 }),
            texto(datos.cuerpo, 'cuerpo', { max: 65535 })
        );

        return responder(res, { contenido_id: resultado.insertId }, 201);
    } catch (error) {
        next(error);
    }
};

const modificar = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            modificarContenido,
            idContenido(req),
            texto(datos.tipo, 'tipo', { max: 30 }).toLowerCase(),
            texto(datos.titulo, 'titulo', { max: 180 }),
            texto(datos.cuerpo, 'cuerpo', { max: 65535 })
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const publicar = async (req, res, next) => {
    try {
        const resultado = await consultar(publicarContenido, idContenido(req));
        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const despublicar = async (req, res, next) => {
    try {
        const resultado = await consultar(despublicarContenido, idContenido(req));
        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const eliminar = async (req, res, next) => {
    try {
        const resultado = await consultar(eliminarContenido, idContenido(req));

        if (resultado.affectedRows === 0) {
            throw new HttpError(404, 'Contenido no encontrado.');
        }

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

export { publicados, listarAdmin, crear, modificar, publicar, despublicar, eliminar };
