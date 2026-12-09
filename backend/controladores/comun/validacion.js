import { HttpError } from './http.js';

const vacio = (valor) =>
    valor === undefined || valor === null || String(valor).trim() === '';

const texto = (valor, nombre, opciones = {}) => {
    const { obligatorio = true, max = 255 } = opciones;

    if (vacio(valor)) {
        if (obligatorio) {
            throw new HttpError(400, `El campo "${nombre}" es obligatorio.`);
        }
        return null;
    }

    const cadena = String(valor).trim();

    if (cadena.length > max) {
        throw new HttpError(400, `El campo "${nombre}" es demasiado largo.`);
    }

    return cadena;
};

const entero = (valor, nombre, opciones = {}) => {
    const { min = 1, max = 999 } = opciones;
    const numero = Number(valor);

    if (!Number.isInteger(numero) || numero < min || numero > max) {
        throw new HttpError(400, `El campo "${nombre}" debe ser un entero entre ${min} y ${max}.`);
    }

    return numero;
};

const enteroOpcional = (valor, nombre, opciones = {}) => {
    if (vacio(valor)) {
        return null;
    }
    return entero(valor, nombre, opciones);
};

const numero = (valor, nombre, opciones = {}) => {
    const { min = 0, max = 999, defecto } = opciones;

    if (vacio(valor)) {
        if (defecto !== undefined) {
            return defecto;
        }
        throw new HttpError(400, `El campo "${nombre}" es obligatorio.`);
    }

    const resultado = Number(valor);

    if (!Number.isFinite(resultado) || resultado < min || resultado > max) {
        throw new HttpError(400, `El campo "${nombre}" debe ser un número entre ${min} y ${max}.`);
    }

    return resultado;
};

const booleano = (valor, defecto = false) => {
    if (vacio(valor)) {
        return defecto;
    }

    if (typeof valor === 'boolean') {
        return valor;
    }

    const cadena = String(valor).toLowerCase();

    if (['1', 'true', 'si', 'sí', 'yes'].includes(cadena)) {
        return true;
    }

    if (['0', 'false', 'no'].includes(cadena)) {
        return false;
    }

    throw new HttpError(400, `El valor "${valor}" no es un booleano válido.`);
};

const fecha = (valor, nombre, opciones = {}) => {
    const { obligatorio = true } = opciones;

    if (vacio(valor)) {
        if (obligatorio) {
            throw new HttpError(400, `El campo "${nombre}" es obligatorio (YYYY-MM-DD).`);
        }
        return null;
    }

    const cadena = String(valor).slice(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(cadena) || Number.isNaN(Date.parse(cadena))) {
        throw new HttpError(400, `El campo "${nombre}" debe tener formato YYYY-MM-DD.`);
    }

    return cadena;
};

const hoy = () => new Date().toISOString().slice(0, 10);

const cuerpo = (req) => (req.body && typeof req.body === 'object' ? req.body : {});

const parametros = (req) => (req.query && typeof req.query === 'object' ? req.query : {});

export {
    texto,
    entero,
    enteroOpcional,
    numero,
    booleano,
    fecha,
    hoy,
    cuerpo,
    parametros
};
