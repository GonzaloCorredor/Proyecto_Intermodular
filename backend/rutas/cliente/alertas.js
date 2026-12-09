import express from 'express';
import * as controlador from '../../controladores/cliente/alertas.js';

const router = express.Router();

router.get('/disparadas', controlador.disparadas);
router.get('/usuario/:id', controlador.listarUsuario);

router.post('/hotel', controlador.crearHotel);
router.post('/vuelo', controlador.crearVuelo);
router.post('/paquete', controlador.crearPaquete);

router.post('/:id/notificada', controlador.notificada);
router.put('/:id', controlador.desactivar);
router.delete('/:id', controlador.eliminar);

export default router;
