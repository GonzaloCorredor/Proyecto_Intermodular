import express from 'express';
import * as controlador from '../../controladores/usuarios/autoguardado.js';

const router = express.Router();

router.get('/usuario/:id', controlador.listarDatos);
router.post('/usuario/:id', controlador.crearDato);
router.post('/usuario/:id/desactivar', controlador.desactivar);

router.put('/usuario/:id/datos/:datoId', controlador.editarDato);
router.delete('/usuario/:id/datos/:datoId', controlador.borrarDato);

router.get('/usuario/:id/acompanantes', controlador.listarAcompanantesUsuario);
router.post('/usuario/:id/acompanantes', controlador.crearAcompanante);
router.put('/usuario/:id/acompanantes/:acompananteId', controlador.editarAcompanante);
router.delete('/usuario/:id/acompanantes/:acompananteId', controlador.borrarAcompanante);

export default router;
