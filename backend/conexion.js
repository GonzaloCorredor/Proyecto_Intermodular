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
  if (!nuevoPool || typeof nuevoPool.query !== 'function') {
    throw new TypeError('El pool proporcionado no es válido o no tiene un método query().');
  }
  pool = nuevoPool;
};

const hayConexion = () => pool !== null;

const ejecutarConPool = (metodo, argumentos) => {
  if (!pool) {
    const error = crearErrorSinConfigurar();
    const callback = argumentos[argumentos.length - 1];

    if (typeof callback === 'function') {
      return callback(error);
    }
    return Promise.reject(error);
  }

  return pool[metodo](...argumentos);
};

const conexion = {
  getConnection(...argumentos) {
    return ejecutarConPool('getConnection', argumentos);
  },

  query(...argumentos) {
    return ejecutarConPool('query', argumentos);
  },

  execute(...argumentos) {
    return ejecutarConPool('execute', argumentos);
  },

  async comprobarSalud() {
    if (!pool) throw crearErrorSinConfigurar();
    const consulta = pool.promise ? pool.promise().query('SELECT 1') : pool.query('SELECT 1');
    await consulta;
    return true;
  },

  async cerrar() {
    if (pool && typeof pool.end === 'function') {
      await pool.end();
      pool = null;
    }
  }
};

export { configurarConexion, hayConexion };
export default conexion;