# Nebritravel - Guía paso a paso del backend

Esta guía explica **qué hace la API de Nebritravel y cómo lo hace**, siguiendo el
recorrido de una petición desde que entra por HTTP hasta que se ejecuta una
consulta SQL. Está pensada para alguien que está aprendiendo a construir
controladores y consultas.

La idea central es simple:

```text
Ruta  ->  Controlador  ->  Consulta  ->  Conexión
```

Cada capa tiene una responsabilidad pequeña y clara. Ninguna capa hace el trabajo
de las demás.

---

## 1. Qué es este proyecto

Es una API hecha con **Node.js + Express** y módulos ESM (`import` / `export`).

- No crea ninguna conexión real a la base de datos.
- Guarda las consultas SQL separadas por áreas.
- Valida los datos antes de llegar a la base de datos.
- Traduce los errores a respuestas JSON coherentes.
- Se puede arrancar y probar aunque no exista MySQL.

### Arranque

```bash
cd backend
npm install
npm start
```

Por defecto escucha en:

```text
http://localhost:2001/api
```

Se puede cambiar el puerto con la variable de entorno `PORT`.

Comprobación rápida:

```bash
curl http://localhost:2001/api
```

Respuesta esperada:

```json
{
  "nombre": "Nebritravel API",
  "estado": "ok",
  "base_datos": "sin configurar",
  "rutas": 16
}
```

---

## 2. Las tres capas

### Capa 1: Rutas

Archivos: `backend/rutas/`

Una ruta responde a tres preguntas:

1. ¿Qué método HTTP atiende? (`GET`, `POST`, `PUT`, `DELETE`...)
2. ¿Qué URL escucha?
3. ¿Qué controlador ejecuta?

Ejemplo real de `backend/rutas/productos/hoteles.js`:

```js
import express from 'express';
import * as controlador from '../../controladores/productos/hoteles.js';

const router = express.Router();

router.get('/buscar', controlador.buscar);
router.get('/:id', controlador.obtenerPorId);

export default router;
```

La ruta **no valida datos** ni **escribe SQL**. Solo conecta una URL con una
función.

Todas las rutas se juntan en `backend/rutas/index.js`:

```js
const rutas = [
    { prefijo: '/usuarios', router: usuarios },
    { prefijo: '/hoteles', router: hoteles },
    { prefijo: '/reservas', router: reservas }
];

export default rutas;
```

Luego `server.js` las monta bajo `/api`:

```js
for (const { prefijo, router } of rutas) {
    app.use(`/api${prefijo}`, router);
}
```

Por eso `router.get('/buscar', ...)` dentro del router de hoteles termina siendo:

```text
GET /api/hoteles/buscar
```

### Capa 2: Controladores

Archivos: `backend/controladores/`

Un controlador:

1. Lee `req.body`, `req.query` o `req.params`.
2. Valida y convierte los datos.
3. Llama a una o varias consultas.
4. Decide el código HTTP y el JSON de respuesta.
5. Si algo falla, llama a `next(error)`.

Ejemplo simplificado:

```js
const obtenerPorId = async (req, res, next) => {
    try {
        const hotel_id = entero(req.params.id, 'id');
        const hoteles = await consultar(obtenerHotelPorId, hotel_id);

        if (hoteles.length === 0) {
            throw new HttpError(404, 'Hotel no encontrado.');
        }

        return responder(res, hoteles[0]);
    } catch (error) {
        next(error);
    }
};
```

El controlador **no escribe SQL**. Solo pide datos y responde.

### Capa 3: Consultas

Archivos: `backend/consultas/`

Una consulta:

1. Recibe datos ya validados.
2. Ejecuta SQL con parámetros `?` (nunca concatena valores).
3. Devuelve el resultado mediante un `callback`.

Ejemplo real de `backend/consultas/productos/hoteles.js`:

```js
const obtenerHotelPorId = (hotel_id, callback) => {
    ejecutarConsulta(
        `SELECT h.hotel_id, h.nombre, h.categoria
         FROM HOTEL h
         WHERE h.hotel_id = ?;`,
        [hotel_id],
        callback
    );
};
```

El último parámetro siempre es `callback(error, resultados)`.

---

## 3. El recorrido completo de una petición

Tomemos esta petición:

```text
GET /api/hoteles/buscar?ciudad=Madrid&precioMax=200
```

### Paso 1 - Entra la petición a `server.js`

`server.js` crea la app de Express, activa JSON y CORS, y monta los routers.

### Paso 2 - Express busca la ruta

El prefijo `/api/hoteles` coincide con el router de hoteles.

Dentro de ese router, `/buscar` coincide con:

```js
router.get('/buscar', controlador.buscar);
```

### Paso 3 - Se ejecuta el controlador `buscar`

Archivo: `backend/controladores/productos/hoteles.js`

```js
const buscar = async (req, res, next) => {
    try {
        const p = parametros(req);

        const resultados = await consultar(
            buscarHoteles,
            texto(p.moneda ?? 'EUR', 'moneda', { max: 3 }).toUpperCase(),
            fecha(p.fecha ?? hoy(), 'fecha'),
            texto(p.ciudad ?? p.destino, 'ciudad', { max: 120 }),
            entero(p.categoria ?? 0, 'categoria', { min: 0, max: 5 }),
            numero(p.precioMin ?? p.precio_min ?? 0, 'precioMin', { min: 0 }),
            numero(p.precioMax ?? p.precio_max ?? 1000000, 'precioMax', { min: 0 }),
            entero(p.adultos ?? 1, 'adultos', { min: 1, max: 50 }),
            entero(p.ninos ?? 0, 'ninos', { min: 0, max: 50 })
        );

        return responder(res, resultados);
    } catch (error) {
        next(error);
    }
};
```

