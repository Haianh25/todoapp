import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request } from '@nestjs/common';
import { TodosService } from './todos.service';
import { AuthGuard } from '@nestjs/passport'; // Dùng cái khiên bảo vệ của Passport

@UseGuards(AuthGuard('jwt')) // <--- QUAN TRỌNG: Khóa toàn bộ cửa, phải có vé mới được vào
@Controller('todos')
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Post()
  create(@Request() req, @Body() data) {
    // Lấy userId từ người đang đăng nhập (req.user)
    return this.todosService.create(req.user.userId, data);
  }

  @Get()
  findAll(@Request() req) {
    return this.todosService.findAll(req.user.userId);
  }

  @Get(':id')
  findOne(@Request() req, @Param('id') id: string) {
    return this.todosService.findOne(req.user.userId, +id);
  }

  @Patch(':id')
  update(@Request() req, @Param('id') id: string, @Body() data) {
    return this.todosService.update(req.user.userId, +id, data);
  }

  @Delete(':id')
  remove(@Request() req, @Param('id') id: string) {
    return this.todosService.remove(req.user.userId, +id);
  }
}