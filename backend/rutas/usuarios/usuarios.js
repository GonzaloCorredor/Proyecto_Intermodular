import express from 'express';
import * as controlador from '../../controladores/usuarios/usuarios.js';

const router = express.Router();

router.post('/registro', controlador.registrar);
router.post('/login', controlador.iniciarSesion);
router.post('/logout', controlador.cerrarSesionActual);

router.get('/sesion', controlador.obtenerSesion);

router.get('/:id/preferencias', controlador.obtenerPreferencias);
router.put('/:id/preferencias', controlador.guardarPreferenciasUsuario);

router.get('/:id', controlador.obtenerUsuario);
router.put('/:id', controlador.modificar);
router.delete('/:id', controlador.darDeBaja);

export default router;
