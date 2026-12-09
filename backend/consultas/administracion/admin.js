import { ejecutarConsulta } from '../comun/consulta.js';

const obtenerResumenPanel = (callback) => {
    ejecutarConsulta(
        `SELECT
           (SELECT COUNT(*) FROM USUARIO WHERE estado = 'activo')        AS usuarios,
           (SELECT COUNT(*) FROM HOTEL)                                  AS hoteles,
           (SELECT COUNT(*) FROM VUELO)                                  AS vuelos,
           (SELECT COUNT(*) FROM PAQUETE WHERE activo = TRUE)            AS paquetes_activos,
           (SELECT COUNT(*) FROM RESERVA WHERE estado = 'confirmada')    AS reservas_confirmadas,
           (SELECT COALESCE(SUM(saldo), 0) FROM CUENTA_PUNTOS)           AS puntos_en_circulacion,
           (SELECT COUNT(*) FROM INCIDENCIA WHERE estado = 'pendiente')  AS incidencias_pendientes;`,
        callback
    );
};

export { obtenerResumenPanel };
