import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  ModerationRequestType,
  ModerationStatus,
  Prisma,
  ShopOriginType,
  ShopStatus,
  UserRole,
} from '@prisma/client';
import {
  SubmitNewShopDto,
  ClaimExistingShopDto,
  UpdateShopInfoRequestDto,
  AdminApproveRequestDto,
  AdminRejectRequestDto,
  AdminDirectCreateShopDto,
  AdminUpdateShopStatusDto,
} from './dto/moderation.dto.js';

@Injectable()
export class ModerationService {
  constructor(private readonly prisma: PrismaService) {}

  async submitNewShop(requesterId: string, dto: SubmitNewShopDto) {
    const existingSlug = await this.prisma.coffeeShop.findUnique({
      where: { slug: dto.slug },
    });
    if (existingSlug) {
      throw new BadRequestException(
        `Slug "${dto.slug}" đã tồn tại trên bản đồ. Vui lòng chọn slug khác.`,
      );
    }

    return this.prisma.shopModerationRequest.create({
      data: {
        requesterId,
        requestType: ModerationRequestType.NEW_SHOP_SUBMISSION,
        submittedPayload: dto as unknown as Prisma.InputJsonValue,
        status: ModerationStatus.PENDING,
      },
    });
  }

  async submitClaimShop(
    requesterId: string,
    targetShopId: string,
    dto: ClaimExistingShopDto,
  ) {
    const targetShop = await this.prisma.coffeeShop.findUnique({
      where: { id: targetShopId },
    });
    if (!targetShop) {
      throw new NotFoundException(
        'Không tìm thấy quán cà phê bạn muốn nhận quyền sở hữu.',
      );
    }

    return this.prisma.shopModerationRequest.create({
      data: {
        requesterId,
        targetShopId,
        requestType: ModerationRequestType.CLAIM_EXISTING_SHOP,
        submittedPayload: dto as unknown as Prisma.InputJsonValue,
        status: ModerationStatus.PENDING,
      },
    });
  }

