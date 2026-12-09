import express from 'express';
import * as controlador from '../../controladores/comercial/proveedores.js';

const router = express.Router();

router.get('/', controlador.listar);
router.post('/', controlador.crear);

router.get('/:id/canales', controlador.canales);
router.get('/:id', controlador.obtenerPorId);
router.put('/:id', controlador.modificar);
router.delete('/:id', controlador.eliminar);

export default router;
