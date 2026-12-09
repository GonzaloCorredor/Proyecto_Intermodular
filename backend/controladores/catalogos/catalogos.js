import {
    buscarDestinos,
    listarAerolineas,
    listarAeropuertos,
    listarCategoriasPaquete,
    listarDestinos,
    listarDestinosPopulares,
    listarProveedoresActivos,
    listarServicios
} from '../../consultas/catalogos/index.js';
import { consultar, responder } from '../comun/http.js';
import { parametros, texto } from '../comun/validacion.js';

const obtenerDestinos = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarDestinos));
    } catch (error) {
        next(error);
    }
};

const buscar = async (req, res, next) => {
    try {
        const p = parametros(req);
        const termino = texto(p.texto ?? p.q, 'texto', { max: 120 });

        return responder(res, await consultar(buscarDestinos, termino));
    } catch (error) {
        next(error);
    }
};

const obtenerAeropuertos = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarAeropuertos));
    } catch (error) {
        next(error);
    }
};

const obtenerAerolineas = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarAerolineas));
    } catch (error) {
        next(error);
    }
};

const obtenerServicios = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarServicios));
    } catch (error) {
        next(error);
    }
};

const obtenerCategoriasPaquete = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarCategoriasPaquete));
    } catch (error) {
        next(error);
    }
};

const obtenerProveedoresActivos = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarProveedoresActivos));
    } catch (error) {
        next(error);
    }
};

const obtenerDestinosPopulares = async (req, res, next) => {
    try {
        return responder(res, await consultar(listarDestinosPopulares));
    } catch (error) {
        next(error);
    }
};

export {
    obtenerDestinos,
    buscar,
    obtenerAeropuertos,
    obtenerAerolineas,
    obtenerServicios,
    obtenerCategoriasPaquete,
    obtenerProveedoresActivos,
    obtenerDestinosPopulares
};