Aquí ocurren tres cosas:

1. `parametros(req)` toma `req.query`.
2. Las funciones `texto`, `fecha`, `entero` y `numero` validan y convierten.
3. `consultar(...)` espera la respuesta de la consulta.

Si falta `ciudad`, `texto` lanza un `HttpError(400, ...)` y **no se llega a la
base de datos**.

### Paso 4 - `consultar` convierte callbacks en Promises

Archivo: `backend/controladores/comun/http.js`

```js
const consultar = (funcion, ...args) =>
    new Promise((resolve, reject) => {
        funcion(...args, (error, resultado) => {
            if (error) {
                reject(error);
                return;
            }
            resolve(resultado);
        });
    });
```

Las consultas usan callbacks por tradición de `mysql2`. `consultar` permite
usarlas con `await`, que es más fácil de leer.

### Paso 5 - La consulta arma el SQL

Archivo: `backend/consultas/productos/hoteles.js` (versión resumida)

```js
const buscarHoteles = (moneda, fecha, ciudad, categoria, precioMin, precioMax, adultos, ninos, callback) => {
    ejecutarConsulta(
        `SELECT h.hotel_id, h.nombre, h.categoria, d.nombre AS destino
         FROM HOTEL h
         JOIN DESTINO d ON d.destino_id = h.destino_id
         WHERE d.nombre LIKE CONCAT('%', ?, '%')
           AND h.categoria >= ?;`,
        [ciudad, categoria],
        callback
    );
};
```

Los datos viajan como parámetros `?`. Así se evita la inyección SQL.

### Paso 6 - `ejecutarConsulta` pide una conexión

Archivo: `backend/consultas/comun/consulta.js`

```js
conexion.getConnection((errorConexion, conex) => {
    if (errorConexion) {
        return callback(errorConexion);
    }

    conex.query(sql, parametros, (error, resultados) => {
        conex.release();

        if (error) {
            return callback(error);
        }

        callback(null, resultados);
    });
});
```

### Paso 7 - `conexion.js` responde qué hacer

Archivo: `backend/conexion.js`

Como todavía no hay un pool inyectado, devuelve un error controlado:

```text
code: DB_NOT_CONFIGURED
status: 503
```

No se abre ninguna conexión real.

### Paso 8 - El error sube y se traduce

El error rechaza la Promise, entra al `catch` del controlador, se llama a
`next(error)` y lo atiende `errorMiddleware`:

```js
if (error.code === 'DB_NOT_CONFIGURED') {
    estado = 503;
}
```

Respuesta final:

```json
{
  "error": "La base de datos no está configurada. Inyecta un pool con configurarConexion(pool)."
}
```

Si la validación falla antes, la respuesta es `400`. Si todo funciona y hay
pool, la respuesta es `200` con los datos.

---

## 4. La capa común de los controladores

Archivos: `backend/controladores/comun/`

### `http.js`

Contiene cuatro piezas:

| Función | Para qué sirve |
| --- | --- |
| `HttpError` | Error con código HTTP (`400`, `404`, `409`...) |
| `consultar` | Convierte una consulta con callback en Promise |
| `responder` | Envía JSON con un estado HTTP |
| `errorMiddleware` | Convierte errores en respuestas JSON |

`responder` es simplemente:

```js
const responder = (res, datos, estado = 200) => res.status(estado).json(datos);
```

### `validacion.js`

Valida y convierte datos de entrada. Todas lanzan `HttpError(400, ...)` si algo
está mal.

| Función | Ejemplo |
| --- | --- |
| `texto(valor, nombre, opciones)` | `texto(datos.nombre, 'nombre', { max: 100 })` |
| `entero(valor, nombre, opciones)` | `entero(req.params.id, 'id')` |
| `enteroOpcional(valor, nombre, opciones)` | `enteroOpcional(datos.reserva_id, 'reserva_id')` |
| `numero(valor, nombre, opciones)` | `numero(datos.precio, 'precio', { min: 0 })` |
| `booleano(valor, defecto)` | `booleano(datos.activo, true)` |
| `fecha(valor, nombre, opciones)` | `fecha(datos.fecha, 'fecha')` |
| `hoy()` | Devuelve la fecha actual `YYYY-MM-DD` |
| `cuerpo(req)` | Devuelve `req.body` como objeto seguro |
| `parametros(req)` | Devuelve `req.query` como objeto seguro |

Opciones habituales:

```js
{ obligatorio: false }   // permite null
{ max: 255 }             // longitud máxima de texto
{ min: 0, max: 100 }     // rango numérico
{ defecto: 0 }           // valor por defecto en numero()
```

### `auth.js`

Gestiona sesiones:

1. `crearToken()` genera un UUID.
2. `hashToken(token)` guarda solo el hash SHA-256 en la base de datos.
3. `calcularExpiracion()` suma 7 días.
4. `tokenDePeticion(req)` busca el token en:
   - `Authorization: Bearer <token>`
   - `req.body.token`
   - `req.query.token`
5. `sesionDePeticion(req)` valida el token con la consulta `validarSesion`.

