import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { AiService } from './ai.service';

@WebSocketGateway({
  cors: { origin: '*' },
})
export class AiGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  constructor(private readonly aiService: AiService) {}

  handleConnection(client: Socket) {
    console.log(`🤖 AI client connected: ${client.id}`);
    client.emit('connected', 'AI Assistant is online!');
  }

  handleDisconnect(client: Socket) {
    console.log(`❌ Client disconnected: ${client.id}`);
  }

  // 🔸 Real-time chat
  @SubscribeMessage('chatToAI')
  async handleChat(@MessageBody() message: string) {
    const aiReply = await this.aiService.chatWithAI(message);
    this.server.emit('aiReply', aiReply);
  }

  // 🔸 Analyze all todos and give feedback
  @SubscribeMessage('analyzeTodos')
  async handleAnalyzeTodos() {
    const analysis = await this.aiService.analyzeTodos();
    this.server.emit('aiReply', analysis);
  }
}
