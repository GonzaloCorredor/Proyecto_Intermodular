import {
    anadirActividadPaquete,
    anadirHotelPaquete,
    anadirVueloPaquete,
    buscarPaquetes,
    cambiarEstadoPaquete,
    crearPaquete,
    editarPaquete,
    listarActividadesDestino,
    listarActividadesPaquete,
    listarHotelesPaquete,
    listarVuelosPaquete,
    obtenerDesglosePrecioPaquete,
    obtenerPaquetePorId,
    quitarActividadPaquete,
    quitarHotelPaquete,
    quitarVueloPaquete
} from '../../consultas/productos/index.js';
import { HttpError, consultar, responder } from '../comun/http.js';
import {
    booleano,
    cuerpo,
    entero,
    enteroOpcional,
    fecha,
    hoy,
    numero,
    parametros,
    texto
} from '../comun/validacion.js';

const idPaquete = (req) => entero(req.params.id, 'id');

const buscar = async (req, res, next) => {
    try {
        const p = parametros(req);

        const resultados = await consultar(
            buscarPaquetes,
            texto(p.moneda ?? 'EUR', 'moneda', { max: 3 }).toUpperCase(),
            fecha(p.fecha ?? hoy(), 'fecha'),
            texto(p.categoria ?? p.categoriaCodigo, 'categoria', { obligatorio: false, max: 30 }),
            enteroOpcional(p.destino_id, 'destino_id'),
            numero(p.precioMin ?? p.precio_min ?? 0, 'precioMin', { min: 0 }),
            numero(p.precioMax ?? p.precio_max ?? 1000000, 'precioMax', { min: 0 }),
            entero(p.nochesMin ?? p.noches_min ?? 0, 'nochesMin', { min: 0, max: 365 }),
            entero(p.nochesMax ?? p.noches_max ?? 365, 'nochesMax', { min: 0, max: 365 }),
            booleano(p.excluirSoloAdultos ?? p.excluir_solo_adultos, false)
        );

        return responder(res, resultados);
    } catch (error) {
        next(error);
    }
};

const obtenerPorId = async (req, res, next) => {
    try {
        const paquete_id = idPaquete(req);
        const paquetes = await consultar(obtenerPaquetePorId, paquete_id);

        if (paquetes.length === 0) {
            throw new HttpError(404, 'Paquete no encontrado.');
        }

        const [hoteles, vuelos, actividades, desglose] = await Promise.all([
            consultar(listarHotelesPaquete, paquete_id),
            consultar(listarVuelosPaquete, paquete_id),
            consultar(listarActividadesPaquete, paquete_id),
            consultar(obtenerDesglosePrecioPaquete, paquete_id)
        ]);

        return responder(res, {
            ...paquetes[0],
            hoteles,
            vuelos,
            actividades,
            desglose
        });
    } catch (error) {
        next(error);
    }
};

const datosPaquete = (datos) => [
    entero(datos.proveedor_id, 'proveedor_id'),
    entero(datos.categoria_id, 'categoria_id'),
    entero(datos.destino_id, 'destino_id'),
    texto(datos.nombre, 'nombre', { max: 150 }),
    texto(datos.descripcion, 'descripcion', { obligatorio: false, max: 65535 })
];

const crear = async (req, res, next) => {
    try {
        const resultado = await consultar(crearPaquete, ...datosPaquete(cuerpo(req)));
        return responder(res, { paquete_id: resultado.insertId }, 201);
    } catch (error) {
        next(error);
    }
};

const editar = async (req, res, next) => {
    try {
        const resultado = await consultar(
            editarPaquete,
            idPaquete(req),
            ...datosPaquete(cuerpo(req))
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const cambiarEstado = async (req, res, next) => {
    try {
        const resultado = await consultar(
            cambiarEstadoPaquete,
            idPaquete(req),
            booleano(cuerpo(req).activo, true)
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const desactivar = async (req, res, next) => {
    try {
        await consultar(cambiarEstadoPaquete, idPaquete(req), false);
        return responder(res, { ok: true, activo: false });
    } catch (error) {
        next(error);
    }
};

const anadirHotel = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            anadirHotelPaquete,
            idPaquete(req),
            entero(datos.hotel_id, 'hotel_id'),
            entero(datos.noches ?? 1, 'noches', { min: 1, max: 365 }),
            texto(datos.regimen, 'regimen', { obligatorio: false, max: 60 })
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows }, 201);
    } catch (error) {
        next(error);
    }
};

const anadirVuelo = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            anadirVueloPaquete,
            idPaquete(req),
            entero(datos.vuelo_id, 'vuelo_id'),
            texto(datos.sentido, 'sentido', { max: 20 })
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows }, 201);
    } catch (error) {
        next(error);
    }
};

const anadirActividad = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            anadirActividadPaquete,
            idPaquete(req),
            entero(datos.actividad_id, 'actividad_id'),
            entero(datos.orden ?? 1, 'orden', { min: 1, max: 999 }),
            booleano(datos.incluida, true)
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows }, 201);
    } catch (error) {
        next(error);
    }
};

const quitarHotel = async (req, res, next) => {
    try {
        const resultado = await consultar(
            quitarHotelPaquete,
            idPaquete(req),
            entero(req.params.hotelId, 'hotelId')
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const quitarVuelo = async (req, res, next) => {
    try {
        const resultado = await consultar(
            quitarVueloPaquete,
            idPaquete(req),
            entero(req.params.vueloId, 'vueloId')
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const quitarActividad = async (req, res, next) => {
    try {
        const resultado = await consultar(
            quitarActividadPaquete,
            idPaquete(req),
            entero(req.params.actividadId, 'actividadId')
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const actividadesDestino = async (req, res, next) => {
    try {
        const resultados = await consultar(
            listarActividadesDestino,
            entero(req.params.destinoId, 'destinoId')
        );

        return responder(res, resultados);
    } catch (error) {
        next(error);
    }
};

export {
    buscar,
    obtenerPorId,
    crear,
    editar,
    cambiarEstado,
    desactivar,
    anadirHotel,
    anadirVuelo,
    anadirActividad,
    quitarHotel,
    quitarVuelo,
    quitarActividad,
    actividadesDestino
};
