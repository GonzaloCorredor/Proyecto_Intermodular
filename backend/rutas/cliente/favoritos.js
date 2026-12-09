import express from 'express';
import * as controlador from '../../controladores/cliente/favoritos.js';

const router = express.Router();

router.get('/usuario/:id', controlador.listarPorUsuario);

router.post('/hotel', controlador.agregarHotel);
router.post('/vuelo', controlador.agregarVuelo);
router.post('/paquete', controlador.agregarPaquete);

router.delete('/usuario/:usuarioId/:id', controlador.eliminarDeUsuario);
router.delete('/:id', controlador.eliminar);

export default router;
