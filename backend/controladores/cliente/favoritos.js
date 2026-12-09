import {
    anadirFavorito,
    eliminarFavorito,
    listarHotelesFavoritos,
    listarPaquetesFavoritos,
    listarVuelosFavoritos
} from '../../consultas/cliente/index.js';
import { consultar, responder } from '../comun/http.js';
import { cuerpo, entero, parametros } from '../comun/validacion.js';

const idUsuario = (req) => entero(req.params.id, 'id');

const listarPorUsuario = async (req, res, next) => {
    try {
        const usuario_id = idUsuario(req);

        const [hoteles, vuelos, paquetes] = await Promise.all([
            consultar(listarHotelesFavoritos, usuario_id),
            consultar(listarVuelosFavoritos, usuario_id),
            consultar(listarPaquetesFavoritos, usuario_id)
        ]);

        return responder(res, { usuario_id, hoteles, vuelos, paquetes });
    } catch (error) {
        next(error);
    }
};

const guardarFavorito = async (req, tipo, campoProducto) => {
    const datos = cuerpo(req);
    const usuario_id = entero(datos.usuario_id ?? datos.usuarioId, 'usuario_id');
    const objetivo_id = entero(
        datos[campoProducto] ?? datos.objetivo_id ?? datos.id,
        'objetivo_id'
    );

    const resultado = await consultar(anadirFavorito, usuario_id, tipo, objetivo_id);

    return {
        ok: true,
        favorito_id: resultado.insertId || null,
        duplicado: resultado.affectedRows === 0
    };
};

const agregarHotel = async (req, res, next) => {
    try {
        return responder(res, await guardarFavorito(req, 'hotel', 'hotel_id'), 201);
    } catch (error) {
        next(error);
    }
};

const agregarVuelo = async (req, res, next) => {
    try {
        return responder(res, await guardarFavorito(req, 'vuelo', 'vuelo_id'), 201);
    } catch (error) {
        next(error);
    }
};

const agregarPaquete = async (req, res, next) => {
    try {
        return responder(res, await guardarFavorito(req, 'paquete', 'paquete_id'), 201);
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

        const resultado = await consultar(eliminarFavorito, entero(req.params.id, 'id'), usuario_id);
        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const eliminarDeUsuario = async (req, res, next) => {
    try {
        const resultado = await consultar(
            eliminarFavorito,
            entero(req.params.id, 'id'),
            entero(req.params.usuarioId, 'usuarioId')
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

export {
    listarPorUsuario,
    agregarHotel,
    agregarVuelo,
    agregarPaquete,
    eliminar,
    eliminarDeUsuario
};
