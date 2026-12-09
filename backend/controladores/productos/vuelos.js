import {
    anadirEscala,
    buscarVuelos,
    buscarVuelosFlexibles,
    compararAerolineas,
    crearVuelo,
    eliminarVuelo,
    listarEscalasVuelo,
    listarVuelos,
    modificarVuelo,
    obtenerVueloPorId
} from '../../consultas/productos/index.js';
import { listarOfertasProducto } from '../../consultas/comercial/index.js';
import { HttpError, consultar, responder } from '../comun/http.js';
import {
    entero,
    enteroOpcional,
    fecha,
    cuerpo,
    hoy,
    parametros,
    texto
} from '../comun/validacion.js';

const idVuelo = (req) => entero(req.params.id, 'id');

const monedaDe = (req) =>
    texto(parametros(req).moneda ?? 'EUR', 'moneda', { max: 3 }).toUpperCase();

const rutaDe = (req) => {
    const p = parametros(req);

    return {
        origen: texto(p.origen, 'origen', { max: 3 }).toUpperCase(),
        destino: texto(p.destino, 'destino', { max: 3 }).toUpperCase(),
        fecha: fecha(p.fecha ?? hoy(), 'fecha')
    };
};

const listar = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarVuelos, monedaDe(req)));
    } catch (error) {
        next(error);
    }
};

const buscar = async (req, res, next) => {
    try {
        const p = parametros(req);
        const { origen, destino, fecha: dia } = rutaDe(req);

        const resultados = await consultar(
            buscarVuelos,
            texto(p.moneda ?? 'EUR', 'moneda', { max: 3 }).toUpperCase(),
            origen,
            destino,
            dia,
            entero(p.maxEscalas ?? p.max_escalas ?? 3, 'maxEscalas', { min: 0, max: 10 }),
            enteroOpcional(p.aerolinea_id, 'aerolinea_id')
        );

        return responder(res, resultados);
    } catch (error) {
        next(error);
    }
};

const buscarFlexibles = async (req, res, next) => {
    try {
        const p = parametros(req);
        const { origen, destino, fecha: dia } = rutaDe(req);

        const resultados = await consultar(
            buscarVuelosFlexibles,
            texto(p.moneda ?? 'EUR', 'moneda', { max: 3 }).toUpperCase(),
            origen,
            destino,
            dia,
            entero(p.dias ?? 3, 'dias', { min: 0, max: 30 })
        );

        return responder(res, resultados);
    } catch (error) {
        next(error);
    }
};

const comparar = async (req, res, next) => {
    try {
        const { origen, destino } = rutaDe(req);

        const resultados = await consultar(
            compararAerolineas,
            texto(parametros(req).moneda ?? 'EUR', 'moneda', { max: 3 }).toUpperCase(),
            origen,
            destino
        );

        return responder(res, resultados);
    } catch (error) {
        next(error);
    }
};

const obtenerPorId = async (req, res, next) => {
    try {
        const vuelo_id = idVuelo(req);
        const vuelos = await consultar(obtenerVueloPorId, vuelo_id);

        if (vuelos.length === 0) {
            throw new HttpError(404, 'Vuelo no encontrado.');
        }

        const [escalas, ofertas] = await Promise.all([
            consultar(listarEscalasVuelo, vuelo_id),
            consultar(listarOfertasProducto, 'vuelo', vuelo_id)
        ]);

        return responder(res, { ...vuelos[0], escalas, ofertas });
    } catch (error) {
        next(error);
    }
};

const obtenerOfertas = async (req, res, next) => {
    try {
        return responder(
            res,
            await consultar(listarOfertasProducto, 'vuelo', idVuelo(req))
        );
    } catch (error) {
        next(error);
    }
};

const datosVuelo = (datos) => [
    entero(datos.proveedor_id, 'proveedor_id'),
    entero(datos.aerolinea_id, 'aerolinea_id'),
    entero(datos.origen_id, 'origen_id'),
    entero(datos.destino_id, 'destino_id'),
    texto(datos.numero_vuelo, 'numero_vuelo', { max: 20 }),
    texto(datos.tipo_trayecto, 'tipo_trayecto', { max: 20 })
];

const crear = async (req, res, next) => {
    try {
        const resultado = await consultar(crearVuelo, ...datosVuelo(cuerpo(req)));
        return responder(res, { vuelo_id: resultado.insertId }, 201);
    } catch (error) {
        next(error);
    }
};

const modificar = async (req, res, next) => {
    try {
        const resultado = await consultar(
            modificarVuelo,
            idVuelo(req),
            ...datosVuelo(cuerpo(req))
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const eliminar = async (req, res, next) => {
    try {
        await consultar(eliminarVuelo, idVuelo(req));
        return responder(res, { ok: true });
    } catch (error) {
        next(error);
    }
};

const crearEscala = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            anadirEscala,
            idVuelo(req),
            entero(datos.aeropuerto_id, 'aeropuerto_id'),
            entero(datos.orden, 'orden'),
            texto(datos.llegada, 'llegada', { obligatorio: false, max: 19 }),
            texto(datos.salida, 'salida', { obligatorio: false, max: 19 })
        );

        return responder(res, { escala_id: resultado.insertId }, 201);
    } catch (error) {
        next(error);
    }
};

export {
    listar,
    buscar,
    buscarFlexibles,
    comparar,
    obtenerPorId,
    obtenerOfertas,
    crear,
    modificar,
    eliminar,
    crearEscala
};
