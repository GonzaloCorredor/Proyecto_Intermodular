import express from 'express';
import * as controlador from '../../controladores/productos/vuelos.js';

const router = express.Router();

router.get('/', controlador.listar);
router.get('/buscar', controlador.buscar);
router.get('/buscar/flexible', controlador.buscarFlexibles);
router.get('/comparar', controlador.comparar);

router.post('/', controlador.crear);

router.get('/:id/ofertas', controlador.obtenerOfertas);
router.post('/:id/escalas', controlador.crearEscala);

router.get('/:id', controlador.obtenerPorId);
router.put('/:id', controlador.modificar);
router.delete('/:id', controlador.eliminar);

export default router;
