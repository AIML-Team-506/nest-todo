import { Injectable, Logger } from '@nestjs/common';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { HumanMessage } from '@langchain/core/messages';
// re-use your existing todo service
import * as dotenv from 'dotenv';
import { TodoService } from '../todo/todo.service';

dotenv.config();

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private model: ChatGoogleGenerativeAI;

  constructor(private readonly todoService: TodoService) {
    this.model = new ChatGoogleGenerativeAI({
      model: 'gemini-pro',
      maxOutputTokens: 2048,
      apiKey: process.env.GOOGLE_API_KEY,
    });
  }

  async analyzeTodos(): Promise<string> {
    const todos = await this.todoService.findAll();
    const summaryPrompt = `
      You are an intelligent Todo assistant.
      Here are the user's current todos:
      ${JSON.stringify(todos, null, 2)}

      Please:
      1. Suggest improvements or priorities.
      2. Mention any overdue or repetitive tasks.
      3. Suggest 1–2 new todos the user might want to create.
    `;

    const response = await this.model.invoke(summaryPrompt);
    return response.content.toString();
  }

  async chatWithAI(message: string): Promise<string> {
    const response = await this.model.invoke(message);
    return response.content.toString();
  }
}
