// server/src/main.ts
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
// Añade estas líneas
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // 1. Desactivar cabecera X-Powered-By
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  
  // 2. Usar Helmet para cabeceras de seguridad (si no lo tenías ya)
  app.use(helmet({
    contentSecurityPolicy: false, // Ya tienes CSP configurada manualmente o no la necesitas para la API
    crossOriginResourcePolicy: { policy: "cross-origin" }
  }));

  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors({ origin: ['http://localhost:5173', 'https://tesoro-lexicografico.ill.cu', 'https://biblioteca.ill.cu'] }); // Ajusta los orígenes permitidos

  if (process.env.NODE_ENV !== 'production') {
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Biblioteca Virtual ILL').setVersion('0.1').build()));
  }
  
  await app.listen(process.env.PORT ?? 3001, process.env.HOST ?? '127.0.0.1');
}
bootstrap();