Importante: las rutas actuales **no tienen un middleware de autenticación
global**. Los endpoints que necesitan sesión la leen manualmente. Es una mejora
pendiente, no un comportamiento oculto.

### `password.js`

No guarda contraseñas en texto plano.

1. `hashearPassword(password)` genera una sal aleatoria y un hash `scrypt`.
2. `verificarPassword(password, almacenado)` compara de forma segura con
   `timingSafeEqual`.

Formato guardado:

```text
scrypt$<sal>$<hash>
```

---

## 5. Por qué no hay conexión a la base de datos

Archivo: `backend/conexion.js`

```js
let pool = null;

const configurarConexion = (nuevoPool) => {
    pool = nuevoPool;
};

const hayConexion = () => pool !== null;
```

El objeto `conexion` imita la forma de un pool de MySQL, pero mientras `pool` sea
`null` devuelve `DB_NOT_CONFIGURED`.

Esto permite:

- Arrancar el servidor sin MySQL.
- Probar rutas y validaciones.
- Conectar la base de datos después sin cambiar consultas ni controladores.

Para conectarla más adelante:

```js
import mysql from 'mysql2';
import { configurarConexion } from './conexion.js';

configurarConexion(
    mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    })
);
```

Ese código se importaría al inicio de `server.js` cuando exista la base de datos.

---

## 6. Ejemplo completo: registro de usuario

Petición:

```text
POST /api/usuarios/registro
Content-Type: application/json

{
  "email": "ana@example.com",
  "password": "secreto",
  "nombre": "Ana",
  "apellido": "Paz"
}
```

### Paso 1 - Ruta

```js
router.post('/registro', controlador.registrar);
```

### Paso 2 - Validación

```js
const email = texto(datos.email, 'email', { max: 255 }).toLowerCase();
const nombre = texto(datos.nombre, 'nombre', { max: 100 });
const apellido = texto(datos.apellido, 'apellido', { max: 100 });
const password = texto(datos.password ?? datos.password_hash, 'password', { max: 255 });
```

### Paso 3 - Hash de contraseña

```js
const password_hash = hashearPassword(password);
```

### Paso 4 - Comprobar email duplicado

```js
const existentes = await consultar(existeEmail, email);

if (existentes.length > 0) {
    throw new HttpError(409, 'El email ya está registrado.');
}
```

### Paso 5 - Transacción de registro

`consultar(registrarUsuarioCompleto, ...)` ejecuta tres `INSERT` dentro de una
transacción:

1. `USUARIO`
2. `PREFERENCIAS_USUARIO`
3. `CUENTA_PUNTOS`

Si uno falla, se hace `rollback` y no queda un usuario a medias.

### Paso 6 - Respuesta

```json
{
  "usuario_id": 42,
  "email": "ana@example.com",
  "nombre": "Ana",
  "apellido": "Paz"
}
```

Con estado `201`.

### Login

```text
POST /api/usuarios/login
```

1. Busca el usuario por email.
2. Verifica la contraseña con `verificarPassword`.
3. Si falla, responde `401`.
4. Genera un token y una fecha de expiración.
5. Guarda el **hash** del token en la sesión.
6. Devuelve el token y los datos públicos del usuario (sin `password_hash`).

---

## 7. Ejemplo completo: crear una reserva de hotel

Petición:

```text
POST /api/reservas/hotel
Content-Type: application/json

{
  "usuario_id": 1,
  "hotel_id": 10,
  "fecha_inicio": "2026-07-10",
  "fecha_fin": "2026-07-15",
  "moneda": "EUR",
  "detalles": [
    { "tipo_item": "habitacion", "item_id": 3, "cantidad": 2, "precio_unitario": 80 }
  ]
}
```

### Paso 1 - Ruta

```js
router.post('/hotel', controlador.crearHotel);
```

### Paso 2 - Controlador

`crearHotel` llama a `guardarReserva(req, 'hotel', 'hotel_id')`.

Ese helper:

1. Valida `usuario_id` y `producto_id`.
2. Valida fechas y moneda.
3. Calcula el total si no viene en el body.
4. Inserta la cabecera de la reserva.
5. Inserta cada detalle.
6. Recalcula el total con la consulta `recalcularTotalReserva`.

### Paso 3 - Respuesta

```json
{
  "reserva_id": 7,
  "total": 160,
  "moneda": "EUR"
}
```

Con estado `201`.

---

## 8. Manejo de errores

Todos los controladores terminan así:

```js
} catch (error) {
    next(error);
}
```

`errorMiddleware` decide el estado final:

| Situación | Estado | Significado |
| --- | --- | --- |
| `HttpError(400, ...)` | `400` | Datos inválidos |
| `HttpError(401, ...)` | `401` | Credenciales o sesión inválida |
| `HttpError(403, ...)` | `403` | Sin permisos |
| `HttpError(404, ...)` | `404` | Recurso no encontrado |
| `HttpError(409, ...)` | `409` | Conflicto o duplicado |
| `DB_NOT_CONFIGURED` | `503` | Base de datos sin configurar |
| JSON mal formado | `400` | El body no es JSON válido |
| `ER_DUP_ENTRY` | `409` | Registro duplicado en MySQL |
| `ER_NO_REFERENCED_ROW` | `400` | Referencia inexistente |
| `ER_ROW_IS_REFERENCED` | `409` | No se puede borrar por dependencias |
| Cualquier otro error | `500` | Error interno |

Formato de error:

```json
{
  "error": "Mensaje claro para el cliente."
}
```

