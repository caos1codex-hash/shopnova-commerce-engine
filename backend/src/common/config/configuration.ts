export default () => ({
  app: {
    name: process.env.APP_NAME || 'ShopNova Commerce Engine',
    url: process.env.APP_URL || 'http://localhost:3000',
    port: parseInt(process.env.PORT || '4000', 10),
  },
  database: {
    url: process.env.DATABASE_URL || 'postgresql://shopnova:shopnova_secure_password@localhost:5432/shopnova_db',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'change-me-in-production',
    expiresIn: process.env.JWT_EXPIRATION || '24h',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'change-me-refresh-in-production',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRATION || '7d',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackUrl: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:4000/auth/google/callback',
  },
  cors: {
    origins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
  },
});
