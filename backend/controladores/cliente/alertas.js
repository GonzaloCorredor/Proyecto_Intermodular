import {
    crearAlerta,
    desactivarAlerta,
    eliminarAlerta,
    listarAlertasDisparadas,
    listarAlertasUsuario,
    marcarAlertaNotificada
} from '../../consultas/cliente/index.js';
import { consultar, responder } from '../comun/http.js';
import { cuerpo, entero, numero, parametros, texto } from '../comun/validacion.js';

const idAlerta = (req) => entero(req.params.id, 'id');

const disparadas = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarAlertasDisparadas));
    } catch (error) {
        next(error);
    }
};

const listarUsuario = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarAlertasUsuario, entero(req.params.id, 'id')));
    } catch (error) {
        next(error);
    }
};

const guardarAlerta = async (req, tipo, campoProducto) => {
    const datos = cuerpo(req);
    const usuario_id = entero(datos.usuario_id ?? datos.usuarioId, 'usuario_id');
    const producto_id = entero(
        datos[campoProducto] ?? datos.producto_id ?? datos.id,
        'producto_id'
    );

    const resultado = await consultar(
        crearAlerta,
        usuario_id,
        tipo,
        producto_id,
        numero(datos.precio_objetivo ?? datos.precio, 'precio_objetivo', { min: 0 }),
        texto(datos.moneda ?? 'EUR', 'moneda', { max: 3 }).toUpperCase()
    );

    return { alerta_id: resultado.insertId };
};

const crearHotel = async (req, res, next) => {
    try {
        return responder(res, await guardarAlerta(req, 'hotel', 'hotel_id'), 201);
    } catch (error) {
        next(error);
    }
};

const crearVuelo = async (req, res, next) => {
    try {
        return responder(res, await guardarAlerta(req, 'vuelo', 'vuelo_id'), 201);
    } catch (error) {
        next(error);
    }
};

const crearPaquete = async (req, res, next) => {
    try {
        return responder(res, await guardarAlerta(req, 'paquete', 'paquete_id'), 201);
    } catch (error) {
        next(error);
    }
};

const desactivar = async (req, res, next) => {
    try {
        const usuario_id = entero(
            parametros(req).usuario_id ?? cuerpo(req).usuario_id,
            'usuario_id'
        );

        const resultado = await consultar(desactivarAlerta, idAlerta(req), usuario_id);
        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const eliminar = async (req, res, next) => {
    try {
        const usuario_id = entero(
            parametros(req).usuario_id ?? cuerpo(req).usuario_id,
            'usuario_id'
        );

        const resultado = await consultar(eliminarAlerta, idAlerta(req), usuario_id);
        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const notificada = async (req, res, next) => {
    try {
        const resultado = await consultar(marcarAlertaNotificada, idAlerta(req));
        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

export {
    disparadas,
    listarUsuario,
    crearHotel,
    crearVuelo,
    crearPaquete,
    desactivar,
    eliminar,
    notificada
};
