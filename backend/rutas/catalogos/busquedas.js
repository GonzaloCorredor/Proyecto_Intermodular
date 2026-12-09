import express from 'express';
import { obtenerDestinosPopulares } from '../../controladores/catalogos/catalogos.js';

const router = express.Router();

const historialNoDisponible = (req, res) => {
    res.status(501).json({
        error: 'El historial de búsquedas no tiene tabla en el esquema actual.'
    });
};

router.get('/populares', obtenerDestinosPopulares);
router.get('/usuario/:id', historialNoDisponible);
router.delete('/:id', historialNoDisponible);

export default router;