  // List shops owned by the merchant.
  async getMyOwnedShops(ownerId: string) {
    return this.prisma.coffeeShop.findMany({
      where: { ownerId },
      include: {
        menuItems: true,
        tags: { include: { tag: true } },
        _count: {
          select: { reviews: true, interactions: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  // Submit an operational update for moderation.
  async submitUpdateShopInfo(
    requesterId: string,
    requesterRole: UserRole,
    shopId: string,
    dto: UpdateShopInfoRequestDto,
  ) {
    const shop = await this.prisma.coffeeShop.findUnique({
      where: { id: shopId },
    });
    if (!shop) {
      throw new NotFoundException('Không tìm thấy quán cà phê cần cập nhật.');
    }

    if (requesterRole !== UserRole.ADMIN && shop.ownerId !== requesterId) {
      throw new ForbiddenException(
        'Bạn không phải là chủ sở hữu đã xác thực của quán này. Vui lòng gửi yêu cầu Claim quán trước.',
      );
    }

    return this.prisma.shopModerationRequest.create({
      data: {
        requesterId,
        targetShopId: shopId,
        requestType: ModerationRequestType.UPDATE_SHOP_INFO,
        submittedPayload: dto as unknown as Prisma.InputJsonValue,
        status: ModerationStatus.PENDING,
      },
    });
  }

  async getMyRequests(requesterId: string) {
    return this.prisma.shopModerationRequest.findMany({
      where: { requesterId },
      include: {
        targetShop: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listRequestsByStatus(
    status: ModerationStatus = ModerationStatus.PENDING,
  ) {
    return this.prisma.shopModerationRequest.findMany({
      where: { status },
      include: {
        requester: {
          select: {
            id: true,
            fullName: true,
            email: true,
            businessName: true,
            socialOrLicenseUrl: true,
          },
        },
        targetShop: {
          select: {
            id: true,
            name: true,
            slug: true,
            addressLine: true,
            district: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async approveRequest(
    requestId: string,
    adminId: string,
    dto: AdminApproveRequestDto,
  ) {
    const request = await this.prisma.shopModerationRequest.findUnique({
      where: { id: requestId },
    });

    if (!request || request.status !== ModerationStatus.PENDING) {
      throw new NotFoundException(
        'Yêu cầu xét duyệt không tồn tại hoặc đã được xử lý trước đó.',
      );
    }

    const payload = request.submittedPayload as Record<string, any>;

    return this.prisma.$transaction(async (tx) => {
      let publishedShopId = request.targetShopId;

      // Approve a new shop submission.
      if (request.requestType === ModerationRequestType.NEW_SHOP_SUBMISSION) {
        const dScore = dto.drinkScore ?? 8.8;
        const sScore = dto.serviceScore ?? 8.8;
        const spScore = dto.spaceScore ?? 8.8;
        const overallScore = Number(
          (dScore * 0.45 + sScore * 0.35 + spScore * 0.2).toFixed(1),
        );

        const markdown =
          dto.editorialMarkdown ||
          `### Trải Nghiệm Tại ${payload.name}\n- **Địa chỉ:** ${payload.addressLine}, Quận ${payload.district}\n- **Điểm nhấn:** ${payload.shortSummary}`;

        const createdShop = await tx.coffeeShop.create({
          data: {
            ownerId: request.requesterId,
            approvedByAdminId: adminId,
            name: payload.name,
            slug: payload.slug,
            addressLine: payload.addressLine,
            district: payload.district,
            latitude: Number(payload.lat),
            longitude: Number(payload.lng),
            openingHours: `${payload.openTime} - ${payload.closeTime}`,
            openTime: payload.openTime || '07:30',
            closeTime: payload.closeTime || '22:00',
            priceMin: Number(payload.priceMin || 35000),
            priceMax: Number(payload.priceMax || 65000),
            wifiPassword: payload.wifiPassword || null,
            parkingInfo: payload.parkingInfo || null,
            coverImageUrl: payload.coverImageUrl || null,
            hasCarParking: Boolean(payload.hasCarParking),
            isPetFriendly: Boolean(payload.isPetFriendly),
            editorialDrinkScore: dScore,
            editorialServiceScore: sScore,
            editorialSpaceScore: spScore,
            overallExperienceScore: overallScore,
            shortSummary: payload.shortSummary,
            editorialMarkdown: markdown,
            originType: ShopOriginType.OWNER_SUBMITTED,
            status: ShopStatus.PUBLISHED,
            publishedAt: new Date(),
          },
        });

        publishedShopId = createdShop.id;

        // PostGIS coordinates must be longitude, then latitude.
        await tx.$executeRaw`
          UPDATE coffee_shops
          SET location = ST_SetSRID(ST_MakePoint(${Number(payload.lng)}, ${Number(payload.lat)}), 4326)::geography
          WHERE id = ${createdShop.id}::uuid;
        `;

        if (
          Array.isArray(payload.signatureDrinks) &&
          payload.signatureDrinks.length > 0
        ) {
          await tx.shopMenuItem.createMany({
            data: payload.signatureDrinks.map((drinkName: string) => ({
              shopId: createdShop.id,
              name: drinkName,
              category: 'SIGNATURE',
              price: Math.round(
                (Number(payload.priceMin || 40000) +
                  Number(payload.priceMax || 65000)) /
                  2,
              ),
              isMustTry: true,
            })),
          });
        }

        if (Array.isArray(payload.tagCodes) && payload.tagCodes.length > 0) {
          const styleTags = await tx.styleTag.findMany({
            where: { code: { in: payload.tagCodes } },
          });
          if (styleTags.length > 0) {
            await tx.coffeeShopTag.createMany({
              data: styleTags.map((t, idx) => ({
                shopId: createdShop.id,
                tagId: t.id,
                isPrimaryStyle: idx === 0,
              })),
              skipDuplicates: true,
            });
          }
        }
      }

      // Approve a shop ownership claim.
      if (
        request.requestType === ModerationRequestType.CLAIM_EXISTING_SHOP &&
        request.targetShopId
      ) {
        await tx.coffeeShop.update({
          where: { id: request.targetShopId },
          data: { ownerId: request.requesterId },
        });
        await tx.user.update({
          where: { id: request.requesterId },
          data: { isVerifiedOwner: true },
        });
      }

      // Approve an operational update.
      if (
        request.requestType === ModerationRequestType.UPDATE_SHOP_INFO &&
        request.targetShopId
      ) {
        const currentShop = await tx.coffeeShop.findUnique({
          where: { id: request.targetShopId },
        });

        if (currentShop) {
          const nextOpenTime = payload.openTime ?? currentShop.openTime;
          const nextCloseTime = payload.closeTime ?? currentShop.closeTime;

          await tx.coffeeShop.update({
            where: { id: request.targetShopId },
            data: {
              openTime: nextOpenTime,
              closeTime: nextCloseTime,
              openingHours: `${nextOpenTime} - ${nextCloseTime}`,
              ...(payload.closedDays !== undefined && {
                closedDays: payload.closedDays,
              }),
              ...(payload.priceMin !== undefined && {
                priceMin: Number(payload.priceMin),
              }),
              ...(payload.priceMax !== undefined && {
                priceMax: Number(payload.priceMax),
              }),
              ...(payload.wifiPassword !== undefined && {
                wifiPassword: payload.wifiPassword,
              }),
              ...(payload.hasCarParking !== undefined && {
                hasCarParking: Boolean(payload.hasCarParking),
              }),
              ...(payload.isPetFriendly !== undefined && {
                isPetFriendly: Boolean(payload.isPetFriendly),
              }),
              ...(payload.parkingInfo !== undefined && {
                parkingInfo: payload.parkingInfo,
              }),
              ...(payload.ownerAnnouncementMarkdown !== undefined && {
                ownerAnnouncementMarkdown: payload.ownerAnnouncementMarkdown,
              }),
            },
          });

          if (
            Array.isArray(payload.signatureDrinks) &&
            payload.signatureDrinks.length > 0
          ) {
            await tx.shopMenuItem.deleteMany({
              where: { shopId: request.targetShopId },
            });
            await tx.shopMenuItem.createMany({
              data: payload.signatureDrinks.map((drinkName: string) => ({
                shopId: request.targetShopId!,
                name: drinkName,
                category: 'SIGNATURE',
                price: Math.round(
                  (Number(payload.priceMin ?? currentShop.priceMin) +
                    Number(payload.priceMax ?? currentShop.priceMax)) /
                    2,
                ),
                isMustTry: true,
              })),
            });
          }
        }
      }

      const updatedRequest = await tx.shopModerationRequest.update({
        where: { id: requestId },
        data: {
          status: ModerationStatus.APPROVED,
          targetShopId: publishedShopId,
          adminReviewerId: adminId,
          adminQualityNotes: dto.adminNotes,
          reviewedAt: new Date(),
        },
      });

      await tx.moderationAuditLog.create({
        data: {
          requestId,
          actorId: adminId,
          previousStatus: ModerationStatus.PENDING,
          newStatus: ModerationStatus.APPROVED,
          comment:
            dto.adminNotes ||
            `Successfully approved request [${request.requestType}].`,
        },
      });

      return updatedRequest;
    });
  }

  async rejectRequest(
    requestId: string,
    adminId: string,
    dto: AdminRejectRequestDto,
  ) {
    const request = await this.prisma.shopModerationRequest.findUnique({
      where: { id: requestId },
    });

    if (!request || request.status !== ModerationStatus.PENDING) {
      throw new NotFoundException(
        'Yêu cầu xét duyệt không tồn tại hoặc đã được xử lý.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.shopModerationRequest.update({
        where: { id: requestId },
        data: {
          status: ModerationStatus.REJECTED,
          adminReviewerId: adminId,
          rejectionOrRevisionReason: dto.rejectionReason,
          reviewedAt: new Date(),
        },
      });

      await tx.moderationAuditLog.create({
        data: {
          requestId,
          actorId: adminId,
          previousStatus: ModerationStatus.PENDING,
          newStatus: ModerationStatus.REJECTED,
          comment: dto.rejectionReason,
        },
      });

      return updated;
    });
  }

  // Create and publish a shop without the review queue.
  async adminDirectCreateShop(adminId: string, dto: AdminDirectCreateShopDto) {
    const existingSlug = await this.prisma.coffeeShop.findUnique({
      where: { slug: dto.slug },
    });
    if (existingSlug) {
      throw new BadRequestException(
        `Slug "${dto.slug}" đã tồn tại trên bản đồ. Vui lòng chọn slug khác.`,
      );
    }

    const overallScore = Number(
      (
        dto.drinkScore * 0.45 +
        dto.serviceScore * 0.35 +
        dto.spaceScore * 0.2
      ).toFixed(1),
    );

    return this.prisma.$transaction(async (tx) => {
      const createdShop = await tx.coffeeShop.create({
        data: {
          approvedByAdminId: adminId,
          name: dto.name,
          slug: dto.slug,
          addressLine: dto.addressLine,
          district: dto.district,
          latitude: dto.lat,
          longitude: dto.lng,
          openingHours: `${dto.openTime} - ${dto.closeTime}`,
          openTime: dto.openTime,
          closeTime: dto.closeTime,
          priceMin: dto.priceMin,
          priceMax: dto.priceMax,
          wifiPassword: dto.wifiPassword || null,
          hasCarParking: Boolean(dto.hasCarParking),
          isPetFriendly: Boolean(dto.isPetFriendly),
          editorialDrinkScore: dto.drinkScore,
          editorialServiceScore: dto.serviceScore,
          editorialSpaceScore: dto.spaceScore,
          overallExperienceScore: overallScore,
          shortSummary: dto.shortSummary,
          editorialMarkdown: dto.editorialMarkdown,
          originType: ShopOriginType.ADMIN_SEEDED,
          status: ShopStatus.PUBLISHED,
          publishedAt: new Date(),
        },
      });

      // PostGIS coordinates must be longitude, then latitude.
      await tx.$executeRaw`
        UPDATE coffee_shops
        SET location = ST_SetSRID(ST_MakePoint(${Number(dto.lng)}, ${Number(dto.lat)}), 4326)::geography
        WHERE id = ${createdShop.id}::uuid;
      `;

      if (dto.signatureDrinks && dto.signatureDrinks.length > 0) {
        await tx.shopMenuItem.createMany({
          data: dto.signatureDrinks.map((drinkName) => ({
            shopId: createdShop.id,
            name: drinkName,
            category: 'SIGNATURE',
            price: Math.round((dto.priceMin + dto.priceMax) / 2),
            isMustTry: true,
          })),
        });
      }

      if (dto.tagCodes && dto.tagCodes.length > 0) {
        const styleTags = await tx.styleTag.findMany({
          where: { code: { in: dto.tagCodes } },
        });
        if (styleTags.length > 0) {
          await tx.coffeeShopTag.createMany({
            data: styleTags.map((t) => ({
              shopId: createdShop.id,
              tagId: t.id,
              weight: 1.0,
            })),
            skipDuplicates: true,
          });
        }
      }

      return createdShop;
    });
  }

  // List all shops for Admin Catalog & Merchant Claim search.
  async listAllShopsForCatalog(q?: string) {
    const keyword = q?.trim();
    return this.prisma.coffeeShop.findMany({
      where: keyword
        ? {
            OR: [
              { name: { contains: keyword, mode: 'insensitive' } },
              { district: { contains: keyword, mode: 'insensitive' } },
              { addressLine: { contains: keyword, mode: 'insensitive' } },
              { slug: { contains: keyword, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: {
        tags: { include: { tag: true } },
        menuItems: true,
        owner: {
          select: { id: true, fullName: true, email: true },
        },
      },
      orderBy: [{ overallExperienceScore: 'desc' }, { updatedAt: 'desc' }],
      take: 150,
    });
  }

  // Update shop visibility status.
  async adminUpdateShopStatus(shopId: string, dto: AdminUpdateShopStatusDto) {
    const shop = await this.prisma.coffeeShop.findUnique({
      where: { id: shopId },
    });
    if (!shop) {
      throw new NotFoundException('Không tìm thấy quán cà phê.');
    }

    return this.prisma.coffeeShop.update({
      where: { id: shopId },
      data: { status: dto.status },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        updatedAt: true,
      },
    });
  }
}
