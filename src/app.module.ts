// src/app.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
// import { TodoModule } from './todo/todo.module';
import { ConfigModule } from '@nestjs/config';
import { TodoModule } from './api/todo/todo.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // loads .env
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT ?? '5432', 10) || 5432,
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: true, // dev only; set false in production and use migrations
      logging: true,

        ssl: {
    rejectUnauthorized: false, // for Render / Neon / Railway, etc.
  },
    }),
    TodoModule,
  ],
})
export class AppModule {}