---

## 9. Cómo añadir un endpoint nuevo

Supongamos que quieres `GET /api/proveedores/:id/resumen`.

### Paso 1 - Crear la consulta

Archivo: `backend/consultas/comercial/proveedores.js`

```js
const obtenerResumenProveedor = (proveedor_id, callback) => {
    ejecutarConsulta(
        `SELECT p.proveedor_id, p.nombre, COUNT(o.oferta_id) AS total_ofertas
         FROM PROVEEDOR p
         LEFT JOIN OFERTA o ON o.proveedor_id = p.proveedor_id
         WHERE p.proveedor_id = ?
         GROUP BY p.proveedor_id, p.nombre;`,
        [proveedor_id],
        callback
    );
};
```

Añádela al `export` del mismo archivo:

```js
export {
    obtenerResumenProveedor
};
```

### Paso 2 - Crear el controlador

Archivo: `backend/controladores/comercial/proveedores.js`

```js
const resumen = async (req, res, next) => {
    try {
        const filas = await consultar(obtenerResumenProveedor, entero(req.params.id, 'id'));

        if (filas.length === 0) {
            throw new HttpError(404, 'Proveedor no encontrado.');
        }

        return responder(res, filas[0]);
    } catch (error) {
        next(error);
    }
};
```

Añádelo al `export`:

```js
export { listar, obtenerPorId, crear, modificar, eliminar, canales, resumen };
```

### Paso 3 - Crear la ruta

Archivo: `backend/rutas/comercial/proveedores.js`

```js
router.get('/:id/resumen', controlador.resumen);
```

Colócala antes de `router.get('/:id', ...)` para que Express no confunda
`resumen` con un `id`.

### Paso 4 - Probar

```bash
curl http://localhost:2001/api/proveedores/1/resumen
```

Sin pool responderá `503`. Con pool, el estado dependerá del resultado.

---

## 10. Mapa de endpoints

Todos los prefijos se montan bajo `/api`.

### Usuarios

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `POST` | `/usuarios/registro` | Crea usuario, preferencias y cuenta de puntos |
| `POST` | `/usuarios/login` | Verifica credenciales y crea sesión |
| `POST` | `/usuarios/logout` | Cierra la sesión del token |
| `GET` | `/usuarios/sesion` | Devuelve la sesión actual |
| `GET` | `/usuarios/:id` | Perfil del usuario |
| `PUT` | `/usuarios/:id` | Modifica nombre y apellido |
| `DELETE` | `/usuarios/:id` | Baja lógica del usuario |
| `GET` | `/usuarios/:id/preferencias` | Preferencias |
| `PUT` | `/usuarios/:id/preferencias` | Guarda preferencias |

### Autoguardado

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `GET` | `/autoguardado/usuario/:id` | Lista datos guardados |
| `POST` | `/autoguardado/usuario/:id` | Guarda un dato |
| `POST` | `/autoguardado/usuario/:id/desactivar` | Desactiva autoguardado |
| `PUT` | `/autoguardado/usuario/:id/datos/:datoId` | Edita un dato |
| `DELETE` | `/autoguardado/usuario/:id/datos/:datoId` | Borra un dato |
| `GET` | `/autoguardado/usuario/:id/acompanantes` | Lista acompañantes |
| `POST` | `/autoguardado/usuario/:id/acompanantes` | Añade acompañante |
| `PUT` | `/autoguardado/usuario/:id/acompanantes/:acompananteId` | Edita acompañante |
| `DELETE` | `/autoguardado/usuario/:id/acompanantes/:acompananteId` | Borra acompañante |

### Catálogos y búsquedas

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `GET` | `/catalogos/destinos` | Lista destinos |
| `GET` | `/catalogos/destinos/buscar?texto=` | Busca destinos |
| `GET` | `/catalogos/destinos/populares` | Destinos populares |
| `GET` | `/catalogos/aeropuertos` | Lista aeropuertos |
| `GET` | `/catalogos/aerolineas` | Lista aerolíneas |
| `GET` | `/catalogos/servicios` | Lista servicios |
| `GET` | `/catalogos/categorias-paquete` | Categorías de paquete |
| `GET` | `/catalogos/proveedores` | Proveedores activos |
| `GET` | `/busquedas/populares` | Búsquedas populares |
| `GET` | `/busquedas/usuario/:id` | Historial (responde `501`) |
| `DELETE` | `/busquedas/:id` | Borrar historial (responde `501`) |

### Hoteles

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `GET` | `/hoteles` | Lista hoteles con precio |
| `GET` | `/hoteles/ciudades` | Ciudades disponibles |
| `GET` | `/hoteles/buscar` | Busca por ciudad, precio, categoría, personas |
| `GET` | `/hoteles/buscar/servicios` | Busca por servicios |
| `GET` | `/hoteles/:id` | Detalle con servicios, habitaciones y ofertas |
| `GET` | `/hoteles/:id/ofertas` | Ofertas del hotel |
| `POST` | `/hoteles` | Crea hotel |
| `PUT` | `/hoteles/:id` | Modifica hotel |
| `DELETE` | `/hoteles/:id` | Elimina hotel y datos asociados |
| `POST` | `/hoteles/:id/servicios` | Asigna servicio |
| `DELETE` | `/hoteles/:id/servicios/:servicioId` | Quita servicio |
| `POST` | `/hoteles/:id/habitaciones` | Crea habitación |

