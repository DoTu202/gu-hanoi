import { ArgumentsHost } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { PrismaExceptionFilter } from './prisma-exception.filter.js';

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError(`lỗi ${code}`, {
    code,
    clientVersion: 'test',
  });

const run = (code: string) => {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  new PrismaExceptionFilter().catch(prismaError(code), host);
  return {
    status: status.mock.calls[0][0] as number,
    body: json.mock.calls[0][0],
  };
};

describe('PrismaExceptionFilter', () => {
  it.each([
    ['P2002', 409, 'Conflict'],
    ['P2025', 404, 'Not Found'],
    ['P2003', 400, 'Bad Request'],
    ['P2023', 400, 'Bad Request'],
    ['P2000', 400, 'Bad Request'],
  ])(
    '%s → %i theo định dạng lỗi mặc định của Nest',
    (code, statusCode, error) => {
      const result = run(code);
      expect(result.status).toBe(statusCode);
      expect(result.body).toMatchObject({
        statusCode,
        error,
        message: expect.any(String),
      });
    },
  );

  it('mã lạ → 500 và không lộ chi tiết lỗi Prisma', () => {
    const result = run('P1001');
    expect(result.status).toBe(500);
    expect(JSON.stringify(result.body)).not.toContain('P1001');
  });
});
