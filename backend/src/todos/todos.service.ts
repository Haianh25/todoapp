import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class TodosService {
  constructor(private prisma: PrismaService) {}

  // Tạo task cho userId cụ thể
  async create(userId: number, data: any) {
    return this.prisma.todo.create({
      data: {
        ...data,
        userId: userId, // Gán người sở hữu
      },
    });
  }

  // Chỉ lấy task của userId đó
  async findAll(userId: number) {
    return this.prisma.todo.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: number, id: number) {
    const todo = await this.prisma.todo.findFirst({
      where: { id, userId }, // Phải khớp cả ID task và ID người dùng
    });
    if (!todo) throw new NotFoundException('Không tìm thấy công việc');
    return todo;
  }

  async update(userId: number, id: number, data: any) {
    // Kiểm tra quyền sở hữu trước khi update (prisma updateMany an toàn hơn update ở đây)
    const result = await this.prisma.todo.updateMany({
      where: { id, userId },
      data,
    });
    if (result.count === 0) throw new NotFoundException('Không thể cập nhật');
    return { success: true };
  }

  async remove(userId: number, id: number) {
    const result = await this.prisma.todo.deleteMany({
      where: { id, userId },
    });
    if (result.count === 0) throw new NotFoundException('Không thể xóa');
    return { success: true };
  }
}