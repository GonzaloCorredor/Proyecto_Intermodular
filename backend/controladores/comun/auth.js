import { createHash, randomUUID } from 'node:crypto';
import { consultar } from './http.js';
import { validarSesion } from '../../consultas/usuarios/index.js';

const DURACION_SESION_MS = 1000 * 60 * 60 * 24 * 7;

const crearToken = () => randomUUID();

const hashToken = (token) => createHash('sha256').update(String(token)).digest('hex');

const calcularExpiracion = () => new Date(Date.now() + DURACION_SESION_MS);

const tokenDePeticion = (req) => {
    const cabecera = req.headers?.authorization || '';

    if (cabecera.startsWith('Bearer ')) {
        return cabecera.slice(7).trim();
    }

    return req.body?.token || req.query?.token || null;
};

const sesionDePeticion = async (req) => {
    const token = tokenDePeticion(req);

    if (!token) {
        return null;
    }

    const filas = await consultar(validarSesion, hashToken(token));
    return filas[0] || null;
};

export {
    DURACION_SESION_MS,
    crearToken,
    hashToken,
    calcularExpiracion,
    tokenDePeticion,
    sesionDePeticion
};
