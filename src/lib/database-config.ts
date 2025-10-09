/**
 * Database configuration utilities
 * Generates database connection URLs from environment variables
 */

export interface DatabaseConfig {
  host: string;
  port: string;
  name: string;
  user: string;
  password: string;
}

/**
 * Get database configuration from environment variables
 */
export function getDatabaseConfig(): DatabaseConfig {
  return {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || '3306',
    name: process.env.DB_NAME || 'site_checkin_dev',
    user: process.env.DB_USER || 'site_user',
    password: process.env.DB_PASSWORD || 'site_password',
  };
}

/**
 * Generate MySQL connection URL from environment variables
 */
export function getDatabaseUrl(): string {
  const config = getDatabaseConfig();
  return `mysql://${config.user}:${config.password}@${config.host}:${config.port}/${config.name}`;
}

/**
 * Generate MySQL connection URL with masked password for logging
 */
export function getDatabaseUrlMasked(): string {
  const config = getDatabaseConfig();
  return `mysql://${config.user}:***@${config.host}:${config.port}/${config.name}`;
}

/**
 * Get database configuration for non-Prisma MySQL clients
 */
export function getMySQLConfig() {
  const config = getDatabaseConfig();
  return {
    host: config.host,
    port: parseInt(config.port),
    database: config.name,
    user: config.user,
    password: config.password,
  };
}