import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const hashearPassword = (password) => {
    const sal = randomBytes(16).toString('hex');
    const hash = scryptSync(String(password), sal, 64).toString('hex');
    return `scrypt$${sal}$${hash}`;
};

const verificarPassword = (password, almacenado) => {
    if (!almacenado) {
        return false;
    }

    const partes = String(almacenado).split('$');

    if (partes.length === 3 && partes[0] === 'scrypt') {
        const sal = partes[1];
        const esperado = Buffer.from(partes[2], 'hex');
        const calculado = scryptSync(String(password), sal, esperado.length);
        return esperado.length === calculado.length && timingSafeEqual(esperado, calculado);
    }

    return String(password) === String(almacenado);
};

export { hashearPassword, verificarPassword };