### Vuelos

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `GET` | `/vuelos` | Lista vuelos |
| `GET` | `/vuelos/buscar?origen=&destino=&fecha=` | Busca vuelos |
| `GET` | `/vuelos/buscar/flexible` | Busca con días de margen |
| `GET` | `/vuelos/comparar` | Compara aerolíneas |
| `GET` | `/vuelos/:id` | Detalle con escalas y ofertas |
| `GET` | `/vuelos/:id/ofertas` | Ofertas del vuelo |
| `POST` | `/vuelos` | Crea vuelo |
| `PUT` | `/vuelos/:id` | Modifica vuelo |
| `DELETE` | `/vuelos/:id` | Elimina vuelo |
| `POST` | `/vuelos/:id/escalas` | Añade escala |

### Paquetes

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `GET` | `/paquetes` | Busca paquetes |
| `GET` | `/paquetes/:id` | Detalle con hoteles, vuelos, actividades y desglose |
| `POST` | `/paquetes` | Crea paquete |
| `PUT` | `/paquetes/:id` | Edita paquete |
| `PUT` | `/paquetes/:id/estado` | Activa o desactiva |
| `DELETE` | `/paquetes/:id` | Desactiva paquete |
| `GET` | `/paquetes/destinos/:destinoId/actividades` | Actividades del destino |
| `POST` | `/paquetes/:id/hoteles` | Añade hotel al paquete |
| `DELETE` | `/paquetes/:id/hoteles/:hotelId` | Quita hotel |
| `POST` | `/paquetes/:id/vuelos` | Añade vuelo |
| `DELETE` | `/paquetes/:id/vuelos/:vueloId` | Quita vuelo |
| `POST` | `/paquetes/:id/actividades` | Añade actividad |
| `DELETE` | `/paquetes/:id/actividades/:actividadId` | Quita actividad |

### Comercial

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `GET` | `/ofertas/producto/:tipo/:productoId` | Ofertas de un producto |
| `POST` | `/ofertas` | Crea oferta y precio histórico |
| `GET` | `/ofertas/:id/historial` | Historial de precios |
| `PUT` | `/ofertas/:id` | Actualiza precio |
| `PUT` | `/ofertas/:id/disponibilidad` | Actualiza disponibilidad |
| `DELETE` | `/ofertas/:id` | Finaliza oferta (borrado lógico) |
| `GET` | `/proveedores` | Lista proveedores |
| `POST` | `/proveedores` | Crea proveedor |
| `GET` | `/proveedores/:id` | Detalle del proveedor |
| `GET` | `/proveedores/:id/canales` | Canales del proveedor |
| `PUT` | `/proveedores/:id` | Modifica proveedor |
| `DELETE` | `/proveedores/:id` | Desactiva proveedor |

### Cliente

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `GET` | `/favoritos/usuario/:id` | Favoritos de hoteles, vuelos y paquetes |
| `POST` | `/favoritos/hotel` | Añade hotel favorito |
| `POST` | `/favoritos/vuelo` | Añade vuelo favorito |
| `POST` | `/favoritos/paquete` | Añade paquete favorito |
| `DELETE` | `/favoritos/:id` | Borra favorito con `usuario_id` |
| `DELETE` | `/favoritos/usuario/:usuarioId/:id` | Borra favorito por usuario |
| `GET` | `/alertas/disparadas` | Alertas ya disparadas |
| `GET` | `/alertas/usuario/:id` | Alertas del usuario |
| `POST` | `/alertas/hotel`, `/alertas/vuelo`, `/alertas/paquete` | Crea alerta de precio |
| `POST` | `/alertas/:id/notificada` | Marca alerta como notificada |
| `PUT` | `/alertas/:id` | Desactiva alerta |
| `DELETE` | `/alertas/:id` | Elimina alerta |
| `GET` | `/reservas/usuario/:id` | Reservas del usuario |
| `POST` | `/reservas/hotel`, `/reservas/vuelo`, `/reservas/paquete` | Crea reserva |
| `GET` | `/reservas/:id` | Detalle con líneas y pagos |
| `DELETE` | `/reservas/:id` | Cancela reserva |
| `GET` | `/reservas/:id/pagos` | Pagos de la reserva |
| `POST` | `/reservas/:id/pagos` | Inicia pago |
| `POST` | `/reservas/:id/pagos/confirmar` | Confirma pago |
| `POST` | `/reservas/:id/pagos/fallido` | Registra pago fallido |
| `GET` | `/puntos/usuario/:id/saldo` | Saldo de puntos |
| `GET` | `/puntos/usuario/:id/movimientos` | Movimientos |
| `POST` | `/puntos/usuario/:id/calcular` | Calcula puntos de una compra |
| `POST` | `/puntos/usuario/:id/canjear` | Canjea puntos |
| `GET` | `/puntos/reglas` | Reglas de puntos |
| `POST` | `/puntos/reglas` | Crea regla |
| `PUT` | `/puntos/reglas/:id` | Modifica regla |
| `GET` | `/puntos/admin/movimientos` | Movimientos globales |
| `GET` | `/puntos/admin/auditoria` | Audita saldos |
| `POST` | `/puntos/admin/caducidad` | Caduca puntos vencidos |

