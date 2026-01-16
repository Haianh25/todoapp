import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Quan trọng: Cho phép mọi nơi gọi API (để App Mobile kết nối được)
  app.enableCors();
  await app.listen(3000);
}
bootstrap();
