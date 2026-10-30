import { BadRequestException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

type Db = Pick<Prisma.TransactionClient, 'styleTag'>;

// Style tag ids in the order given (the first one becomes the primary style).
export async function resolveTagIdsOrThrow(
  db: Db,
  codes?: string[],
): Promise<number[]> {
  if (!codes || codes.length === 0) return [];
  const unique = [...new Set(codes)];
  const tags = await db.styleTag.findMany({
    where: { code: { in: unique } },
    select: { id: true, code: true },
  });
  const idByCode = new Map(tags.map((t) => [t.code, t.id]));
  const unknown = unique.filter((code) => !idByCode.has(code));
  if (unknown.length > 0) {
    throw new BadRequestException(
      `Mã phong cách không hợp lệ: ${unknown.join(', ')}`,
    );
  }
  return unique.map((code) => idByCode.get(code)!);
}

export async function replaceShopTags(
  tx: Prisma.TransactionClient,
  shopId: string,
  tagIds: number[],
) {
  await tx.coffeeShopTag.deleteMany({ where: { shopId } });
  if (tagIds.length === 0) return;
  await tx.coffeeShopTag.createMany({
    data: tagIds.map((tagId, idx) => ({
      shopId,
      tagId,
      isPrimaryStyle: idx === 0,
    })),
  });
}
