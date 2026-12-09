
/* 1. Creacion de base de datos */

CREATE DATABASE IF NOT EXISTS buscador_viajes
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE buscador_viajes;


/* 2. Usuarios, cuenta y autoguardado */

CREATE TABLE USUARIO (
    usuario_id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(20) NOT NULL DEFAULT 'activo',

    CONSTRAINT uq_usuario_email UNIQUE (email)
);

CREATE TABLE PREFERENCIAS_USUARIO (
    usuario_id INT PRIMARY KEY,
    idioma VARCHAR(10) NOT NULL DEFAULT 'es',
    moneda CHAR(3) NOT NULL DEFAULT 'EUR',
    accesibilidad JSON,
    consentimiento_autoguardado BOOLEAN NOT NULL DEFAULT FALSE,
    actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_pref_usuario FOREIGN KEY (usuario_id)
        REFERENCES USUARIO(usuario_id) ON DELETE CASCADE
);

CREATE TABLE SESION (
    sesion_id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    iniciada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expira_en DATETIME NOT NULL,
    cerrada_en DATETIME,
    ip_hash VARCHAR(255),

    CONSTRAINT fk_sesion_usuario FOREIGN KEY (usuario_id)
        REFERENCES USUARIO(usuario_id) ON DELETE CASCADE
);

CREATE TABLE ACOMPANANTE_HABITUAL (
    acompanante_id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    documento_ref VARCHAR(255),
    fecha_nacimiento DATE,

    CONSTRAINT fk_acomp_usuario FOREIGN KEY (usuario_id)
        REFERENCES USUARIO(usuario_id) ON DELETE CASCADE
);

CREATE TABLE DATOS_AUTOGUARDADOS (
    dato_id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    tipo_dato VARCHAR(30) NOT NULL,
    valor_cifrado TEXT NOT NULL,
    consentido BOOLEAN NOT NULL DEFAULT FALSE,
    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_datos_usuario FOREIGN KEY (usuario_id)
        REFERENCES USUARIO(usuario_id) ON DELETE CASCADE
);

CREATE TABLE FAVORITO (
    favorito_id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    tipo_objetivo VARCHAR(20) NOT NULL,  
    objetivo_id INT NOT NULL,
    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_fav_usuario FOREIGN KEY (usuario_id)
        REFERENCES USUARIO(usuario_id) ON DELETE CASCADE,
    CONSTRAINT uq_favorito UNIQUE (usuario_id, tipo_objetivo, objetivo_id)
);

CREATE TABLE ALERTA_PRECIO (
    alerta_id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    tipo_producto VARCHAR(20) NOT NULL,   
    producto_id INT NOT NULL,
    precio_objetivo DECIMAL(12,2) NOT NULL,
    moneda CHAR(3) NOT NULL DEFAULT 'EUR',
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    ultima_notificacion DATETIME,

    CONSTRAINT fk_alerta_usuario FOREIGN KEY (usuario_id)
        REFERENCES USUARIO(usuario_id) ON DELETE CASCADE
);


/* 3. Administracion */

CREATE TABLE ADMINISTRADOR (
    administrador_id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    rol VARCHAR(30) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,

    CONSTRAINT uq_admin_usuario UNIQUE (usuario_id),
    CONSTRAINT fk_admin_usuario FOREIGN KEY (usuario_id)
        REFERENCES USUARIO(usuario_id)
);

CREATE TABLE CONTENIDO (
    contenido_id INT AUTO_INCREMENT PRIMARY KEY,
    administrador_id INT NOT NULL,
    tipo VARCHAR(30) NOT NULL,
    titulo VARCHAR(180) NOT NULL,
    cuerpo TEXT NOT NULL,
    publicado_en DATETIME,
    estado VARCHAR(20) NOT NULL DEFAULT 'borrador',

    CONSTRAINT fk_contenido_admin FOREIGN KEY (administrador_id)
        REFERENCES ADMINISTRADOR(administrador_id)
);


/* 4. Destinos y proveedores */

CREATE TABLE DESTINO (
    destino_id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    pais VARCHAR(100) NOT NULL,
    region VARCHAR(100),
    latitud DECIMAL(9,6),
    longitud DECIMAL(9,6)
);

