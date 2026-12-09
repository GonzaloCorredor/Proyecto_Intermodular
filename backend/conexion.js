const crearErrorSinConfigurar = () => {
    const error = new Error(
        'La base de datos no está configurada. Inyecta un pool con configurarConexion(pool).'
    );
    error.code = 'DB_NOT_CONFIGURED';
    error.status = 503;
    return error;
};

let pool = null;

const configurarConexion = (nuevoPool) => {
    pool = nuevoPool;
};

const hayConexion = () => pool !== null;

const conexion = {
    getConnection(callback) {
        if (!pool) {
            return callback(crearErrorSinConfigurar());
        }
        return pool.getConnection(callback);
    },

    query(...argumentos) {
        if (!pool) {
            const callback = argumentos[argumentos.length - 1];
            const error = crearErrorSinConfigurar();
            if (typeof callback === 'function') {
                return callback(error);
            }
            throw error;
        }
        return pool.query(...argumentos);
    }
};

export { configurarConexion, hayConexion };
export default conexion;