import usuarios from './usuarios/usuarios.js';
import autoguardado from './usuarios/autoguardado.js';
import catalogos from './catalogos/catalogos.js';
import busquedas from './catalogos/busquedas.js';
import hoteles from './productos/hoteles.js';
import vuelos from './productos/vuelos.js';
import paquetes from './productos/paquetes.js';
import ofertas from './comercial/ofertas.js';
import proveedores from './comercial/proveedores.js';
import favoritos from './cliente/favoritos.js';
import alertas from './cliente/alertas.js';
import reservas from './cliente/reservas.js';
import puntos from './nebripoints/puntos.js';
import incidencias from './administracion/incidencias.js';
import contenidos from './administracion/contenidos.js';
import admin from './administracion/admin.js';

const rutas = [
    { prefijo: '/usuarios', router: usuarios },
    { prefijo: '/autoguardado', router: autoguardado },
    { prefijo: '/catalogos', router: catalogos },
    { prefijo: '/busquedas', router: busquedas },
    { prefijo: '/hoteles', router: hoteles },
    { prefijo: '/vuelos', router: vuelos },
    { prefijo: '/paquetes', router: paquetes },
    { prefijo: '/ofertas', router: ofertas },
    { prefijo: '/proveedores', router: proveedores },
    { prefijo: '/favoritos', router: favoritos },
    { prefijo: '/alertas', router: alertas },
    { prefijo: '/reservas', router: reservas },
    { prefijo: '/puntos', router: puntos },
    { prefijo: '/incidencias', router: incidencias },
    { prefijo: '/contenidos', router: contenidos },
    { prefijo: '/admin', router: admin }
];

export default rutas;
