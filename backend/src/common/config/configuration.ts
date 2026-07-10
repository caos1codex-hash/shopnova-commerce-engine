export default () => {
  const isProduction = process.env.NODE_ENV === 'production';

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error(
      isProduction
        ? 'JWT_SECRET environment variable is required in production'
        : 'JWT_SECRET environment variable is required. Set it in your .env file.',
    );
  }

  const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET;
  if (!jwtRefreshSecret) {
    throw new Error(
      isProduction
        ? 'JWT_REFRESH_SECRET environment variable is required in production'
        : 'JWT_REFRESH_SECRET environment variable is required. Set it in your .env file.',
    );
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL environment variable is required. Set it in your .env file.',
    );
  }

  return {
    app: {
      name: process.env.APP_NAME || 'ShopNova Commerce Engine',
      url: process.env.APP_URL || 'http://localhost:3000',
      port: parseInt(process.env.PORT || '4000', 10),
    },
    database: {
      url: databaseUrl,
    },
    jwt: {
      secret: jwtSecret,
      expiresIn: process.env.JWT_EXPIRATION || '24h',
      refreshSecret: jwtRefreshSecret,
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
  };
};
