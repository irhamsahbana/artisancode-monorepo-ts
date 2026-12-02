// Test preload (see bunfig.toml): dummy values for the required env vars so unit tests can import
// modules that read `@/config/env` without a real .env file. Never used outside `bun test`.
if (!Bun.argv.some((arg) => arg === '--mode' || arg.startsWith('--mode='))) {
  Bun.argv.push('--mode=server')
}

const defaults: Record<string, string> = {
  APP_ENV: 'test',
  APP_NAME: 'crm-wika-api-test',
  APP_VERSION: '0.0.0-test',
  APP_LOG_LEVEL: 'error',
  APP_LOGGER: 'winston',
  JWT_SECRET: 'test-jwt-secret',
  JWT_REFRESH_SECRET: 'test-jwt-refresh-secret',
  S3_BUCKET: 'test-bucket',
  S3_ACCESS_KEY_ID: 'test-key',
  S3_SECRET_ACCESS_KEY: 'test-secret',
  WHATSAPP_PROVIDER: 'noop',
}
for (const [key, value] of Object.entries(defaults)) process.env[key] ||= value
// Always the test-only key (32 zero bytes), even when a real api/.env is loaded: tests must never
// encrypt with, or depend on, a real key
process.env.ENCRYPTION_KEYS = 'test1:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='
// Unit tests never touch a real database (integration tests use TEST_DATABASE_URL): a real one
// from api/.env would make state such as rate-limit counters leak between runs
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test'
