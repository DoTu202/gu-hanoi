import {
  Injectable,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  ModerationRequestType,
  ModerationStatus,
  Prisma,
  ShopModerationRequest,
  ShopOriginType,
  ShopStatus,
  UserRole,
} from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service.js';
import { CacheService } from '../../common/cache/cache.service.js';
import {
  SubmitNewShopDto,
  ClaimExistingShopDto,
  UpdateShopInfoRequestDto,
  AdminApproveRequestDto,
  AdminRejectRequestDto,
  AdminDirectCreateShopDto,
  AdminUpdateShopStatusDto,
  AdminRequestRevisionDto,
  AdminUpdateShopDto,
} from './dto/moderation.dto.js';
import {
  computeShopScores,
  lockShopForScoring,
  recalculateShopScores,
} from '../reviews/review-scoring.js';

// The DTO a request's submittedPayload must satisfy, by request type.
const PAYLOAD_DTO_BY_TYPE = {
  [ModerationRequestType.NEW_SHOP_SUBMISSION]: SubmitNewShopDto,
  [ModerationRequestType.CLAIM_EXISTING_SHOP]: ClaimExistingShopDto,
  [ModerationRequestType.UPDATE_SHOP_INFO]: UpdateShopInfoRequestDto,
};

const REQUEST_TYPE_LABEL: Record<ModerationRequestType, string> = {
  [ModerationRequestType.NEW_SHOP_SUBMISSION]: 'Đăng ký quán mới',
  [ModerationRequestType.CLAIM_EXISTING_SHOP]: 'Nhận quyền sở hữu quán',
  [ModerationRequestType.UPDATE_SHOP_INFO]: 'Cập nhật thông tin quán',
};

// Optional shop fields an admin may clear by sending null.
const CLEARABLE_SHOP_FIELDS = new Set([
  'coverImageUrl',
  'wifiPassword',
  'parkingInfo',
  'ownerAnnouncementMarkdown',
]);

const CANCELLABLE_STATUSES: ModerationStatus[] = [
  ModerationStatus.PENDING,
  ModerationStatus.NEEDS_REVISION,
];

// An update request must change something, and coordinates only move together.
function assertUpdatePayload(dto: UpdateShopInfoRequestDto) {
  if (Object.values(dto).every((value) => value === undefined)) {
    throw new BadRequestException('Không có thông tin nào cần cập nhật.');
  }
  if ((dto.lat === undefined) !== (dto.lng === undefined)) {
    throw new BadRequestException('Cần gửi cả vĩ độ (lat) và kinh độ (lng).');
  }
}

