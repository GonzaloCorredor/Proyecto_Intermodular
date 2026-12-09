import { ejecutarConsulta } from '../comun/consulta.js';

const anadirFavorito = (usuario_id, tipo_objetivo, objetivo_id, callback) => {
    ejecutarConsulta(
        `INSERT IGNORE INTO FAVORITO (usuario_id, tipo_objetivo, objetivo_id)
         VALUES (?, ?, ?);`,
        [usuario_id, tipo_objetivo, objetivo_id],
        callback
    );
};

const listarHotelesFavoritos = (usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT f.favorito_id, h.hotel_id, h.nombre, h.categoria,
                d.nombre AS destino, f.creado_en
         FROM FAVORITO f
         JOIN HOTEL h ON f.tipo_objetivo = 'hotel' AND h.hotel_id = f.objetivo_id
         JOIN DESTINO d ON d.destino_id = h.destino_id
         WHERE f.usuario_id = ?
         ORDER BY f.creado_en DESC;`,
        [usuario_id],
        callback
    );
};

const listarVuelosFavoritos = (usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT f.favorito_id, v.vuelo_id, v.numero_vuelo, a.nombre AS aerolinea,
                ao.codigo_iata AS origen, ad.codigo_iata AS destino, f.creado_en
         FROM FAVORITO f
         JOIN VUELO v ON f.tipo_objetivo = 'vuelo' AND v.vuelo_id = f.objetivo_id
         JOIN AEROLINEA a ON a.aerolinea_id = v.aerolinea_id
         JOIN AEROPUERTO ao ON ao.aeropuerto_id = v.origen_id
         JOIN AEROPUERTO ad ON ad.aeropuerto_id = v.destino_id
         WHERE f.usuario_id = ?
         ORDER BY f.creado_en DESC;`,
        [usuario_id],
        callback
    );
};

const listarPaquetesFavoritos = (usuario_id, callback) => {
    ejecutarConsulta(
        `SELECT f.favorito_id, pq.paquete_id, pq.nombre, c.nombre AS categoria,
                d.nombre AS destino, f.creado_en
         FROM FAVORITO f
         JOIN PAQUETE pq ON f.tipo_objetivo = 'paquete' AND pq.paquete_id = f.objetivo_id
         JOIN CATEGORIA_PAQUETE c ON c.categoria_id = pq.categoria_id
         JOIN DESTINO d ON d.destino_id = pq.destino_id
         WHERE f.usuario_id = ?
         ORDER BY f.creado_en DESC;`,
        [usuario_id],
        callback
    );
};

const eliminarFavorito = (favorito_id, usuario_id, callback) => {
    ejecutarConsulta(
        'DELETE FROM FAVORITO WHERE favorito_id = ? AND usuario_id = ?;',
        [favorito_id, usuario_id],
        callback
    );
};

export {
    anadirFavorito,
    listarHotelesFavoritos,
    listarVuelosFavoritos,
    listarPaquetesFavoritos,
    eliminarFavorito
};
