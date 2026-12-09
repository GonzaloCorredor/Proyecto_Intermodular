import express from 'express';
import * as controlador from '../../controladores/productos/paquetes.js';

const router = express.Router();

router.get('/', controlador.buscar);
router.get('/buscar', controlador.buscar);
router.post('/', controlador.crear);

router.get('/destinos/:destinoId/actividades', controlador.actividadesDestino);

router.get('/:id', controlador.obtenerPorId);
router.put('/:id', controlador.editar);
router.put('/:id/estado', controlador.cambiarEstado);
router.delete('/:id', controlador.desactivar);

router.post('/:id/hoteles', controlador.anadirHotel);
router.delete('/:id/hoteles/:hotelId', controlador.quitarHotel);

router.post('/:id/vuelos', controlador.anadirVuelo);
router.delete('/:id/vuelos/:vueloId', controlador.quitarVuelo);

router.post('/:id/actividades', controlador.anadirActividad);
router.delete('/:id/actividades/:actividadId', controlador.quitarActividad);

export default router;