CREATE TABLE PROVEEDOR (
    proveedor_id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    tipo VARCHAR(30) NOT NULL,
    api_ref VARCHAR(255),
    activo BOOLEAN NOT NULL DEFAULT TRUE,

    CONSTRAINT uq_proveedor_api_ref UNIQUE (api_ref)
);


/* 5. Vuelos */

CREATE TABLE AEROLINEA (
    aerolinea_id INT AUTO_INCREMENT PRIMARY KEY,
    proveedor_id INT NOT NULL,
    codigo_iata CHAR(2) NOT NULL,
    nombre VARCHAR(150) NOT NULL,

    CONSTRAINT uq_aerolinea_iata UNIQUE (codigo_iata),
    CONSTRAINT fk_aerolinea_proveedor FOREIGN KEY (proveedor_id)
        REFERENCES PROVEEDOR(proveedor_id)
);

CREATE TABLE AEROPUERTO (
    aeropuerto_id INT AUTO_INCREMENT PRIMARY KEY,
    destino_id INT NOT NULL,
    codigo_iata CHAR(3) NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    zona_horaria VARCHAR(50) NOT NULL,

    CONSTRAINT uq_aeropuerto_iata UNIQUE (codigo_iata),
    CONSTRAINT fk_aeropuerto_destino FOREIGN KEY (destino_id)
        REFERENCES DESTINO(destino_id)
);

CREATE TABLE VUELO (
    vuelo_id INT AUTO_INCREMENT PRIMARY KEY,
    proveedor_id INT NOT NULL,
    aerolinea_id INT NOT NULL,
    origen_id INT NOT NULL,
    destino_id INT NOT NULL,
    numero_vuelo VARCHAR(20) NOT NULL,
    tipo_trayecto VARCHAR(20) NOT NULL,

    CONSTRAINT fk_vuelo_proveedor FOREIGN KEY (proveedor_id)
        REFERENCES PROVEEDOR(proveedor_id),
    CONSTRAINT fk_vuelo_aerolinea FOREIGN KEY (aerolinea_id)
        REFERENCES AEROLINEA(aerolinea_id),
    CONSTRAINT fk_vuelo_origen FOREIGN KEY (origen_id)
        REFERENCES AEROPUERTO(aeropuerto_id),
    CONSTRAINT fk_vuelo_destino FOREIGN KEY (destino_id)
        REFERENCES AEROPUERTO(aeropuerto_id)
);

CREATE TABLE ESCALA (
    escala_id INT AUTO_INCREMENT PRIMARY KEY,
    vuelo_id INT NOT NULL,
    aeropuerto_id INT NOT NULL,
    orden TINYINT NOT NULL,
    llegada DATETIME NOT NULL,
    salida DATETIME NOT NULL,

    CONSTRAINT fk_escala_vuelo FOREIGN KEY (vuelo_id)
        REFERENCES VUELO(vuelo_id) ON DELETE CASCADE,
    CONSTRAINT fk_escala_aeropuerto FOREIGN KEY (aeropuerto_id)
        REFERENCES AEROPUERTO(aeropuerto_id)
);


/* 6. Hoteles y servicios */

CREATE TABLE HOTEL (
    hotel_id INT AUTO_INCREMENT PRIMARY KEY,
    proveedor_id INT NOT NULL,
    destino_id INT NOT NULL,
    nombre VARCHAR(180) NOT NULL,
    categoria TINYINT NOT NULL,
    direccion VARCHAR(255) NOT NULL,
    descripcion TEXT,

    CONSTRAINT fk_hotel_proveedor FOREIGN KEY (proveedor_id)
        REFERENCES PROVEEDOR(proveedor_id),
    CONSTRAINT fk_hotel_destino FOREIGN KEY (destino_id)
        REFERENCES DESTINO(destino_id)
);

CREATE TABLE HABITACION (
    habitacion_id INT AUTO_INCREMENT PRIMARY KEY,
    hotel_id INT NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    capacidad_adultos TINYINT NOT NULL,
    capacidad_ninos TINYINT NOT NULL DEFAULT 0,
    caracteristicas JSON,

    CONSTRAINT fk_habitacion_hotel FOREIGN KEY (hotel_id)
        REFERENCES HOTEL(hotel_id) ON DELETE CASCADE
);

