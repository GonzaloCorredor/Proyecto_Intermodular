import {
    crearIncidencia,
    gestionarIncidencia,
    listarIncidenciasPendientes,
    listarIncidenciasUsuario,
    obtenerIncidenciaPorId
} from '../../consultas/administracion/index.js';
import { HttpError, consultar, responder } from '../comun/http.js';
import { cuerpo, entero, enteroOpcional, texto } from '../comun/validacion.js';

const idIncidencia = (req) => entero(req.params.id, 'id');

const listarUsuario = async (req, res, next) => {
    try {
        return responder(
            res,
            await consultar(listarIncidenciasUsuario, entero(req.params.id, 'id'))
        );
    } catch (error) {
        next(error);
    }
};

const crear = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            crearIncidencia,
            entero(datos.usuario_id ?? datos.usuarioId, 'usuario_id'),
            enteroOpcional(datos.reserva_id, 'reserva_id'),
            texto(datos.asunto, 'asunto', { max: 180 }),
            texto(datos.descripcion, 'descripcion', { max: 65535 })
        );

        return responder(res, { incidencia_id: resultado.insertId }, 201);
    } catch (error) {
        next(error);
    }
};

const pendientes = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarIncidenciasPendientes));
    } catch (error) {
        next(error);
    }
};

const obtener = async (req, res, next) => {
    try {
        const filas = await consultar(obtenerIncidenciaPorId, idIncidencia(req));

        if (filas.length === 0) {
            throw new HttpError(404, 'Incidencia no encontrada.');
        }

        return responder(res, filas[0]);
    } catch (error) {
        next(error);
    }
};

const gestionar = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            gestionarIncidencia,
            idIncidencia(req),
            entero(datos.administrador_id, 'administrador_id'),
            texto(datos.estado ?? 'en_proceso', 'estado', { max: 20 }).toLowerCase()
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

export { listarUsuario, crear, pendientes, obtener, gestionar };
