import { buscarUsuarioPorEmail, crearSesion } from '../../consultas/usuarios/index.js';
import { obtenerResumenPanel } from '../../consultas/administracion/index.js';
import { HttpError, consultar, responder } from '../comun/http.js';
import { cuerpo, texto } from '../comun/validacion.js';
import { calcularExpiracion, crearToken, hashToken } from '../comun/auth.js';
import { verificarPassword } from '../comun/password.js';
import {
    gestionar as gestionarIncidencia,
    obtener as obtenerIncidencia,
    pendientes as incidenciasPendientes
} from './incidencias.js';

const login = async (req, res, next) => {
    try {
        const datos = cuerpo(req);
        const email = texto(datos.email, 'email', { max: 255 }).toLowerCase();
        const password = texto(datos.password ?? datos.password_hash, 'password', { max: 255 });

        const filas = await consultar(buscarUsuarioPorEmail, email);
        const usuario = filas[0];

        if (!usuario || !verificarPassword(password, usuario.password_hash)) {
            throw new HttpError(401, 'Credenciales incorrectas.');
        }

        if (!usuario.administrador_id) {
            throw new HttpError(403, 'El usuario no tiene permisos de administración.');
        }

        const token = crearToken();
        const expira_en = calcularExpiracion();

        await consultar(crearSesion, usuario.usuario_id, hashToken(token), expira_en, null);

        return responder(res, {
            token,
            expira_en: expira_en.toISOString(),
            administrador: {
                administrador_id: usuario.administrador_id,
                rol: usuario.rol,
                usuario_id: usuario.usuario_id,
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                email: usuario.email
            }
        });
    } catch (error) {
        next(error);
    }
};

const resumen = async (req, res, next) => {
    try {
        const filas = await consultar(obtenerResumenPanel);
        return responder(res, filas[0] ?? {});
    } catch (error) {
        next(error);
    }
};

export {
    login,
    resumen,
    incidenciasPendientes,
    obtenerIncidencia,
    gestionarIncidencia
};
