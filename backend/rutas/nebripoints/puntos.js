import express from 'express';
import * as controlador from '../../controladores/nebripoints/puntos.js';

const router = express.Router();

router.get('/usuario/:id/saldo', controlador.saldo);
router.get('/usuario/:id/movimientos', controlador.movimientos);
router.post('/usuario/:id/calcular', controlador.calcular);
router.post('/usuario/:id/canjear', controlador.canjear);

router.get('/reglas', controlador.reglas);
router.post('/reglas', controlador.crearRegla);
router.put('/reglas/:id', controlador.modificarRegla);

router.get('/admin/movimientos', controlador.movimientosAdmin);
router.get('/admin/auditoria', controlador.auditoria);
router.post('/admin/caducidad', controlador.caducar);

export default router;
