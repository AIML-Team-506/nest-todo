import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { Todo } from 'src/entities/todo.entity';


@Injectable()
export class TodoService {
  constructor(
    @InjectRepository(Todo)
    private readonly repo: Repository<Todo>,
  ) {}

  create(createDto: CreateTodoDto) {
    const todo = this.repo.create(createDto);
    return this.repo.save(todo);
  }

  findAll() {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string) {
    const item = await this.repo.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Todo not found');
    return item;
  }

  async update(id: string, updateDto: UpdateTodoDto) {
    const todo = await this.findOne(id);
    Object.assign(todo, updateDto);
    return this.repo.save(todo);
  }

  async remove(id: string) {
    const todo = await this.findOne(id);
    await this.repo.remove(todo);
    return { deleted: true };
  }
}
