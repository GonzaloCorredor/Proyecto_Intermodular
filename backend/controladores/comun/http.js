class HttpError extends Error {
    constructor(status, mensaje) {
        super(mensaje);
        this.name = 'HttpError';
        this.status = status;
    }
}

const consultar = (funcion, ...args) =>
    new Promise((resolve, reject) => {
        funcion(...args, (error, resultado) => {
            if (error) {
                reject(error);
                return;
            }
            resolve(resultado);
        });
    });

const responder = (res, datos, estado = 200) => res.status(estado).json(datos);

const errorMiddleware = (error, req, res, next) => {
    if (res.headersSent) {
        next(error);
        return;
    }

    let estado = error.status || 500;
    let mensaje = error.message || 'Error interno del servidor';

    if (error.type === 'entity.parse.failed') {
        estado = 400;
        mensaje = 'El cuerpo de la petición no es JSON válido.';
    }

    if (error.code === 'DB_NOT_CONFIGURED') {
        estado = 503;
    }

    if (error.code === 'ER_DUP_ENTRY') {
        estado = 409;
        mensaje = 'El recurso ya existe.';
    }

    if (error.code === 'ER_NO_REFERENCED_ROW' || error.code === 'ER_NO_REFERENCED_ROW_2') {
        estado = 400;
        mensaje = 'La referencia indicada no existe.';
    }

    if (error.code === 'ER_ROW_IS_REFERENCED' || error.code === 'ER_ROW_IS_REFERENCED_2') {
        estado = 409;
        mensaje = 'No se puede eliminar: el recurso tiene datos asociados.';
    }

    if (estado >= 500 && error.code !== 'DB_NOT_CONFIGURED') {
        console.error(error);
    }

    res.status(estado).json({ error: mensaje });
};

export { HttpError, consultar, responder, errorMiddleware };
