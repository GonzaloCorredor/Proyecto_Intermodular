import {
    anadirDetalleReserva,
    cancelarReserva,
    confirmarPago,
    crearReserva,
    iniciarPago,
    listarDetallesReserva,
    listarPagosReserva,
    listarReservasUsuario,
    obtenerReservaPorId,
    obtenerReservaPorIdAdmin,
    recalcularTotalReserva,
    registrarPagoFallido
} from '../../consultas/cliente/index.js';
import { HttpError, consultar, responder } from '../comun/http.js';
import {
    cuerpo,
    entero,
    fecha,
    numero,
    parametros,
    texto
} from '../comun/validacion.js';

const idReserva = (req) => entero(req.params.id, 'id');

const listarUsuario = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarReservasUsuario, entero(req.params.id, 'id')));
    } catch (error) {
        next(error);
    }
};

const obtener = async (req, res, next) => {
    try {
        const reserva_id = idReserva(req);
        const usuario_id = parametros(req).usuario_id;

        const cabeceras = usuario_id
            ? await consultar(obtenerReservaPorId, reserva_id, entero(usuario_id, 'usuario_id'))
            : await consultar(obtenerReservaPorIdAdmin, reserva_id);

        if (cabeceras.length === 0) {
            throw new HttpError(404, 'Reserva no encontrada.');
        }

        const [detalles, pagos] = await Promise.all([
            consultar(listarDetallesReserva, reserva_id),
            consultar(listarPagosReserva, reserva_id)
        ]);

        return responder(res, { ...cabeceras[0], detalles, pagos });
    } catch (error) {
        next(error);
    }
};

const guardarReserva = async (req, tipo, campoProducto) => {
    const datos = cuerpo(req);

    const usuario_id = entero(datos.usuario_id ?? datos.usuarioId, 'usuario_id');
    const producto_id = entero(datos[campoProducto] ?? datos.producto_id, 'producto_id');

    const fecha_inicio = fecha(datos.fecha_inicio ?? datos.fecha, 'fecha_inicio');
    const fecha_fin = fecha(datos.fecha_fin, 'fecha_fin', { obligatorio: false });
    const moneda = texto(datos.moneda ?? 'EUR', 'moneda', { max: 3 }).toUpperCase();
    const detalles = Array.isArray(datos.detalles) ? datos.detalles : [];

    const totalCalculado = detalles.reduce(
        (suma, detalle) =>
            suma + Number(detalle.cantidad ?? 1) * Number(detalle.precio_unitario ?? 0),
        0
    );

    const total = numero(datos.total ?? totalCalculado, 'total', { min: 0 });

    const resultado = await consultar(
        crearReserva,
        usuario_id,
        tipo,
        producto_id,
        fecha_inicio,
        fecha_fin,
        total,
        moneda
    );

    const reserva_id = resultado.insertId;

    if (detalles.length > 0) {
        for (const detalle of detalles) {
            await consultar(
                anadirDetalleReserva,
                reserva_id,
                texto(detalle.tipo_item, 'tipo_item', { max: 20 }).toLowerCase(),
                entero(detalle.item_id, 'item_id'),
                entero(detalle.cantidad ?? 1, 'cantidad', { min: 1 }),
                numero(detalle.precio_unitario, 'precio_unitario', { min: 0 }),
                detalle.datos_viaje ?? null
            );
        }

        await consultar(recalcularTotalReserva, reserva_id);
    }

    return { reserva_id, total, moneda };
};

const crearHotel = async (req, res, next) => {
    try {
        return responder(res, await guardarReserva(req, 'hotel', 'hotel_id'), 201);
    } catch (error) {
        next(error);
    }
};

const crearVuelo = async (req, res, next) => {
    try {
        return responder(res, await guardarReserva(req, 'vuelo', 'vuelo_id'), 201);
    } catch (error) {
        next(error);
    }
};

const crearPaquete = async (req, res, next) => {
    try {
        return responder(res, await guardarReserva(req, 'paquete', 'paquete_id'), 201);
    } catch (error) {
        next(error);
    }
};

const cancelar = async (req, res, next) => {
    try {
        const usuario_id = entero(
            parametros(req).usuario_id ?? cuerpo(req).usuario_id,
            'usuario_id'
        );

        const resultado = await consultar(cancelarReserva, idReserva(req), usuario_id);
        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const listarPagos = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarPagosReserva, idReserva(req)));
    } catch (error) {
        next(error);
    }
};

const pagar = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            iniciarPago,
            idReserva(req),
            entero(datos.proveedor_reserva_id, 'proveedor_reserva_id'),
            texto(datos.referencia_externa, 'referencia_externa', { max: 255 })
        );

        return responder(res, { pago_id: resultado.insertId }, 201);
    } catch (error) {
        next(error);
    }
};

const confirmar = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        await consultar(
            confirmarPago,
            texto(datos.referencia_externa, 'referencia_externa', { max: 255 }),
            idReserva(req)
        );

        return responder(res, { ok: true, estado: 'confirmada' });
    } catch (error) {
        next(error);
    }
};

const pagoFallido = async (req, res, next) => {
    try {
        await consultar(
            registrarPagoFallido,
            texto(cuerpo(req).referencia_externa, 'referencia_externa', { max: 255 })
        );

        return responder(res, { ok: true, estado: 'fallido' });
    } catch (error) {
        next(error);
    }
};

export {
    listarUsuario,
    obtener,
    crearHotel,
    crearVuelo,
    crearPaquete,
    cancelar,
    listarPagos,
    pagar,
    confirmar,
    pagoFallido
};
