import express from 'express';
import * as controlador from '../../controladores/productos/hoteles.js';

const router = express.Router();

router.get('/', controlador.listar);
router.get('/ciudades', controlador.obtenerCiudades);
router.get('/buscar', controlador.buscar);
router.get('/buscar/servicios', controlador.buscarPorServicios);

router.post('/', controlador.crear);

router.get('/:id/ofertas', controlador.obtenerOfertas);
router.post('/:id/servicios', controlador.asignarServicio);
router.delete('/:id/servicios/:servicioId', controlador.quitarServicio);
router.post('/:id/habitaciones', controlador.crearHabitacionHotel);

router.get('/:id', controlador.obtenerPorId);
router.put('/:id', controlador.modificar);
router.delete('/:id', controlador.eliminar);

export default router;
