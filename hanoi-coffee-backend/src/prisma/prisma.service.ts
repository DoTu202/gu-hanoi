// File: src/prisma/prisma.service.ts
import 'dotenv/config';
import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('Thiếu biến môi trường DATABASE_URL trong file .env!');
    }
    const adapter = new PrismaPg({ connectionString });
    super({ adapter }); // BẮT BUỘC trên Prisma 7: truyền adapter vào super()
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log(
      'Đã kết nối thành công tới PostgreSQL + PostGIS (Docker Port 5433) qua PrismaPg Adapter',
    );
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