@Injectable()
export class ModerationService {
  // Resubmitted payloads are validated per request type, so they can't use the
  // route-level pipe; same options as main.ts keep the 400 error format identical.
  private readonly payloadValidator = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly cache: CacheService,
  ) {}

  // Notifications run after the transaction commits, so nobody is told about
  // a change that was rolled back.
  private async notifyAdminsOfRequest(
    request: ShopModerationRequest,
    title: string,
  ) {
    await this.notifications.notifyAdmins({
      type: 'MODERATION_NEW_REQUEST',
      title,
      body: await this.describeRequest(request),
      data: { requestId: request.id },
    });
  }

  private async notifyRequesterOfDecision(
    request: ShopModerationRequest,
    title: string,
    note?: string,
  ) {
    const label = await this.describeRequest(request);
    await this.notifications.notify([request.requesterId], {
      type: 'MODERATION_DECISION',
      title,
      body: note ? `${label}: ${note}` : label,
      data: { requestId: request.id, status: request.status },
    });
  }

  // e.g. 'Đăng ký quán mới "Nomi Coffee"'.
  private async describeRequest(request: ShopModerationRequest) {
    const payload = (request.submittedPayload ?? {}) as Record<string, unknown>;
    let shopName = typeof payload.name === 'string' ? payload.name : undefined;
    if (!shopName && request.targetShopId) {
      const shop = await this.prisma.coffeeShop.findUnique({
        where: { id: request.targetShopId },
        select: { name: true },
      });
      shopName = shop?.name;
    }
    const kind = REQUEST_TYPE_LABEL[request.requestType];
    return shopName ? `${kind} "${shopName}"` : kind;
  }

  async submitNewShop(requesterId: string, dto: SubmitNewShopDto) {
    const existingSlug = await this.prisma.coffeeShop.findUnique({
      where: { slug: dto.slug },
    });
    if (existingSlug) {
      throw new BadRequestException(
        `Slug "${dto.slug}" đã tồn tại trên bản đồ. Vui lòng chọn slug khác.`,
      );
    }

    const created = await this.prisma.shopModerationRequest.create({
      data: {
        requesterId,
        requestType: ModerationRequestType.NEW_SHOP_SUBMISSION,
        submittedPayload: dto as unknown as Prisma.InputJsonValue,
        status: ModerationStatus.PENDING,
      },
    });
    await this.notifyAdminsOfRequest(created, 'Có đơn đăng ký quán mới');
    return created;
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
    if (targetShop.ownerId === requesterId) {
      throw new ConflictException('Bạn đã là chủ sở hữu của quán này.');
    }
    if (targetShop.ownerId) {
      throw new ConflictException(
        'Quán này đã có chủ sở hữu được xác thực. Vui lòng liên hệ Admin nếu bạn là chủ quán thực sự.',
      );
    }

    const pendingClaim = await this.prisma.shopModerationRequest.findFirst({
      where: {
        requesterId,
        targetShopId,
        requestType: ModerationRequestType.CLAIM_EXISTING_SHOP,
        status: ModerationStatus.PENDING,
      },
      select: { id: true },
    });
    if (pendingClaim) {
      throw new ConflictException(
        'Bạn đã gửi yêu cầu nhận quán này và đang chờ Admin xét duyệt.',
      );
    }

    const created = await this.prisma.shopModerationRequest.create({
      data: {
        requesterId,
        targetShopId,
        requestType: ModerationRequestType.CLAIM_EXISTING_SHOP,
        submittedPayload: dto as unknown as Prisma.InputJsonValue,
        status: ModerationStatus.PENDING,
      },
    });
    await this.notifyAdminsOfRequest(
      created,
      'Có yêu cầu nhận quyền sở hữu quán',
    );
    return created;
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
    assertUpdatePayload(dto);

    const created = await this.prisma.shopModerationRequest.create({
      data: {
        requesterId,
        targetShopId: shopId,
        requestType: ModerationRequestType.UPDATE_SHOP_INFO,
        submittedPayload: dto as unknown as Prisma.InputJsonValue,
        status: ModerationStatus.PENDING,
      },
    });
    await this.notifyAdminsOfRequest(
      created,
      'Chủ quán gửi cập nhật thông tin',
    );
    return created;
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

  // Owner edits a request the admin sent back, which returns it to the review queue.
  async resubmitRequest(
    requesterId: string,
    requesterRole: UserRole,
    requestId: string,
    body: unknown,
  ) {
    const request = await this.prisma.shopModerationRequest.findUnique({
      where: { id: requestId },
    });
    if (!request || request.requesterId !== requesterId) {
      throw new NotFoundException('Không tìm thấy đơn xét duyệt của bạn.');
    }
    if (request.status !== ModerationStatus.NEEDS_REVISION) {
      throw new ConflictException(
        'Chỉ có thể chỉnh sửa đơn đang ở trạng thái Cần bổ sung (NEEDS_REVISION).',
      );
    }

    const payload: object = await this.payloadValidator.transform(body, {
      type: 'body',
      metatype: PAYLOAD_DTO_BY_TYPE[request.requestType],
    });

    if (request.requestType === ModerationRequestType.NEW_SHOP_SUBMISSION) {
      const { slug } = payload as SubmitNewShopDto;
      const existingSlug = await this.prisma.coffeeShop.findUnique({
        where: { slug },
        select: { id: true },
      });
      if (existingSlug) {
        throw new BadRequestException(
          `Slug "${slug}" đã tồn tại trên bản đồ. Vui lòng chọn slug khác.`,
        );
      }
    }

    if (request.requestType === ModerationRequestType.UPDATE_SHOP_INFO) {
      assertUpdatePayload(payload as UpdateShopInfoRequestDto);
    }
    if (
      request.requestType === ModerationRequestType.UPDATE_SHOP_INFO &&
      request.targetShopId &&
      requesterRole !== UserRole.ADMIN
    ) {
      const shop = await this.prisma.coffeeShop.findUnique({
        where: { id: request.targetShopId },
        select: { ownerId: true },
      });
      if (shop?.ownerId !== requesterId) {
        throw new ForbiddenException(
          'Bạn không còn là chủ sở hữu đã xác thực của quán này.',
        );
      }
    }

    const resubmitted = await this.prisma.$transaction(async (tx) => {
      const locked = await tx.shopModerationRequest.updateMany({
        where: { id: requestId, status: ModerationStatus.NEEDS_REVISION },
        data: {
          submittedPayload: payload as Prisma.InputJsonValue,
          status: ModerationStatus.PENDING,
        },
      });
      if (locked.count === 0) {
        throw new ConflictException(
          'Đơn đã được xử lý hoặc gửi lại trước đó. Vui lòng tải lại danh sách.',
        );
      }

      await tx.moderationAuditLog.create({
        data: {
          requestId,
          actorId: requesterId,
          previousStatus: ModerationStatus.NEEDS_REVISION,
          newStatus: ModerationStatus.PENDING,
          comment: 'Chủ quán đã chỉnh sửa và gửi lại đơn.',
        },
      });

      return tx.shopModerationRequest.findUniqueOrThrow({
        where: { id: requestId },
      });
    });
    await this.notifyAdminsOfRequest(
      resubmitted,
      'Chủ quán đã bổ sung và gửi lại đơn',
    );
    return resubmitted;
  }

  async cancelRequest(requesterId: string, requestId: string) {
    const request = await this.prisma.shopModerationRequest.findUnique({
      where: { id: requestId },
      select: { requesterId: true, status: true },
    });
    if (!request || request.requesterId !== requesterId) {
      throw new NotFoundException('Không tìm thấy đơn xét duyệt của bạn.');
    }
    if (!CANCELLABLE_STATUSES.includes(request.status)) {
      throw new ConflictException(
        'Chỉ có thể rút đơn đang chờ duyệt hoặc đang cần bổ sung.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.shopModerationRequest.updateMany({
        where: { id: requestId, status: { in: CANCELLABLE_STATUSES } },
        data: { status: ModerationStatus.CANCELLED },
      });
      if (locked.count === 0) {
        throw new ConflictException(
          'Đơn vừa được Admin xử lý nên không thể rút lại.',
        );
      }

      await tx.moderationAuditLog.create({
        data: {
          requestId,
          actorId: requesterId,
          previousStatus: request.status,
          newStatus: ModerationStatus.CANCELLED,
          comment: 'Chủ quán đã rút lại đơn.',
        },
      });

      return tx.shopModerationRequest.findUniqueOrThrow({
        where: { id: requestId },
      });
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
            // Lets the admin compare the current pin with a requested move.
            latitude: true,
            longitude: true,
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

    const approved = await this.prisma.$transaction(async (tx) => {
      // Lock the request to PENDING -> APPROVED atomically so a double submit cannot apply it twice.
      const locked = await tx.shopModerationRequest.updateMany({
        where: { id: requestId, status: ModerationStatus.PENDING },
        data: { status: ModerationStatus.APPROVED },
      });
      if (locked.count === 0) {
        throw new NotFoundException(
          'Yêu cầu xét duyệt không tồn tại hoặc đã được xử lý trước đó.',
        );
      }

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

        const slugTaken = await tx.coffeeShop.findUnique({
          where: { slug: payload.slug },
          select: { id: true },
        });
        if (slugTaken) {
          throw new ConflictException(
            `Slug "${payload.slug}" đã được quán khác sử dụng trong lúc chờ duyệt. Vui lòng từ chối đơn và yêu cầu chủ quán gửi lại.`,
          );
        }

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
            galleryImages: Array.isArray(payload.galleryImages)
              ? payload.galleryImages
              : [],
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
        // Never silently take a shop away from an existing verified owner.
        const claimed = await tx.coffeeShop.updateMany({
          where: {
            id: request.targetShopId,
            OR: [{ ownerId: null }, { ownerId: request.requesterId }],
          },
          data: { ownerId: request.requesterId },
        });
        if (claimed.count === 0) {
          throw new ConflictException(
            'Quán này đã thuộc về một chủ sở hữu khác. Vui lòng từ chối đơn claim hoặc gỡ quyền chủ cũ trước.',
          );
        }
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
              ...(payload.name !== undefined && { name: payload.name }),
              ...(payload.addressLine !== undefined && {
                addressLine: payload.addressLine,
              }),
              ...(payload.district !== undefined && {
                district: payload.district,
              }),
              ...(payload.lat !== undefined &&
                payload.lng !== undefined && {
                  latitude: Number(payload.lat),
                  longitude: Number(payload.lng),
                }),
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

          if (payload.lat !== undefined && payload.lng !== undefined) {
            await this.setShopLocation(
              tx,
              request.targetShopId,
              Number(payload.lat),
              Number(payload.lng),
            );
          }

          if (
            Array.isArray(payload.signatureDrinks) &&
            payload.signatureDrinks.length > 0
          ) {
            // Only replace signature items; keep the rest of the menu.
            await tx.shopMenuItem.deleteMany({
              where: { shopId: request.targetShopId, category: 'SIGNATURE' },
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
    await this.cache.invalidateShops();
    await this.notifyRequesterOfDecision(
      approved,
      'Đơn của bạn đã được duyệt 🎉',
      dto.adminNotes,
    );
    return approved;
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

    const rejected = await this.prisma.$transaction(async (tx) => {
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
    await this.notifyRequesterOfDecision(
      rejected,
      'Đơn của bạn không được duyệt',
      dto.rejectionReason,
    );
    return rejected;
  }

  async requestRevision(
    requestId: string,
    adminId: string,
    dto: AdminRequestRevisionDto,
  ) {
    const revised = await this.prisma.$transaction(async (tx) => {
      const locked = await tx.shopModerationRequest.updateMany({
        where: { id: requestId, status: ModerationStatus.PENDING },
        data: {
          status: ModerationStatus.NEEDS_REVISION,
          adminReviewerId: adminId,
          rejectionOrRevisionReason: dto.revisionReason,
          reviewedAt: new Date(),
        },
      });
      if (locked.count === 0) {
        throw new NotFoundException(
          'Yêu cầu xét duyệt không tồn tại hoặc đã được xử lý.',
        );
      }

      await tx.moderationAuditLog.create({
        data: {
          requestId,
          actorId: adminId,
          previousStatus: ModerationStatus.PENDING,
          newStatus: ModerationStatus.NEEDS_REVISION,
          comment: dto.revisionReason,
        },
      });

      return tx.shopModerationRequest.findUniqueOrThrow({
        where: { id: requestId },
      });
    });
    await this.notifyRequesterOfDecision(
      revised,
      'Admin yêu cầu bổ sung hồ sơ',
      dto.revisionReason,
    );
    return revised;
  }

  async getRequestAuditLogs(requestId: string) {
    const request = await this.prisma.shopModerationRequest.findUnique({
      where: { id: requestId },
      select: { id: true },
    });
    if (!request) {
      throw new NotFoundException('Không tìm thấy yêu cầu xét duyệt.');
    }

    return this.prisma.moderationAuditLog.findMany({
      where: { requestId },
      include: {
        actor: { select: { id: true, fullName: true, role: true } },
      },
      orderBy: { createdAt: 'asc' },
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

    const tagIds = await this.resolveTagIdsOrThrow(dto.tagCodes);
    // A new shop has no reviews yet, so its overall score is the editorial score.
    const { overallExperienceScore } = computeShopScores(
      {
        drink: dto.drinkScore,
        service: dto.serviceScore,
        space: dto.spaceScore,
      },
      { drinkAvg: null, serviceAvg: null, spaceAvg: null, count: 0 },
    );

    const newShop = await this.prisma.$transaction(async (tx) => {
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
          parkingInfo: dto.parkingInfo || null,
          coverImageUrl: dto.coverImageUrl || null,
          galleryImages: dto.galleryImages ?? [],
          hasCarParking: Boolean(dto.hasCarParking),
          isPetFriendly: Boolean(dto.isPetFriendly),
          editorialDrinkScore: dto.drinkScore,
          editorialServiceScore: dto.serviceScore,
          editorialSpaceScore: dto.spaceScore,
          overallExperienceScore,
          shortSummary: dto.shortSummary,
          editorialMarkdown: dto.editorialMarkdown,
          originType: ShopOriginType.ADMIN_SEEDED,
          status: ShopStatus.PUBLISHED,
          publishedAt: new Date(),
        },
      });

      await this.setShopLocation(tx, createdShop.id, dto.lat, dto.lng);
      if (dto.signatureDrinks?.length) {
        await this.replaceSignatureMenu(
          tx,
          createdShop.id,
          dto.signatureDrinks,
          Math.round((dto.priceMin + dto.priceMax) / 2),
        );
      }
      if (tagIds.length > 0) {
        await this.replaceShopTags(tx, createdShop.id, tagIds);
      }

      return createdShop;
    });
    await this.cache.invalidateShops();
    return newShop;
  }

  // Admin edit of an existing shop (content, photos, hours, scores, location).
  async adminUpdateShop(shopId: string, dto: AdminUpdateShopDto) {
    const defined = Object.entries(dto).filter(([, v]) => v !== undefined);
    if (defined.length === 0) {
      throw new BadRequestException('Không có thông tin nào cần cập nhật.');
    }
    const nullNotAllowed = defined
      .filter(([key, v]) => v === null && !CLEARABLE_SHOP_FIELDS.has(key))
      .map(([key]) => key);
    if (nullNotAllowed.length > 0) {
      throw new BadRequestException(
        `Không thể xoá trống các trường: ${nullNotAllowed.join(', ')}`,
      );
    }
    if ((dto.lat === undefined) !== (dto.lng === undefined)) {
      throw new BadRequestException('Cần gửi cả vĩ độ (lat) và kinh độ (lng).');
    }

    const shop = await this.prisma.coffeeShop.findUnique({
      where: { id: shopId },
    });
    if (!shop) {
      throw new NotFoundException('Không tìm thấy quán cà phê.');
    }

    const priceMin = dto.priceMin ?? shop.priceMin;
    const priceMax = dto.priceMax ?? shop.priceMax;
    if (priceMin > priceMax) {
      throw new BadRequestException(
        'Giá thấp nhất không được lớn hơn giá cao nhất.',
      );
    }
    const tagIds =
      dto.tagCodes !== undefined
        ? await this.resolveTagIdsOrThrow(dto.tagCodes)
        : undefined;
    const openTime = dto.openTime ?? shop.openTime;
    const closeTime = dto.closeTime ?? shop.closeTime;
    const scoresChanged =
      dto.drinkScore !== undefined ||
      dto.serviceScore !== undefined ||
      dto.spaceScore !== undefined;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.coffeeShop.update({
        where: { id: shopId },
        data: {
          name: dto.name,
          addressLine: dto.addressLine,
          district: dto.district,
          latitude: dto.lat,
          longitude: dto.lng,
          openTime: dto.openTime,
          closeTime: dto.closeTime,
          ...((dto.openTime !== undefined || dto.closeTime !== undefined) && {
            openingHours: `${openTime} - ${closeTime}`,
          }),
          closedDays: dto.closedDays,
          priceMin: dto.priceMin,
          priceMax: dto.priceMax,
          wifiPassword: dto.wifiPassword,
          parkingInfo: dto.parkingInfo,
          hasCarParking: dto.hasCarParking,
          isPetFriendly: dto.isPetFriendly,
          shortSummary: dto.shortSummary,
          editorialMarkdown: dto.editorialMarkdown,
          ownerAnnouncementMarkdown: dto.ownerAnnouncementMarkdown,
          coverImageUrl: dto.coverImageUrl,
          galleryImages: dto.galleryImages,
          editorialDrinkScore: dto.drinkScore,
          editorialServiceScore: dto.serviceScore,
          editorialSpaceScore: dto.spaceScore,
        },
      });

      if (dto.lat !== undefined && dto.lng !== undefined) {
        await this.setShopLocation(tx, shopId, dto.lat, dto.lng);
      }
      if (tagIds !== undefined) {
        await this.replaceShopTags(tx, shopId, tagIds);
      }
      if (dto.signatureDrinks !== undefined) {
        await this.replaceSignatureMenu(
          tx,
          shopId,
          dto.signatureDrinks,
          Math.round((priceMin + priceMax) / 2),
        );
      }
      if (scoresChanged) {
        // Same blend as reviews: editorial scores mixed with community averages.
        const editorial = await lockShopForScoring(tx, shopId);
        await recalculateShopScores(tx, shopId, editorial);
      }

      return tx.coffeeShop.findUniqueOrThrow({
        where: { id: shopId },
        include: {
          tags: { include: { tag: true }, orderBy: { isPrimaryStyle: 'desc' } },
          menuItems: true,
          owner: { select: { id: true, fullName: true, email: true } },
        },
      });
    });
    await this.cache.invalidateShops();
    return updated;
  }

  // Style tag ids in the order given (the first one becomes the primary style).
  private async resolveTagIdsOrThrow(codes?: string[]): Promise<number[]> {
    if (!codes || codes.length === 0) return [];
    const unique = [...new Set(codes)];
    const tags = await this.prisma.styleTag.findMany({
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

  private async replaceShopTags(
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

  // Replaces only SIGNATURE items; the rest of the menu is kept.
  private async replaceSignatureMenu(
    tx: Prisma.TransactionClient,
    shopId: string,
    drinkNames: string[],
    price: number,
  ) {
    await tx.shopMenuItem.deleteMany({
      where: { shopId, category: 'SIGNATURE' },
    });
    if (drinkNames.length === 0) return;
    await tx.shopMenuItem.createMany({
      data: drinkNames.map((name) => ({
        shopId,
        name,
        category: 'SIGNATURE',
        price,
        isMustTry: true,
      })),
    });
  }

  // Prisma can't write the PostGIS column; longitude comes first.
  private async setShopLocation(
    tx: Prisma.TransactionClient,
    shopId: string,
    lat: number,
    lng: number,
  ) {
    await tx.$executeRaw`
      UPDATE coffee_shops
      SET location = ST_SetSRID(ST_MakePoint(${Number(lng)}, ${Number(lat)}), 4326)::geography
      WHERE id = ${shopId}::uuid;
    `;
  }

  // List all shops for Admin Catalog & Merchant Claim search.
  async listAllShopsForCatalog(viewerRole: UserRole, q?: string) {
    const keyword = q?.trim();
    const shops = await this.prisma.coffeeShop.findMany({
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

    if (viewerRole === UserRole.ADMIN) {
      return shops;
    }
    // Owners only use this list to find shops to claim; hide other owners' emails.
    return shops.map((shop) =>
      shop.owner ? { ...shop, owner: { ...shop.owner, email: null } } : shop,
    );
  }

  // Update shop visibility status.
  async adminUpdateShopStatus(shopId: string, dto: AdminUpdateShopStatusDto) {
    const shop = await this.prisma.coffeeShop.findUnique({
      where: { id: shopId },
    });
    if (!shop) {
      throw new NotFoundException('Không tìm thấy quán cà phê.');
    }

    const updated = await this.prisma.coffeeShop.update({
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
    await this.cache.invalidateShops();
    return updated;
  }
}
