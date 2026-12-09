import {
    buscarDatosPerfil,
    buscarUsuarioPorEmail,
    cerrarSesion,
    crearSesion,
    darDeBajaUsuario,
    existeEmail,
    guardarPreferencias,
    modificarUsuario,
    registrarUsuarioCompleto
} from '../../consultas/usuarios/index.js';
import { HttpError, consultar, responder } from '../comun/http.js';
import { booleano, cuerpo, entero, texto } from '../comun/validacion.js';
import { calcularExpiracion, crearToken, hashToken, sesionDePeticion, tokenDePeticion } from '../comun/auth.js';
import { hashearPassword, verificarPassword } from '../comun/password.js';

const idUsuario = (req) => entero(req.params.id, 'id');

const registrar = async (req, res, next) => {
    try {
        const datos = cuerpo(req);

        const email = texto(datos.email, 'email', { max: 255 }).toLowerCase();
        const nombre = texto(datos.nombre, 'nombre', { max: 100 });
        const apellido = texto(datos.apellido, 'apellido', { max: 100 });
        const password = texto(datos.password ?? datos.password_hash, 'password', { max: 255 });

        const password_hash = datos.password_hash
            ? String(datos.password_hash)
            : hashearPassword(password);

        const existentes = await consultar(existeEmail, email);

        if (existentes.length > 0) {
            throw new HttpError(409, 'El email ya está registrado.');
        }

        const resultados = await consultar(
            registrarUsuarioCompleto,
            email,
            password_hash,
            nombre,
            apellido
        );

        return responder(
            res,
            {
                usuario_id: resultados[0].insertId,
                email,
                nombre,
                apellido
            },
            201
        );
    } catch (error) {
        next(error);
    }
};

const iniciarSesion = async (req, res, next) => {
    try {
        const datos = cuerpo(req);
        const email = texto(datos.email, 'email', { max: 255 }).toLowerCase();
        const password = texto(datos.password ?? datos.password_hash, 'password', { max: 255 });

        const filas = await consultar(buscarUsuarioPorEmail, email);
        const usuario = filas[0];

        if (!usuario || !verificarPassword(password, usuario.password_hash)) {
            throw new HttpError(401, 'Credenciales incorrectas.');
        }

        const token = crearToken();
        const expira_en = calcularExpiracion();

        await consultar(
            crearSesion,
            usuario.usuario_id,
            hashToken(token),
            expira_en,
            null
        );

        const { password_hash, ...publico } = usuario;

        return responder(res, {
            token,
            expira_en: expira_en.toISOString(),
            usuario: publico
        });
    } catch (error) {
        next(error);
    }
};

const cerrarSesionActual = async (req, res, next) => {
    try {
        const token = tokenDePeticion(req);

        if (!token) {
            throw new HttpError(400, 'Falta el token de sesión.');
        }

        await consultar(cerrarSesion, hashToken(token));
        return responder(res, { ok: true });
    } catch (error) {
        next(error);
    }
};

const obtenerSesion = async (req, res, next) => {
    try {
        const sesion = await sesionDePeticion(req);

        if (!sesion) {
            throw new HttpError(401, 'Sesión no válida o expirada.');
        }

        return responder(res, sesion);
    } catch (error) {
        next(error);
    }
};

const obtenerUsuario = async (req, res, next) => {
    try {
        const filas = await consultar(buscarDatosPerfil, idUsuario(req));

        if (filas.length === 0) {
            throw new HttpError(404, 'Usuario no encontrado.');
        }

        return responder(res, filas[0]);
    } catch (error) {
        next(error);
    }
};

const modificar = async (req, res, next) => {
    try {
        const datos = cuerpo(req);
        const nombre = texto(datos.nombre, 'nombre', { max: 100 });
        const apellido = texto(datos.apellido, 'apellido', { max: 100 });

        const resultado = await consultar(
            modificarUsuario,
            idUsuario(req),
            nombre,
            apellido
        );

        return responder(res, { ok: true, afectados: resultado.affectedRows });
    } catch (error) {
        next(error);
    }
};

const darDeBaja = async (req, res, next) => {
    try {
        await consultar(darDeBajaUsuario, idUsuario(req));
        return responder(res, { ok: true });
    } catch (error) {
        next(error);
    }
};

const obtenerPreferencias = async (req, res, next) => {
    try {
        const filas = await consultar(buscarDatosPerfil, idUsuario(req));

        if (filas.length === 0) {
            throw new HttpError(404, 'Usuario no encontrado.');
        }

        const perfil = filas[0];
        return responder(res, {
            usuario_id: perfil.usuario_id,
            idioma: perfil.idioma,
            moneda: perfil.moneda,
            accesibilidad: perfil.accesibilidad,
            consentimiento_autoguardado: perfil.consentimiento_autoguardado
        });
    } catch (error) {
        next(error);
    }
};

const guardarPreferenciasUsuario = async (req, res, next) => {
    try {
        const usuario_id = idUsuario(req);
        const datos = cuerpo(req);

        const filas = await consultar(buscarDatosPerfil, usuario_id);

        if (filas.length === 0) {
            throw new HttpError(404, 'Usuario no encontrado.');
        }

        const perfil = filas[0];

        await consultar(
            guardarPreferencias,
            usuario_id,
            texto(datos.idioma ?? perfil.idioma ?? 'es', 'idioma', { max: 10 }),
            texto(datos.moneda ?? perfil.moneda ?? 'EUR', 'moneda', { max: 3 }).toUpperCase(),
            datos.accesibilidad ?? perfil.accesibilidad ?? null,
            booleano(
                datos.consentimiento_autoguardado,
                Boolean(perfil.consentimiento_autoguardado)
            )
        );

        return responder(res, { ok: true });
    } catch (error) {
        next(error);
    }
};

export {
    registrar,
    iniciarSesion,
    cerrarSesionActual,
    obtenerSesion,
    obtenerUsuario,
    modificar,
    darDeBaja,
    obtenerPreferencias,
    guardarPreferenciasUsuario
};