### Administración

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `POST` | `/admin/login` | Login de administrador |
| `GET` | `/admin/resumen` | Resumen del panel |
| `GET` | `/admin/incidencias` | Incidencias pendientes |
| `GET` | `/admin/incidencias/:id` | Detalle de incidencia |
| `PUT` | `/admin/incidencias/:id` | Gestiona incidencia |
| `GET` | `/incidencias/usuario/:id` | Incidencias del usuario |
| `POST` | `/incidencias` | Crea incidencia |
| `GET` | `/contenidos` | Contenidos publicados |
| `GET` | `/contenidos/admin` | Todos los contenidos |
| `POST` | `/contenidos` | Crea contenido |
| `PUT` | `/contenidos/:id` | Modifica contenido |
| `PUT` | `/contenidos/:id/publicar` | Publica contenido |
| `PUT` | `/contenidos/:id/despublicar` | Despublica contenido |
| `DELETE` | `/contenidos/:id` | Elimina contenido |

---

## 11. Estructura de archivos

```text
backend/
├── conexion.js                 Gateway del pool (sin conexión real)
├── server.js                   App Express
├── package.json                type: module, scripts y dependencias
├── consultas/                  SQL por áreas
│   ├── comun/
│   │   └── consulta.js         ejecutarConsulta, ejecutarTransaccion, aJSON
│   ├── usuarios/
│   ├── catalogos/
│   ├── productos/
│   ├── comercial/
│   ├── cliente/
│   └── administracion/
├── controladores/
│   ├── comun/
│   │   ├── http.js             consultar, responder, HttpError, errorMiddleware
│   │   ├── validacion.js       texto, entero, numero, fecha...
│   │   ├── auth.js             tokens y sesiones
│   │   └── password.js         scrypt
│   ├── usuarios/
│   ├── catalogos/
│   ├── productos/
│   ├── comercial/
│   ├── cliente/
│   └── administracion/
└── rutas/
    ├── index.js                Lista de prefijos y routers
    ├── usuarios/
    ├── catalogos/
    ├── productos/
    ├── comercial/
    ├── cliente/
    └── administracion/
```

---

## 12. Convenciones del código

- No se usan comentarios dentro del código.
- Se usa ESM: `import` y `export`.
- Cada controlador es `async (req, res, next)` con `try/catch`.
- Cada consulta recibe el `callback` como último parámetro.
- Los valores SQL siempre van con `?`, nunca concatenados.
- Las columnas JSON se serializan con `aJSON`.
- Los borrados de proveedor, paquete y oferta son lógicos.
- El historial de búsquedas no existe en el esquema: responde `501`.
- Sin pool, todo endpoint de datos responde `503`.

---

## 13. Resumen mental

Si te aprendes este recorrido, puedes leer cualquier endpoint del proyecto:

```text
1. Busca la URL en backend/rutas/
2. Mira qué controlador llama
3. Lee el controlador para saber qué valida y qué consulta usa
4. Abre la consulta en backend/consultas/ para ver el SQL
5. Si falla, revisa errorMiddleware y el código de error
```

Ese es todo el flujo: **ruta -> controlador -> consulta -> conexión -> respuesta**.

---

## 14. Las carpetas atomizadas, una por una

Para cada carpeta se muestra **un solo archivo representativo**. Con ese archivo
se entiende para qué sirve toda la carpeta y cómo se conecta con las demás.

### Bloque A: `backend/consultas/`

Carpeta madre de todo el SQL. Ninguna de sus funciones crea una conexión: solo
reciben datos, ejecutan SQL y devuelven resultados por `callback`. Cada
subcarpeta tiene un `index.js` que reúne sus exportaciones.

#### `consultas/comun/` -> `consulta.js`

Es la herramienta que usan todas las demás consultas.

```js
const ejecutarConsulta = (sql, parametros, callback) => {
    conexion.getConnection((errorConexion, conex) => {
        if (errorConexion) {
            return callback(errorConexion);
        }

        conex.query(sql, parametros, (error, resultados) => {
            conex.release();
            if (error) return callback(error);
            callback(null, resultados);
        });
    });
};
```

Qué hace: pide una conexión al gateway, ejecuta el SQL con parámetros, libera la
conexión y devuelve el resultado. También exporta `ejecutarTransaccion` (para
varias sentencias) y `aJSON` (para columnas JSON).

#### `consultas/usuarios/` -> `usuarios.js`

Gestiona cuentas, sesiones, preferencias y puntos del usuario.

```js
const registrarUsuarioCompleto = (email, password_hash, nombre, apellido, callback) => {
    ejecutarTransaccion(
        [
            { sql: 'INSERT INTO USUARIO ...', parametros: [...] },
            { sql: 'INSERT INTO PREFERENCIAS_USUARIO ...', parametros: [] },
            { sql: 'INSERT INTO CUENTA_PUNTOS ...', parametros: [] }
        ],
        callback
    );
};
```

Qué hace: agrupa tres inserciones en una transacción. Si falla una, se hace
`rollback` y no queda un usuario incompleto.

#### `consultas/catalogos/` -> `catalogos.js`

Datos de solo lectura que alimentan formularios y filtros.

```js
const listarDestinos = (callback) => {
    ejecutarConsulta(
        `SELECT destino_id, nombre, pais, region
         FROM DESTINO
         ORDER BY nombre;`,
        callback
    );
};
```

Qué hace: lista destinos, aeropuertos, aerolíneas, servicios, categorías y
proveedores activos. No modifica nada.

#### `consultas/productos/` -> `hoteles.js`

Todo lo relacionado con hoteles, vuelos y paquetes.

