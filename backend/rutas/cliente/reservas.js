import express from 'express';
import * as controlador from '../../controladores/cliente/reservas.js';

const router = express.Router();

router.get('/usuario/:id', controlador.listarUsuario);

router.post('/hotel', controlador.crearHotel);
router.post('/vuelo', controlador.crearVuelo);
router.post('/paquete', controlador.crearPaquete);

router.get('/:id/pagos', controlador.listarPagos);
router.post('/:id/pagos', controlador.pagar);
router.post('/:id/pagos/confirmar', controlador.confirmar);
router.post('/:id/pagos/fallido', controlador.pagoFallido);

router.get('/:id', controlador.obtener);
router.delete('/:id', controlador.cancelar);

export default router;
