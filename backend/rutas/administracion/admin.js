import express from 'express';
import * as controlador from '../../controladores/administracion/admin.js';

const router = express.Router();

router.post('/login', controlador.login);
router.get('/resumen', controlador.resumen);

router.get('/incidencias', controlador.incidenciasPendientes);
router.get('/incidencias/:id', controlador.obtenerIncidencia);
router.put('/incidencias/:id', controlador.gestionarIncidencia);

export default router;
