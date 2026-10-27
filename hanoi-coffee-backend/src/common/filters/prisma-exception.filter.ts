import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  ExceptionFilter,
  HttpException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

// Maps known Prisma errors to HTTP errors with Nest's default body shape
// ({ statusCode, message, error }) so the mobile app's error handling keeps working.
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const httpException = this.toHttpException(exception);
    const response = host.switchToHttp().getResponse<Response>();
    response
      .status(httpException.getStatus())
      .json(httpException.getResponse());
  }

  private toHttpException(
    exception: Prisma.PrismaClientKnownRequestError,
  ): HttpException {
    switch (exception.code) {
      case 'P2002':
        return new ConflictException(
          'Dữ liệu bị trùng lặp với một bản ghi đã tồn tại.',
        );
      case 'P2025':
        return new NotFoundException('Không tìm thấy dữ liệu cần thao tác.');
      case 'P2003':
        return new BadRequestException('Dữ liệu tham chiếu không tồn tại.');
      case 'P2000':
      case 'P2023':
        return new BadRequestException('Dữ liệu gửi lên không hợp lệ.');
      default:
        this.logger.error(
          `Unhandled Prisma error ${exception.code}: ${exception.message}`,
        );
        return new InternalServerErrorException();
    }
  }
}
