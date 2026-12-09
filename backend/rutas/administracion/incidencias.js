import express from 'express';
import * as controlador from '../../controladores/administracion/incidencias.js';

const router = express.Router();

router.get('/usuario/:id', controlador.listarUsuario);
router.post('/', controlador.crear);

export default router;