```js
const buscarHoteles = (moneda, fecha, ciudad, categoria, precioMin, precioMax, adultos, ninos, callback) => {
    ejecutarConsulta(
        `SELECT h.hotel_id, h.nombre, h.categoria
         FROM HOTEL h
         JOIN DESTINO d ON d.destino_id = h.destino_id
         WHERE d.nombre LIKE CONCAT('%', ?, '%') AND h.categoria >= ?;`,
        [ciudad, categoria],
        callback
    );
};
```

Qué hace: recibe filtros ya validados por el controlador, construye el `SELECT`
con `?` y devuelve los hoteles que cumplen los filtros.

#### `consultas/comercial/` -> `ofertas.js`

Precios, ofertas y proveedores.

```js
const crearOferta = (proveedor_id, tipo_producto, producto_id, moneda, precio_actual, callback) => {
    ejecutarTransaccion(
        [
            { sql: 'INSERT INTO OFERTA ...', parametros: [proveedor_id, tipo_producto, ...] },
            { sql: 'INSERT INTO PRECIO_HISTORICO ...', parametros: [precio_actual] }
        ],
        callback
    );
};
```

Qué hace: guarda la oferta y su primer precio histórico juntos. Así el histórico
siempre queda sincronizado con la oferta.

#### `consultas/cliente/` -> `reservas.js`

Reservas, pagos, favoritos, alertas y puntos.

```js
const recalcularTotalReserva = (reserva_id, callback) => {
    ejecutarConsulta(
        `UPDATE RESERVA r
         SET r.total = (SELECT COALESCE(SUM(d.cantidad * d.precio_unitario), 0)
                        FROM DETALLE_RESERVA d WHERE d.reserva_id = r.reserva_id)
         WHERE r.reserva_id = ?;`,
        [reserva_id],
        callback
    );
};
```

Qué hace: recalcula el total de una reserva sumando sus líneas. Es la forma de
evitar que el total enviado por el cliente quede desincronizado.

#### `consultas/administracion/` -> `admin.js`

Panel de administración, contenidos e incidencias.

```js
const obtenerResumenPanel = (callback) => {
    ejecutarConsulta(
        `SELECT
           (SELECT COUNT(*) FROM USUARIO WHERE estado = 'activo') AS usuarios,
           (SELECT COUNT(*) FROM RESERVA WHERE estado = 'confirmada') AS reservas_confirmadas
         ...`,
        callback
    );
};
```

Qué hace: devuelve varios contadores en una sola fila usando subconsultas, en vez
de lanzar muchas consultas separadas.

### Bloque B: `backend/controladores/`

Carpeta madre de la lógica de petición. Ningún controlador escribe SQL: valida,
llama a consultas y responde JSON.

#### `controladores/comun/` -> `http.js`

Las piezas que todos los controladores reutilizan.

```js
const consultar = (funcion, ...args) =>
    new Promise((resolve, reject) => {
        funcion(...args, (error, resultado) => {
            if (error) return reject(error);
            resolve(resultado);
        });
    });
```

Qué hace: convierte una consulta de callback en Promise. También exporta
`responder`, `HttpError` y `errorMiddleware`. Aquí reside la traducción de
errores de MySQL a códigos HTTP.

#### `controladores/usuarios/` -> `usuarios.js`

Registro, login, logout, sesión, perfil y preferencias.

```js
const registrar = async (req, res, next) => {
    try {
        const email = texto(cuerpo(req).email, 'email', { max: 255 }).toLowerCase();
        ...
        await consultar(registrarUsuarioCompleto, email, password_hash, nombre, apellido);
        return responder(res, { usuario_id: resultados[0].insertId }, 201);
    } catch (error) {
        next(error);
    }
};
```

Qué hace: valida, comprueba email duplicado, llama a la transacción de registro y
responde `201`. Si algo falla, lo deja llegar al middleware de errores.

#### `controladores/catalogos/` -> `catalogos.js`

Controladores de lectura de catálogos.

```js
const buscar = async (req, res, next) => {
    try {
        const p = parametros(req);
        const termino = texto(p.texto ?? p.q, 'texto', { max: 120 });
        return responder(res, await consultar(buscarDestinos, termino));
    } catch (error) {
        next(error);
    }
};
```

Qué hace: acepta `?texto=` o `?q=`, valida que exista y devuelve los destinos
encontrados. Es el patrón más corto de todo el proyecto.

#### `controladores/productos/` -> `hoteles.js`

Controladores de hoteles, vuelos y paquetes.

```js
const [servicios, habitaciones, ofertas] = await Promise.all([
    consultar(listarServiciosHotel, hotel_id),
    consultar(listarHabitacionesHotel, hotel_id),
    consultar(listarOfertasProducto, 'hotel', hotel_id)
]);
```

Qué hace: cuando un detalle necesita varias consultas independientes, las lanza
en paralelo con `Promise.all` y arma un solo JSON con el resultado.

#### `controladores/comercial/` -> `ofertas.js`

Controladores de ofertas y proveedores.

```js
const listarPorProducto = async (req, res, next) => {
    try {
        const tipo = texto(req.params.tipo, 'tipo', { max: 20 }).toLowerCase();
        const producto_id = entero(req.params.productoId, 'productoId');
        return responder(res, await consultar(listarOfertasProducto, tipo, producto_id));
    } catch (error) {
        next(error);
    }
};
```

Qué hace: toma el tipo y el id de la URL, los valida y pide las ofertas vigentes
de ese producto.

