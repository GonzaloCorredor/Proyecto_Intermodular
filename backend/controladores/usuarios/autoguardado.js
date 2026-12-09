import {
    anadirAcompanante,
    borrarDatoAutoguardado,
    desactivarAutoguardado,
    editarDatoAutoguardado,
    eliminarAcompanante,
    guardarDatoAutoguardado,
    listarAcompanantes,
    listarDatosAutoguardados,
    modificarAcompanante
} from '../../consultas/usuarios/index.js';
import { consultar, responder } from '../comun/http.js';
import { cuerpo, entero, fecha, texto } from '../comun/validacion.js';

const idUsuario = (req) => entero(req.params.id, 'id');
const idDato = (req) => entero(req.params.datoId, 'datoId');
const idAcompanante = (req) => entero(req.params.acompananteId, 'acompananteId');

const listarDatos = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarDatosAutoguardados, idUsuario(req)));
    } catch (error) {
        next(error);
    }
};

const crearDato = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            guardarDatoAutoguardado,
            idUsuario(req),
            texto(datos.tipo_dato, 'tipo_dato', { max: 30 }),
            texto(datos.valor_cifrado, 'valor_cifrado', { max: 65535 })
        );

        return responder(
            res,
            {
                dato_id: resultado.insertId,
                guardado: resultado.affectedRows > 0
            },
            201
        );
    } catch (error) {
        next(error);
    }
};

const editarDato = async (req, res, next) => {
    try {
        const resultado = await consultar(
            editarDatoAutoguardado,
            idDato(req),
            idUsuario(req),
            texto(cuerpo(req).valor_cifrado, 'valor_cifrado', { max: 65535 })
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const borrarDato = async (req, res, next) => {
    try {
        const resultado = await consultar(borrarDatoAutoguardado, idDato(req), idUsuario(req));
        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const desactivar = async (req, res, next) => {
    try {
        await consultar(desactivarAutoguardado, idUsuario(req));
        return responder(res, { ok: true });
    } catch (error) {
        next(error);
    }
};

const listarAcompanantesUsuario = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarAcompanantes, idUsuario(req)));
    } catch (error) {
        next(error);
    }
};

const crearAcompanante = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            anadirAcompanante,
            idUsuario(req),
            texto(datos.nombre, 'nombre', { max: 100 }),
            texto(datos.apellido, 'apellido', { max: 100 }),
            texto(datos.documento_ref, 'documento_ref', { obligatorio: false, max: 255 }),
            fecha(datos.fecha_nacimiento, 'fecha_nacimiento', { obligatorio: false })
        );

        return responder(res, { acompanante_id: resultado.insertId }, 201);
    } catch (error) {
        next(error);
    }
};

const editarAcompanante = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            modificarAcompanante,
            idAcompanante(req),
            idUsuario(req),
            texto(datos.nombre, 'nombre', { max: 100 }),
            texto(datos.apellido, 'apellido', { max: 100 }),
            texto(datos.documento_ref, 'documento_ref', { obligatorio: false, max: 255 }),
            fecha(datos.fecha_nacimiento, 'fecha_nacimiento', { obligatorio: false })
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const borrarAcompanante = async (req, res, next) => {
    try {
        const resultado = await consultar(
            eliminarAcompanante,
            idAcompanante(req),
            idUsuario(req)
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

export {
    listarDatos,
    crearDato,
    editarDato,
    borrarDato,
    desactivar,
    listarAcompanantesUsuario,
    crearAcompanante,
    editarAcompanante,
    borrarAcompanante
};
