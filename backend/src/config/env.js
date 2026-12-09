const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || (process.env.VERCEL === '1' ? 'production' : 'development');

if (nodeEnv === 'production') {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.includes('replace_with')) {
    throw new Error('FATAL: JWT_SECRET must be set to a strong secret of at least 32 characters in production.');
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('FATAL: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in production.');
  }
  if (
    !process.env.CAPTCHA_SECRET ||
    process.env.CAPTCHA_SECRET.length < 32 ||
    process.env.CAPTCHA_SECRET.includes('replace_with')
  ) {
    throw new Error('FATAL: CAPTCHA_SECRET must be set to a strong secret of at least 32 characters in production.');
  }
}

const clientOrigins = [
  ...(process.env.CLIENT_URL || '').split(',').map((origin) => origin.trim()).filter(Boolean),
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
];

if (clientOrigins.length === 0) {
  clientOrigins.push('http://localhost:5173');
}

const config = {
  nodeEnv,
  port: parseInt(process.env.PORT || '5001', 10),
  clientOrigins: [...new Set(clientOrigins)],
  trustProxy: process.env.TRUST_PROXY === 'true' || process.env.VERCEL === '1',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseStorageBucket: process.env.SUPABASE_STORAGE_BUCKET || 'certificates',
  jwtSecret: process.env.JWT_SECRET || 'scvp_dev_jwt_secret_change_before_production_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  captchaSecret: process.env.CAPTCHA_SECRET || 'scvp_dev_captcha_secret_change_before_production',
  captchaProvider: process.env.CAPTCHA_PROVIDER || 'builtin',
  maxFileSizeBytes: parseInt(process.env.MAX_FILE_SIZE_MB || '5', 10) * 1024 * 1024,
  storageDir:
    process.env.VERCEL === '1'
      ? '/tmp/scvp-certificates'
      : path.resolve(__dirname, '../../', process.env.STORAGE_DIR || 'storage/certificates'),
  enableHttps: process.env.ENABLE_HTTPS === 'true',
  sslKeyPath: process.env.SSL_KEY_PATH || '',
  sslCertPath: process.env.SSL_CERT_PATH || '',
  cookieSecure: process.env.COOKIE_SECURE === 'true' || nodeEnv === 'production',
};

module.exports = config;
