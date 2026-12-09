import {
    asignarServicioHotel,
    buscarHoteles,
    buscarHotelesPorServicios,
    crearHabitacion,
    crearHotel,
    eliminarHotel,
    listarHabitacionesHotel,
    listarHoteles,
    listarServiciosHotel,
    modificarHotel,
    obtenerHotelPorId,
    quitarServicioHotel
} from '../../consultas/productos/index.js';
import { listarOfertasProducto } from '../../consultas/comercial/index.js';
import { listarDestinos } from '../../consultas/catalogos/index.js';
import { HttpError, consultar, responder } from '../comun/http.js';
import {
    booleano,
    cuerpo,
    entero,
    fecha,
    hoy,
    numero,
    parametros,
    texto
} from '../comun/validacion.js';

const idHotel = (req) => entero(req.params.id, 'id');

const monedaDe = (req) =>
    texto(parametros(req).moneda ?? 'EUR', 'moneda', { max: 3 }).toUpperCase();

const listar = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarHoteles, monedaDe(req)));
    } catch (error) {
        next(error);
    }
};

const obtenerCiudades = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarDestinos));
    } catch (error) {
        next(error);
    }
};

const buscar = async (req, res, next) => {
    try {
        const p = parametros(req);

        const resultados = await consultar(
            buscarHoteles,
            texto(p.moneda ?? 'EUR', 'moneda', { max: 3 }).toUpperCase(),
            fecha(p.fecha ?? hoy(), 'fecha'),
            texto(p.ciudad ?? p.destino, 'ciudad', { max: 120 }),
            entero(p.categoria ?? 0, 'categoria', { min: 0, max: 5 }),
            numero(p.precioMin ?? p.precio_min ?? 0, 'precioMin', { min: 0 }),
            numero(p.precioMax ?? p.precio_max ?? 1000000, 'precioMax', { min: 0 }),
            entero(p.adultos ?? 1, 'adultos', { min: 1, max: 50 }),
            entero(p.ninos ?? 0, 'ninos', { min: 0, max: 50 })
        );

        return responder(res, resultados);
    } catch (error) {
        next(error);
    }
};

const buscarPorServicios = async (req, res, next) => {
    try {
        const p = parametros(req);
        const servicios = String(p.servicios ?? '')
            .split(',')
            .map((valor) => Number(valor.trim()))
            .filter((valor) => Number.isInteger(valor) && valor > 0);

        if (servicios.length === 0) {
            throw new HttpError(400, 'Debes indicar al menos un servicio (servicios=1,2,3).');
        }

        const resultados = await consultar(
            buscarHotelesPorServicios,
            texto(p.ciudad ?? p.destino, 'ciudad', { max: 120 }),
            servicios
        );

        return responder(res, resultados);
    } catch (error) {
        next(error);
    }
};

const obtenerPorId = async (req, res, next) => {
    try {
        const hotel_id = idHotel(req);
        const hoteles = await consultar(obtenerHotelPorId, hotel_id);

        if (hoteles.length === 0) {
            throw new HttpError(404, 'Hotel no encontrado.');
        }

        const [servicios, habitaciones, ofertas] = await Promise.all([
            consultar(listarServiciosHotel, hotel_id),
            consultar(listarHabitacionesHotel, hotel_id),
            consultar(listarOfertasProducto, 'hotel', hotel_id)
        ]);

        return responder(res, {
            ...hoteles[0],
            servicios,
            habitaciones,
            ofertas
        });
    } catch (error) {
        next(error);
    }
};

const obtenerOfertas = async (req, res, next) => {
    try {
        return responder(
            res,
            await consultar(listarOfertasProducto, 'hotel', idHotel(req))
        );
    } catch (error) {
        next(error);
    }
};

const crear = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            crearHotel,
            entero(datos.proveedor_id, 'proveedor_id'),
            entero(datos.destino_id, 'destino_id'),
            texto(datos.nombre, 'nombre', { max: 150 }),
            entero(datos.categoria ?? 3, 'categoria', { min: 1, max: 5 }),
            texto(datos.direccion, 'direccion', { obligatorio: false, max: 255 }),
            texto(datos.descripcion, 'descripcion', { obligatorio: false, max: 65535 })
        );

        return responder(res, { hotel_id: resultado.insertId }, 201);
    } catch (error) {
        next(error);
    }
};

const modificar = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            modificarHotel,
            idHotel(req),
            entero(datos.proveedor_id, 'proveedor_id'),
            entero(datos.destino_id, 'destino_id'),
            texto(datos.nombre, 'nombre', { max: 150 }),
            entero(datos.categoria ?? 3, 'categoria', { min: 1, max: 5 }),
            texto(datos.direccion, 'direccion', { obligatorio: false, max: 255 }),
            texto(datos.descripcion, 'descripcion', { obligatorio: false, max: 65535 })
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const asignarServicio = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            asignarServicioHotel,
            idHotel(req),
            entero(datos.servicio_id, 'servicio_id'),
            booleano(datos.incluido, true),
            texto(datos.detalle, 'detalle', { obligatorio: false, max: 65535 })
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const quitarServicio = async (req, res, next) => {
    try {
        const resultado = await consultar(
            quitarServicioHotel,
            idHotel(req),
            entero(req.params.servicioId, 'servicioId')
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const crearHabitacionHotel = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            crearHabitacion,
            idHotel(req),
            texto(datos.tipo, 'tipo', { max: 80 }),
            entero(datos.capacidad_adultos ?? 2, 'capacidad_adultos', { min: 1, max: 20 }),
            entero(datos.capacidad_ninos ?? 0, 'capacidad_ninos', { min: 0, max: 20 }),
            datos.caracteristicas ?? null
        );

        return responder(res, { habitacion_id: resultado.insertId }, 201);
    } catch (error) {
        next(error);
    }
};

const eliminar = async (req, res, next) => {
    try {
        await consultar(eliminarHotel, idHotel(req));
        return responder(res, { ok: true });
    } catch (error) {
        next(error);
    }
};

export {
    listar,
    obtenerCiudades,
    buscar,
    buscarPorServicios,
    obtenerPorId,
    obtenerOfertas,
    crear,
    modificar,
    asignarServicio,
    quitarServicio,
    crearHabitacionHotel,
    eliminar
};
