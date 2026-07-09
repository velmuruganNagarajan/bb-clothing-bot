import mysql from 'mysql2/promise';
import { config } from 'dotenv';

config();

const ALLOWED_STATUSES = ['ACTIVE', 'INACTIVE'];

function getDbConfig() {
    return {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
    };
}

async function withConnection(fn) {
    const databaseUrl = process.env.DATABASE_URL;
    let connection;

    if (databaseUrl) {
        connection = await mysql.createConnection(databaseUrl);
    } else {
        const missing = ['DB_USER', 'DB_PASSWORD', 'DB_NAME'].filter((key) => !process.env[key]);

        if (missing.length > 0) {
            throw new Error(`Missing required DB env vars: ${missing.join(', ')}`);
        }

        connection = await mysql.createConnection(getDbConfig());
    }

    try {
        return await fn(connection);
    } finally {
        await connection.end();
    }
}

export async function updateProductStatus(productId, status) {
    const normalizedStatus = status.toUpperCase();

    if (!ALLOWED_STATUSES.includes(normalizedStatus)) {
        throw new Error(`Invalid status. Allowed values: ${ALLOWED_STATUSES.join(', ')}`);
    }

    return withConnection(async (connection) => {
        const [result] = await connection.execute(
            'UPDATE products SET status = ? WHERE id = ?',
            [normalizedStatus, productId]
        );

        if (result.affectedRows === 0) {
            throw new Error(`No product found with ID ${productId}`);
        }

        const [rows] = await connection.execute(
            'SELECT id, name, status FROM products WHERE id = ?',
            [productId]
        );

        return rows[0];
    });
}
