import express from 'express';
import * as controlador from '../../controladores/catalogos/catalogos.js';

const router = express.Router();

router.get('/', controlador.obtenerDestinos);
router.get('/destinos', controlador.obtenerDestinos);
router.get('/destinos/buscar', controlador.buscar);
router.get('/destinos/populares', controlador.obtenerDestinosPopulares);

router.get('/aeropuertos', controlador.obtenerAeropuertos);
router.get('/aerolineas', controlador.obtenerAerolineas);
router.get('/servicios', controlador.obtenerServicios);
router.get('/categorias-paquete', controlador.obtenerCategoriasPaquete);
router.get('/proveedores', controlador.obtenerProveedoresActivos);

export default router;
