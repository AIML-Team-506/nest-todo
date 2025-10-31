import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiGateway } from './ai.gateway';
import { TodoModule } from '../todo/todo.module';


@Module({
  imports: [TodoModule],
  providers: [AiService, AiGateway],
})
export class AiModule {}
