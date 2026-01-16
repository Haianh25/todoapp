import { Module } from '@nestjs/common';
import { TodosService } from './todos.service';
import { TodosController } from './todos.controller';
import { PrismaService } from '../prisma.service'; // Import service vừa tạo

@Module({
  controllers: [TodosController],
  providers: [TodosService, PrismaService], // Thêm PrismaService vào đây
})
export class TodosModule {}