CREATE TABLE SERVICIO (
    servicio_id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion VARCHAR(255),

    CONSTRAINT uq_servicio_nombre UNIQUE (nombre)
);

CREATE TABLE HOTEL_SERVICIO (
    hotel_id INT NOT NULL,
    servicio_id INT NOT NULL,
    incluido BOOLEAN NOT NULL DEFAULT TRUE,
    detalle VARCHAR(255),

    PRIMARY KEY (hotel_id, servicio_id),
    CONSTRAINT fk_hs_hotel FOREIGN KEY (hotel_id)
        REFERENCES HOTEL(hotel_id) ON DELETE CASCADE,
    CONSTRAINT fk_hs_servicio FOREIGN KEY (servicio_id)
        REFERENCES SERVICIO(servicio_id) ON DELETE CASCADE
);


/* 7. Actividades y paquetes */

CREATE TABLE ACTIVIDAD (
    actividad_id INT AUTO_INCREMENT PRIMARY KEY,
    proveedor_id INT NOT NULL,
    destino_id INT NOT NULL,
    nombre VARCHAR(180) NOT NULL,
    edad_minima TINYINT,
    duracion_min INT,

    CONSTRAINT fk_actividad_proveedor FOREIGN KEY (proveedor_id)
        REFERENCES PROVEEDOR(proveedor_id),
    CONSTRAINT fk_actividad_destino FOREIGN KEY (destino_id)
        REFERENCES DESTINO(destino_id)
);

CREATE TABLE CATEGORIA_PAQUETE (
    categoria_id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(30) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    solo_adultos BOOLEAN NOT NULL DEFAULT FALSE,

    CONSTRAINT uq_categoria_codigo UNIQUE (codigo)
);

CREATE TABLE PAQUETE (
    paquete_id INT AUTO_INCREMENT PRIMARY KEY,
    proveedor_id INT NOT NULL,
    categoria_id INT NOT NULL,
    destino_id INT NOT NULL,
    nombre VARCHAR(180) NOT NULL,
    descripcion TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE,

    CONSTRAINT fk_paquete_proveedor FOREIGN KEY (proveedor_id)
        REFERENCES PROVEEDOR(proveedor_id),
    CONSTRAINT fk_paquete_categoria FOREIGN KEY (categoria_id)
        REFERENCES CATEGORIA_PAQUETE(categoria_id),
    CONSTRAINT fk_paquete_destino FOREIGN KEY (destino_id)
        REFERENCES DESTINO(destino_id)
);

CREATE TABLE PAQUETE_HOTEL (
    paquete_id INT NOT NULL,
    hotel_id INT NOT NULL,
    noches TINYINT NOT NULL,
    regimen VARCHAR(30) NOT NULL,

    PRIMARY KEY (paquete_id, hotel_id),
    CONSTRAINT fk_ph_paquete FOREIGN KEY (paquete_id)
        REFERENCES PAQUETE(paquete_id) ON DELETE CASCADE,
    CONSTRAINT fk_ph_hotel FOREIGN KEY (hotel_id)
        REFERENCES HOTEL(hotel_id)
);

CREATE TABLE PAQUETE_VUELO (
    paquete_id INT NOT NULL,
    vuelo_id INT NOT NULL,
    sentido VARCHAR(20) NOT NULL,         

    PRIMARY KEY (paquete_id, vuelo_id),
    CONSTRAINT fk_pv_paquete FOREIGN KEY (paquete_id)
        REFERENCES PAQUETE(paquete_id) ON DELETE CASCADE,
    CONSTRAINT fk_pv_vuelo FOREIGN KEY (vuelo_id)
        REFERENCES VUELO(vuelo_id)
);

CREATE TABLE PAQUETE_ACTIVIDAD (
    paquete_id INT NOT NULL,
    actividad_id INT NOT NULL,
    orden TINYINT NOT NULL,
    incluida BOOLEAN NOT NULL DEFAULT TRUE,

    PRIMARY KEY (paquete_id, actividad_id),
    CONSTRAINT fk_pa_paquete FOREIGN KEY (paquete_id)
        REFERENCES PAQUETE(paquete_id) ON DELETE CASCADE,
    CONSTRAINT fk_pa_actividad FOREIGN KEY (actividad_id)
        REFERENCES ACTIVIDAD(actividad_id)
);


