import {
    actualizarSaldo,
    auditarSaldos,
    calcularPuntosCompra,
    canjearPuntos,
    crearReglaPuntos,
    listarMovimientos,
    listarMovimientosAdmin,
    listarPuntosPorCaducar,
    listarReglasPuntos,
    modificarReglaPuntos,
    obtenerSaldo,
    registrarCaducidadPuntos
} from '../../consultas/nebripoints/index.js';
import { HttpError, consultar, responder } from '../comun/http.js';
import {
    booleano,
    cuerpo,
    entero,
    numero,
    texto
} from '../comun/validacion.js';

const idUsuario = (req) => entero(req.params.id, 'id');
const idRegla = (req) => entero(req.params.id, 'id');

const saldo = async (req, res, next) => {
    try {
        const filas = await consultar(obtenerSaldo, idUsuario(req));

        if (filas.length === 0) {
            throw new HttpError(404, 'Cuenta de puntos no encontrada.');
        }

        return responder(res, filas[0]);
    } catch (error) {
        next(error);
    }
};

const movimientos = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarMovimientos, idUsuario(req)));
    } catch (error) {
        next(error);
    }
};

const calcular = async (req, res, next) => {
    try {
        const filas = await consultar(
            calcularPuntosCompra,
            numero(cuerpo(req).total, 'total', { min: 0 }),
            idUsuario(req)
        );

        return responder(res, filas[0] ?? { puntos_a_ganar: 0, puntos_aplicables: 0 });
    } catch (error) {
        next(error);
    }
};

const canjear = async (req, res, next) => {
    try {
        const datos = cuerpo(req);
        const usuario_id = idUsuario(req);

        const cuentas = await consultar(obtenerSaldo, usuario_id);
        const cuenta = cuentas[0];

        if (!cuenta) {
            throw new HttpError(404, 'Cuenta de puntos no encontrada.');
        }

        const puntos = entero(datos.puntos, 'puntos', { min: 1 });

        if (cuenta.saldo < puntos) {
            throw new HttpError(400, 'Saldo de puntos insuficiente.');
        }

        const resultados = await consultar(
            canjearPuntos,
            cuenta.cuenta_puntos_id,
            datos.reserva_id ? entero(datos.reserva_id, 'reserva_id') : null,
            puntos,
            texto(
                datos.referencia_movimiento ?? `CANJE-${Date.now()}`,
                'referencia_movimiento',
                { max: 255 }
            ),
            texto(datos.descripcion, 'descripcion', { max: 255 }),
            numero(datos.valor ?? 0, 'valor', { min: 0 })
        );

        return responder(
            res,
            {
                ok: true,
                cuenta_puntos_id: cuenta.cuenta_puntos_id,
                puntos,
                saldo_restante: cuenta.saldo - puntos,
                movimientos: resultados.length
            },
            201
        );
    } catch (error) {
        next(error);
    }
};

const reglas = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarReglasPuntos));
    } catch (error) {
        next(error);
    }
};

const crearRegla = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            crearReglaPuntos,
            texto(datos.nombre, 'nombre', { max: 120 }),
            texto(datos.evento, 'evento', { max: 30 }).toLowerCase(),
            numero(datos.factor, 'factor', { min: 0 })
        );

        return responder(res, { regla_id: resultado.insertId }, 201);
    } catch (error) {
        next(error);
    }
};

const modificarRegla = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const resultado = await consultar(
            modificarReglaPuntos,
            idRegla(req),
            texto(datos.nombre, 'nombre', { max: 120 }),
            texto(datos.evento, 'evento', { max: 30 }).toLowerCase(),
            numero(datos.factor, 'factor', { min: 0 }),
            booleano(datos.vigente, true)
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const movimientosAdmin = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarMovimientosAdmin));
    } catch (error) {
        next(error);
    }
};

const auditoria = async (req, res, next) => {
    try {
        return responder(res, await consultar(auditarSaldos));
    } catch (error) {
        next(error);
    }
};

const caducar = async (req, res, next) => {
    try {
        const pendientes = await consultar(listarPuntosPorCaducar);

        if (pendientes.length === 0) {
            return responder(res, { ok: true, movimientos: 0, cuentas: 0 });
        }

        const porCuenta = new Map();

        for (const movimiento of pendientes) {
            const actual = porCuenta.get(movimiento.cuenta_puntos_id) ?? 0;
            porCuenta.set(movimiento.cuenta_puntos_id, actual + Number(movimiento.puntos));
        }

        await consultar(registrarCaducidadPuntos);

        for (const [cuenta_puntos_id, puntos] of porCuenta.entries()) {
            await consultar(actualizarSaldo, cuenta_puntos_id, -puntos);
        }

        return responder(res, {
            ok: true,
            movimientos: pendientes.length,
            cuentas: porCuenta.size
        });
    } catch (error) {
        next(error);
    }
};

export {
    saldo,
    movimientos,
    calcular,
    canjear,
    reglas,
    crearRegla,
    modificarRegla,
    movimientosAdmin,
    auditoria,
    caducar
};
