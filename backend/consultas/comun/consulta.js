import conexion from '../../conexion.js';

const aJSON = (valor) => {
    if (valor === undefined || valor === null) {
        return null;
    }

    if (typeof valor === 'string') {
        return valor;
    }

    return JSON.stringify(valor);
};

const ejecutarConsulta = (sql, parametros, callback) => {
    if (typeof parametros === 'function') {
        callback = parametros;
        parametros = [];
    }

    if (typeof callback !== 'function') {
        throw new TypeError('ejecutarConsulta requiere un callback.');
    }

    conexion.getConnection((errorConexion, conex) => {
        if (errorConexion) {
            console.error('Error al obtener la conexión:', errorConexion.message);
            return callback(errorConexion);
        }

        conex.query(sql, parametros, (error, resultados) => {
            conex.release();

            if (error) {
                console.error('Error al ejecutar la consulta:', error.message);
                return callback(error);
            }

            console.log('Consulta realizada con éxito');
            callback(null, resultados);
        });
    });
};

const ejecutarTransaccion = (consultas, callback) => {
    if (typeof callback !== 'function') {
        throw new TypeError('ejecutarTransaccion requiere un callback.');
    }

    conexion.getConnection((errorConexion, conex) => {
        if (errorConexion) {
            console.error('Error al obtener la conexión:', errorConexion.message);
            return callback(errorConexion);
        }

        conex.beginTransaction((errorInicio) => {
            if (errorInicio) {
                conex.release();
                console.error('Error al iniciar la transacción:', errorInicio.message);
                return callback(errorInicio);
            }

            const resultados = [];

            const ejecutarSiguiente = (indice) => {
                if (indice === consultas.length) {
                    return conex.commit((errorCommit) => {
                        if (errorCommit) {
                            return conex.rollback(() => {
                                conex.release();
                                console.error('Error al confirmar la transacción:', errorCommit.message);
                                callback(errorCommit);
                            });
                        }

                        conex.release();
                        console.log('Transacción realizada con éxito');
                        callback(null, resultados);
                    });
                }

                const { sql, parametros = [] } = consultas[indice];

                conex.query(sql, parametros, (error, resultado) => {
                    if (error) {
                        return conex.rollback(() => {
                            conex.release();
                            console.error('Error en la transacción:', error.message);
                            callback(error);
                        });
                    }

                    resultados.push(resultado);
                    ejecutarSiguiente(indice + 1);
                });
            };

            ejecutarSiguiente(0);
        });
    });
};

export { aJSON, ejecutarConsulta, ejecutarTransaccion };
