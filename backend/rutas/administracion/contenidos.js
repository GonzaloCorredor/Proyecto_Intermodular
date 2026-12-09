import express from 'express';
import * as controlador from '../../controladores/administracion/contenidos.js';

const router = express.Router();

router.get('/', controlador.publicados);
router.get('/admin', controlador.listarAdmin);
router.post('/', controlador.crear);

router.put('/:id/publicar', controlador.publicar);
router.put('/:id/despublicar', controlador.despublicar);
router.put('/:id', controlador.modificar);
router.delete('/:id', controlador.eliminar);

export default router;
