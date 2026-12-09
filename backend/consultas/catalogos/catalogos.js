import { ejecutarConsulta } from '../comun/consulta.js';

const buscarDestinos = (texto, callback) => {
    ejecutarConsulta(
        `SELECT destino_id, nombre, pais, region
         FROM DESTINO
         WHERE nombre LIKE CONCAT(?, '%')
         ORDER BY nombre
         LIMIT 10;`,
        [texto],
        callback
    );
};

const listarDestinos = (callback) => {
    ejecutarConsulta(
        `SELECT destino_id, nombre, pais, region
         FROM DESTINO
         ORDER BY nombre;`,
        callback
    );
};

const listarAeropuertos = (callback) => {
    ejecutarConsulta(
        `SELECT a.aeropuerto_id, a.codigo_iata, a.nombre, d.nombre AS ciudad, d.pais
         FROM AEROPUERTO a
         JOIN DESTINO d ON d.destino_id = a.destino_id
         ORDER BY d.nombre;`,
        callback
    );
};

const listarAerolineas = (callback) => {
    ejecutarConsulta(
        'SELECT aerolinea_id, codigo_iata, nombre FROM AEROLINEA ORDER BY nombre;',
        callback
    );
};

const listarServicios = (callback) => {
    ejecutarConsulta(
        'SELECT servicio_id, nombre, descripcion FROM SERVICIO ORDER BY nombre;',
        callback
    );
};

const listarCategoriasPaquete = (callback) => {
    ejecutarConsulta(
        `SELECT categoria_id, codigo, nombre, solo_adultos
         FROM CATEGORIA_PAQUETE
         ORDER BY nombre;`,
        callback
    );
};

const listarProveedoresActivos = (callback) => {
    ejecutarConsulta(
        `SELECT proveedor_id, nombre, tipo
         FROM PROVEEDOR
         WHERE activo = TRUE
         ORDER BY nombre;`,
        callback
    );
};

const listarDestinosPopulares = (callback) => {
    ejecutarConsulta(
        `SELECT destino_id, nombre, pais, SUM(total) AS total_reservas
         FROM (
             SELECT d.destino_id, d.nombre, d.pais, COUNT(*) AS total
             FROM RESERVA r
             JOIN HOTEL h ON r.tipo_producto = 'hotel' AND h.hotel_id = r.producto_id
             JOIN DESTINO d ON d.destino_id = h.destino_id
             WHERE r.estado <> 'cancelada'
             GROUP BY d.destino_id, d.nombre, d.pais
             UNION ALL
             SELECT d.destino_id, d.nombre, d.pais, COUNT(*) AS total
             FROM RESERVA r
             JOIN PAQUETE pq ON r.tipo_producto = 'paquete' AND pq.paquete_id = r.producto_id
             JOIN DESTINO d ON d.destino_id = pq.destino_id
             WHERE r.estado <> 'cancelada'
             GROUP BY d.destino_id, d.nombre, d.pais
         ) x
         GROUP BY destino_id, nombre, pais
         ORDER BY total_reservas DESC
         LIMIT 5;`,
        callback
    );
};

export {
    buscarDestinos,
    listarDestinos,
    listarAeropuertos,
    listarAerolineas,
    listarServicios,
    listarCategoriasPaquete,
    listarProveedoresActivos,
    listarDestinosPopulares
};