#### `controladores/cliente/` -> `reservas.js`

Controladores de reservas, pagos, favoritos, alertas y puntos.

```js
if (detalles.length > 0) {
    for (const detalle of detalles) {
        await consultar(anadirDetalleReserva, reserva_id, ...);
    }
    await consultar(recalcularTotalReserva, reserva_id);
}
```

Qué hace: después de crear la reserva, inserta cada línea y luego recalcula el
total. Muestra cómo un controlador orquesta varias consultas en orden.

#### `controladores/administracion/` -> `admin.js`

Login del administrador, resumen y delegación de incidencias.

```js
if (!usuario.administrador_id) {
    throw new HttpError(403, 'El usuario no tiene permisos de administración.');
}
```

Qué hace: comprueba el permiso antes de emitir un token de administrador y
reutiliza los controladores de incidencias del mismo área.

### Bloque C: `backend/rutas/`

Carpeta madre del enrutado. Solo decide qué controlador se ejecuta para cada URL.

#### `rutas/index.js` (archivo principal de la carpeta)

Define los prefijos que `server.js` monta bajo `/api`.

```js
const rutas = [
    { prefijo: '/usuarios', router: usuarios },
    { prefijo: '/hoteles', router: hoteles },
    { prefijo: '/reservas', router: reservas }
];
```

Qué hace: mantiene en un solo lugar los 16 routers. Si se añade un área nueva, se
registra aquí.

#### `rutas/usuarios/` -> `usuarios.js`

```js
router.post('/registro', controlador.registrar);
router.post('/login', controlador.iniciarSesion);
router.get('/:id', controlador.obtenerUsuario);
```

Qué hace: enlaza registro, login, sesión, perfil y preferencias con sus
controladores.

#### `rutas/catalogos/` -> `catalogos.js`

```js
router.get('/destinos', controlador.obtenerDestinos);
router.get('/destinos/buscar', controlador.buscar);
router.get('/aeropuertos', controlador.obtenerAeropuertos);
```

Qué hace: expone las listas de solo lectura. En la misma carpeta está
`busquedas.js`, que responde `501` porque no hay tabla de historial.

#### `rutas/productos/` -> `hoteles.js`

```js
router.get('/buscar', controlador.buscar);
router.post('/:id/habitaciones', controlador.crearHabitacionHotel);
router.get('/:id', controlador.obtenerPorId);
```

Qué hace: muestra el orden correcto de las rutas: las específicas (`/buscar`)
antes que la genérica (`/:id`), para que Express no confunda un texto con un id.

#### `rutas/comercial/` -> `ofertas.js`

```js
router.get('/producto/:tipo/:productoId', controlador.listarPorProducto);
router.get('/:id/historial', controlador.historial);
router.put('/:id/disponibilidad', controlador.actualizarDisponibilidad);
```

Qué hace: expone ofertas por producto, historial de precios y actualizaciones.

#### `rutas/cliente/` -> `reservas.js`

```js
router.get('/usuario/:id', controlador.listarUsuario);
router.post('/hotel', controlador.crearHotel);
router.get('/:id', controlador.obtener);
router.delete('/:id', controlador.cancelar);
```

Qué hace: separa la creación por tipo de producto (`hotel`, `vuelo`, `paquete`)
y agrupa los pagos bajo `/:id/pagos`.

#### `rutas/administracion/` -> `admin.js`

```js
router.post('/login', controlador.login);
router.get('/resumen', controlador.resumen);
router.get('/incidencias/:id', controlador.obtenerIncidencia);
```

Qué hace: expone el panel, el login con permisos y la gestión de incidencias.

### Fuera de esas tres capas

| Carpeta o archivo | Papel |
| --- | --- |
| `BD_y_Querys/` | Scripts SQL, diagrama y pdf originales del proyecto. No los ejecuta el backend. |
| `backend/conexion.js` | Gateway del pool. Sin conexión real; devuelve `DB_NOT_CONFIGURED`. |
| `backend/server.js` | Crea Express, monta los routers y coloca el middleware de errores. |
| `backend/package.json` | Define ESM (`type: module`), dependencias y scripts. |

### Patrón que se repite en todas las carpetas

```text
rutas/<area>/          una línea por endpoint
controladores/<area>/  una función por endpoint
consultas/<area>/      una función SQL por operación
<area>/index.js        reúne las exportaciones del área
```

Con un archivo por carpeta ya se puede seguir cualquier endpoint: se busca la
URL en `rutas`, se abre el controlador que llama y se termina en la consulta SQL.






Conexion


const crearErrorSinConfigurar = () => {
    const error = new Error(
        'La base de datos no está configurada. Inyecta un pool con configurarConexion(pool).'
    );
    error.code = 'DB_NOT_CONFIGURED';
    error.status = 503;
    return error;
};

let pool = null;

const configurarConexion = (nuevoPool) => {
    pool = nuevoPool;
};

const hayConexion = () => pool !== null;

const conexion = {
    getConnection(callback) {
        if (!pool) {
            return callback(crearErrorSinConfigurar());
        }
        return pool.getConnection(callback);
    },

    query(...argumentos) {
        if (!pool) {
            const callback = argumentos[argumentos.length - 1];
            const error = crearErrorSinConfigurar();
            if (typeof callback === 'function') {
                return callback(error);
            }
            throw error;
        }
        return pool.query(...argumentos);
    }
};

export { configurarConexion, hayConexion };
export default conexion;
