import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Global() // Giúp PrismaService có hiệu lực toàn cục trong mọi Module khác
@Module({
  providers: [PrismaService],
  exports: [PrismaService], // BẮT BUỘC phải có exports để các Service khác inject được
})
export class PrismaModule {}