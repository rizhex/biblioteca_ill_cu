import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors({ origin: ['http://localhost:5173'] });

  SwaggerModule.setup('docs', app,
    SwaggerModule.createDocument(app,
      new DocumentBuilder()
        .setTitle('Biblioteca Virtual ILL')
        .setVersion('0.1')
        .addBearerAuth()
        .build()));

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