/* 8. Ofertas y precio historico */

CREATE TABLE OFERTA (
    oferta_id INT AUTO_INCREMENT PRIMARY KEY,
    proveedor_id INT NOT NULL,
    tipo_producto VARCHAR(20) NOT NULL, 
    producto_id INT NOT NULL,
    moneda CHAR(3) NOT NULL DEFAULT 'EUR',
    precio_actual DECIMAL(12,2) NOT NULL,
    disponibilidad INT NOT NULL,
    condiciones JSON,
    vigente_desde DATETIME NOT NULL,
    vigente_hasta DATETIME,
);

CREATE TABLE PRECIO_HISTORICO (
    precio_id INT AUTO_INCREMENT PRIMARY KEY,
    oferta_id INT NOT NULL,
    registrado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    precio DECIMAL(12,2) NOT NULL,

    CONSTRAINT fk_ph_oferta FOREIGN KEY (oferta_id)
        REFERENCES OFERTA(oferta_id) ON DELETE CASCADE
);


/* 9. Reservas y pagos */

CREATE TABLE RESERVA (
    reserva_id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    tipo_producto VARCHAR(20) NOT NULL, 
    producto_id INT NOT NULL,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE,
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
    total DECIMAL(12,2) NOT NULL,
    moneda CHAR(3) NOT NULL DEFAULT 'EUR',

);

CREATE TABLE DETALLE_RESERVA (
    detalle_id INT AUTO_INCREMENT PRIMARY KEY,
    reserva_id INT NOT NULL,
    tipo_item VARCHAR(20) NOT NULL,       
    item_id INT NOT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(12,2) NOT NULL,
    datos_viaje JSON,
);

CREATE TABLE PROVEEDOR_RESERVA (
    proveedor_reserva_id INT AUTO_INCREMENT PRIMARY KEY,
    proveedor_id INT NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    canal VARCHAR(30) NOT NULL,
);

CREATE TABLE PAGO (
    pago_id INT AUTO_INCREMENT PRIMARY KEY,
    reserva_id INT NOT NULL,
    proveedor_reserva_id INT NOT NULL,
    referencia_externa VARCHAR(255) NOT NULL,
    importe DECIMAL(12,2) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
    pagado_en DATETIME,
);


/* 10. Incidencias */

CREATE TABLE INCIDENCIA (
    incidencia_id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT,
    administrador_id INT,
    reserva_id INT,
    asunto VARCHAR(180) NOT NULL,
    descripcion TEXT NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
    creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
);


/* 11. Programa de puntos */

CREATE TABLE CUENTA_PUNTOS (
    cuenta_puntos_id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    saldo INT NOT NULL DEFAULT 0,
    actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT uq_cuenta_usuario UNIQUE (usuario_id),
    CONSTRAINT fk_cuenta_usuario FOREIGN KEY (usuario_id)
        REFERENCES USUARIO(usuario_id) ON DELETE CASCADE,
    CONSTRAINT ck_saldo_no_negativo CHECK (saldo >= 0)   -- RNF19
);

CREATE TABLE REGLA_PUNTOS (
    regla_id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    evento VARCHAR(50) NOT NULL,
    factor DECIMAL(8,4) NOT NULL,
    vigente BOOLEAN NOT NULL DEFAULT TRUE
);


CREATE TABLE CANJE_PUNTOS (
    canje_id INT AUTO_INCREMENT PRIMARY KEY,
    cuenta_puntos_id INT NOT NULL,
    movimiento_id INT NOT NULL,
    descripcion VARCHAR(255) NOT NULL,
    valor DECIMAL(12,2) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',

    CONSTRAINT fk_canje_cuenta FOREIGN KEY (cuenta_puntos_id)
        REFERENCES CUENTA_PUNTOS(cuenta_puntos_id),
    CONSTRAINT fk_canje_movimiento FOREIGN KEY (movimiento_id)
        REFERENCES MOVIMIENTO_PUNTOS(movimiento_id)
);

