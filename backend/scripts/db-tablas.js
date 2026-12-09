import mysql from 'mysql2/promise';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const raizBackend = path.resolve(__dirname, '..');

const cargarEnv = () => {
    const ruta = path.join(raizBackend, '.env');
    if (!fs.existsSync(ruta)) return;
    const contenido = fs.readFileSync(ruta, 'utf8');
    for (const linea of contenido.split(/\r?\n/)) {
        const limpia = linea.trim();
        if (!limpia || limpia.startsWith('#')) continue;
        const idx = limpia.indexOf('=');
        if (idx === -1) continue;
        const clave = limpia.slice(0, idx).trim();
        const valor = limpia.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
        if (!(clave in process.env)) process.env[clave] = valor;
    }
};

cargarEnv();

const config = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'buscador_viajes'
};

const ejecutar = async () => {
    let conexion;
    try {
        conexion = await mysql.createConnection(config);
    } catch (error) {
        console.error('No se pudo conectar a MySQL.');
        console.error(`Host: ${config.host}:${config.port}  Usuario: ${config.user}  BD: ${config.database}`);
        console.error(error.message);
        process.exit(1);
    }

    try {
        const [tablas] = await conexion.query(
            `SELECT table_name AS tabla, table_rows AS filas_aprox
             FROM information_schema.tables
             WHERE table_schema = ?
             ORDER BY table_name`,
            [config.database]
        );

        if (tablas.length === 0) {
            console.log(`No hay tablas en la base de datos "${config.database}".`);
            return;
        }

        console.log(`Tablas en "${config.database}" (${tablas.length}):`);
        console.log('');
        console.log('Tabla'.padEnd(35), 'Filas (aprox)');
        console.log('-'.repeat(50));
        for (const fila of tablas) {
            console.log(String(fila.tabla).padEnd(35), String(fila.filas_aprox ?? 0));
        }
    } finally {
        await conexion.end();
    }
};

ejecutar();
