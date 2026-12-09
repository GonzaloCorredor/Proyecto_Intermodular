import {
    actualizarDisponibilidadOferta,
    actualizarPrecioOferta,
    crearOferta,
    finalizarOferta,
    listarHistorialPrecios,
    listarOfertasProducto
} from '../../consultas/comercial/index.js';
import { consultar, responder } from '../comun/http.js';
import { cuerpo, entero, numero, texto } from '../comun/validacion.js';

const idOferta = (req) => entero(req.params.id, 'id');

const fechaHoraActual = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

const listarPorProducto = async (req, res, next) => {
    try {
        const tipo = texto(req.params.tipo, 'tipo', { max: 20 }).toLowerCase();
        const producto_id = entero(req.params.productoId, 'productoId');

        return responder(res, await consultar(listarOfertasProducto, tipo, producto_id));
    } catch (error) {
        next(error);
    }
};

const crear = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultados = await consultar(
            crearOferta,
            entero(datos.proveedor_id, 'proveedor_id'),
            texto(datos.tipo_producto, 'tipo_producto', { max: 20 }).toLowerCase(),
            entero(datos.producto_id, 'producto_id'),
            texto(datos.moneda ?? 'EUR', 'moneda', { max: 3 }).toUpperCase(),
            numero(datos.precio_actual ?? datos.precio, 'precio_actual', { min: 0 }),
            entero(datos.disponibilidad ?? 1, 'disponibilidad', { min: 0 }),
            datos.condiciones ?? null,
            texto(datos.vigente_desde ?? fechaHoraActual(), 'vigente_desde', { max: 19 }),
            texto(datos.vigente_hasta, 'vigente_hasta', { obligatorio: false, max: 19 })
        );

        return responder(res, { oferta_id: resultados[0].insertId }, 201);
    } catch (error) {
        next(error);
    }
};

const actualizarPrecio = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        await consultar(
            actualizarPrecioOferta,
            idOferta(req),
            numero(datos.precio ?? datos.precio_actual, 'precio', { min: 0 })
        );

        return responder(res, { ok: true });
    } catch (error) {
        next(error);
    }
};

const actualizarDisponibilidad = async (req, res, next) => {
    try {
        const resultado = await consultar(
            actualizarDisponibilidadOferta,
            idOferta(req),
            entero(cuerpo(req).disponibilidad, 'disponibilidad', { min: 0 })
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const historial = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarHistorialPrecios, idOferta(req)));
    } catch (error) {
        next(error);
    }
};

const eliminar = async (req, res, next) => {
    try {
        const resultado = await consultar(finalizarOferta, idOferta(req));

        return responder(res, {
            ok: true,
            afectados: resultado.affectedRows,
            nota: 'La oferta se marca como finalizada; su histórico de precios se conserva.'
        });
    } catch (error) {
        next(error);
    }
};

export {
    listarPorProducto,
    crear,
    actualizarPrecio,
    actualizarDisponibilidad,
    historial,
    eliminar
};
