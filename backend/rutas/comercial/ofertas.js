import express from 'express';
import * as controlador from '../../controladores/comercial/ofertas.js';

const router = express.Router();

router.get('/producto/:tipo/:productoId', controlador.listarPorProducto);
router.post('/', controlador.crear);

router.get('/:id/historial', controlador.historial);
router.put('/:id/disponibilidad', controlador.actualizarDisponibilidad);
router.put('/:id', controlador.actualizarPrecio);
router.delete('/:id', controlador.eliminar);

export default router;
