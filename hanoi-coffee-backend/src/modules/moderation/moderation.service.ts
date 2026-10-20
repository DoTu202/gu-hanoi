import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  ModerationRequestType,
  ModerationStatus,
  Prisma,
  ShopOriginType,
  ShopStatus,
} from '@prisma/client';
import {
  SubmitNewShopDto,
  ClaimExistingShopDto,
  AdminApproveRequestDto,
  AdminRejectRequestDto,
} from './dto/moderation.dto.js';

@Injectable()
export class ModerationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 1. CHỦ QUÁN: Gửi hồ sơ đăng ký quán mới lên hàng đợi xét duyệt
   */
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

  /**
   * 2. CHỦ QUÁN: Gửi yêu cầu nhận quyền sở hữu (Claim) 1 trong 75 quán đã có sẵn
   */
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

  /**
   * 3. CHỦ QUÁN: Xem danh sách các đơn mình đã gửi
   */
  async getMyRequests(requesterId: string) {
    return this.prisma.shopModerationRequest.findMany({
      where: { requesterId },
      include: {
        targetShop: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * 4. ADMIN: Xem danh sách các yêu cầu đang chờ duyệt (PENDING)
   */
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

  /**
   * 5. ADMIN: Phê duyệt yêu cầu (Chạy toàn bộ trong Prisma Interactive Transaction)
   */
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

      // TRƯỜNG HỢP A: Duyệt quán mới -> Tạo bản ghi coffee_shops + cập nhật tọa độ PostGIS
      if (request.requestType === ModerationRequestType.NEW_SHOP_SUBMISSION) {
        const overallScore = Number(
          (
            dto.drinkScore * 0.45 +
            dto.serviceScore * 0.35 +
            dto.spaceScore * 0.2
          ).toFixed(1),
        );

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
            hasCarParking: Boolean(payload.hasCarParking),
            isPetFriendly: Boolean(payload.isPetFriendly),
            editorialDrinkScore: dto.drinkScore,
            editorialServiceScore: dto.serviceScore,
            editorialSpaceScore: dto.spaceScore,
            overallExperienceScore: overallScore,
            shortSummary: payload.shortSummary,
            editorialMarkdown: dto.editorialMarkdown,
            originType: ShopOriginType.OWNER_SUBMITTED,
            status: ShopStatus.PUBLISHED,
            publishedAt: new Date(),
          },
        });

        publishedShopId = createdShop.id;

        // Ghi tọa độ không gian PostGIS (Kinh độ lng trước, Vĩ độ lat sau!)
        await tx.$executeRaw`
          UPDATE coffee_shops
          SET location = ST_SetSRID(ST_MakePoint(${Number(payload.lng)}, ${Number(payload.lat)}), 4326)::geography
          WHERE id = ${createdShop.id}::uuid;
        `;
      }

      // TRƯỜNG HỢP B: Duyệt nhận chủ quyền quán đã có sẵn (CLAIM_EXISTING_SHOP)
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

      // Cập nhật trạng thái đơn sang APPROVED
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

      // Ghi sổ Audit Log minh bạch
      await tx.moderationAuditLog.create({
        data: {
          requestId,
          actorId: adminId,
          previousStatus: ModerationStatus.PENDING,
          newStatus: ModerationStatus.APPROVED,
          comment:
            dto.adminNotes ||
            'Đã thẩm định đạt chuẩn chất lượng đồ uống và dịch vụ.',
        },
      });

      return updatedRequest;
    });
  }

  /**
   * 6. ADMIN: Từ chối yêu cầu kèm lý do cụ thể cho Chủ quán
   */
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
}
