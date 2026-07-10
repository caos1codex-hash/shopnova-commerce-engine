import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import helmet from 'helmet';

const logger = new Logger('Bootstrap');

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Security
  app.use(helmet());
  app.enableCors({
    origin: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
    credentials: true,
  });

  // Enable graceful shutdown
  app.enableShutdownHooks();

  // Global prefix
  app.setGlobalPrefix('api');

  // Global pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global filters
  app.useGlobalFilters(new PrismaExceptionFilter(), new HttpExceptionFilter());

  // Global interceptors
  app.useGlobalInterceptors(new LoggingInterceptor(), new TransformInterceptor());

  // Swagger - disabled in production
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('ShopNova Commerce Engine API')
      .setDescription('Professional e-commerce platform API documentation - Sprint 1.5')
      .setVersion('1.5')
      .addBearerAuth()
      .addTag('auth', 'Autenticacion y autorizacion')
      .addTag('users', 'Gestion de usuarios')
      .addTag('products', 'Catalogo de productos')
      .addTag('categories', 'Categorias de productos')
      .addTag('orders', 'Gestion de pedidos')
      .addTag('cart', 'Carrito de compras')
      .addTag('settings', 'Configuracion del sistema')
      .addTag('integrations', 'Integraciones externas (eBay, Amazon, etc.)')
      .addTag('rbac', 'Roles y permisos (RBAC)')
      .addTag('audit', 'Logs de auditoria')
      .addTag('system-logs', 'Logs del sistema')
      .addTag('health', 'Verificacion de estado')
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = process.env.PORT || 4000;
  await app.listen(port);
  logger.log(`ShopNova API running on http://localhost:${port}`);
  if (process.env.NODE_ENV !== 'production') {
    logger.log(`Swagger docs at http://localhost:${port}/api/docs`);
  }
}

bootstrap();