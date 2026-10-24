import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  UserRole,
  WifiQuality,
  SeatingComfort,
  PowerOutletLevel,
  NoiseLevel,
} from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import * as bcrypt from 'bcrypt';

// KHỞI TẠO PRISMA 7 VỚI DRIVER ADAPTER (@prisma/adapter-pg)
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('Thiếu biến môi trường DATABASE_URL trong file .env!');
}
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log(
    'Bắt đầu nạp dữ liệu mẫu (3 Roles + 7 Style Tags + 75 Quán Hà Nội)...',
  );

  // 1. Khởi tạo sẵn 3 tài khoản đại diện cho 3 vai trò để test ngay lập tức
  const defaultPasswordHash = await bcrypt.hash('Password@123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@hanoicoffee.vn' },
    update: {},
    create: {
      email: 'admin@hanoicoffee.vn',
      passwordHash: defaultPasswordHash,
      fullName: 'BeMyCoffee Curator Admin',
      role: UserRole.ADMIN,
      isVerifiedOwner: true,
    },
  });

  const sampleOwner = await prisma.user.upsert({
    where: { email: 'owner@hanoicoffee.vn' },
    update: {},
    create: {
      email: 'owner@hanoicoffee.vn',
      passwordHash: defaultPasswordHash,
      fullName: 'Chủ Quán Nomi & Specialty',
      role: UserRole.SHOP_OWNER,
      businessName: 'Nomi Coffee Roastery Co.',
      socialOrLicenseUrl: 'https://www.instagram.com/mhtu202/',
      isVerifiedOwner: true,
    },
  });

  const sampleUser = await prisma.user.upsert({
    where: { email: 'user@hanoicoffee.vn' },
    update: {},
    create: {
      email: 'user@hanoicoffee.vn',
      passwordHash: defaultPasswordHash,
      fullName: 'Tú Đỗ Minh (Coffee Lover)',
      role: UserRole.USER,
      tasteProfile: {
        create: {
          preferredDistricts: ['Ba Đình', 'Hoàn Kiếm', 'Tây Hồ', 'Đống Đa'],
          preferredStyles: ['SPECIALTY', 'WORK_STUDY', 'MATCHA_TEA'],
          favoriteDrinks: ['Cold Brew', 'Pour Over', 'Matcha Coldwhisk'],
          needsWorkTable: true,
        },
      },
    },
  });

  console.log(`Đã tạo 3 tài khoản mẫu (Mật khẩu chung: Password@123):`);
  console.log(`   - ADMIN      : ${admin.email}`);
  console.log(`   - SHOP_OWNER : ${sampleOwner.email}`);
  console.log(`   - USER       : ${sampleUser.email}`);

  // 2. 7 Styles
  const styleDefinitions = [
    {
      code: 'SPECIALTY',
      nameVi: 'Specialty & Roastery',
      iconName: 'coffee-bean',
      markerColor: '#4A2C11',
    },
    {
      code: 'MATCHA_TEA',
      nameVi: 'Ceremonial Matcha & Tea',
      iconName: 'leaf',
      markerColor: '#2E6F40',
    },
    {
      code: 'BAKERY_BRUNCH',
      nameVi: 'Artisan Bakery & Brunch',
      iconName: 'croissant',
      markerColor: '#D97706',
    },
    {
      code: 'WORK_STUDY',
      nameVi: 'Workdate & Chạy Deadline',
      iconName: 'laptop',
      markerColor: '#2563EB',
    },
    {
      code: 'VILLA_GARDEN',
      nameVi: 'Biệt Thự Cổ & Sân Vườn',
      iconName: 'tree',
      markerColor: '#059669',
    },
    {
      code: 'HIDDEN_ALLEY',
      nameVi: 'Hidden Ngõ Nhỏ & Tập Thể',
      iconName: 'compass',
      markerColor: '#7C3AED',
    },
    {
      code: 'CAFE_WINE',
      nameVi: 'Cafe & Wine / Cocktail',
      iconName: 'wine-glass',
      markerColor: '#9D174D',
    },
  ];

  const tagMap = new Map<string, number>();
  for (const item of styleDefinitions) {
    const tag = await prisma.styleTag.upsert({
      where: { code: item.code },
      update: {
        nameVi: item.nameVi,
        iconName: item.iconName,
        markerColor: item.markerColor,
      },
      create: item,
    });
    tagMap.set(item.code, tag.id);
  }

  // 3. Đọc file seed_cfShops.json và nạp từng quán kèm tọa độ PostGIS + hình ảnh
  const candidatePaths = [
    path.join(process.cwd(), 'src', 'prisma', 'seed_cfShops.json'),
    path.join(process.cwd(), 'prisma', 'seed_cfShops.json'),
  ];
  const jsonPath = candidatePaths.find((p) => fs.existsSync(p));
  if (!jsonPath) {
    throw new Error(
      `Không tìm thấy file seed_cfShops.json trong thư mục src/prisma/ hoặc prisma/`,
    );
  }

  const shops = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const validSlugs = shops.map((s: { slug: string }) => s.slug);

  // Dọn dẹp các quán cũ không còn trong danh sách seed_cfShops.json
  await prisma.coffeeShop.deleteMany({
    where: {
      slug: { notIn: validSlugs },
    },
  });

  for (const shop of shops) {
    const overallScore = Number(
      (
        shop.drink_score * 0.45 +
        shop.service_score * 0.35 +
        shop.space_score * 0.2
      ).toFixed(1),
    );

    const markdownReview = [
      `### Trải Nghiệm Đồ Uống & Phục Vụ Tại ${shop.name}`,
      `- **Địa chỉ:** ${shop.address}, Quận ${shop.district}, Hà Nội`,
      `- **Giờ mở cửa:** ${shop.open_time} - ${shop.close_time} | **Mức giá:** ${shop.price_min.toLocaleString('vi-VN')}đ - ${shop.price_max.toLocaleString('vi-VN')}đ`,
      `- **Đánh giá trải nghiệm:** ${shop.short_summary}`,
      `- **Đồ uống nổi bật (Must-try):** ${shop.signature_drinks.join(', ')}`,
      `- **Nguồn tham khảo:** [Xem bài gốc trên Instagram](${shop.source_url})`,
    ].join('\n');

    const coverImageUrl: string | null = shop.cover_image_url || null;
    const galleryImages: string[] = Array.isArray(shop.gallery_images)
      ? shop.gallery_images
      : coverImageUrl
        ? [coverImageUrl]
        : [];

    const createdShop = await prisma.coffeeShop.upsert({
      where: { slug: shop.slug },
      update: {
        name: shop.name,
        addressLine: shop.address,
        district: shop.district,
        latitude: shop.lat,
        longitude: shop.lng,
        openingHours: `${shop.open_time} - ${shop.close_time}`,
        openTime: shop.open_time,
        closeTime: shop.close_time,
        closedDays: shop.closed_days,
        isOpen247: shop.open_time === '00:00' && shop.close_time === '23:59',
        priceMin: shop.price_min,
        priceMax: shop.price_max,
        wifiPassword: shop.wifi_pass || null,
        wifiQuality: shop.wifi_quality as WifiQuality,
        hasAc: shop.has_ac,
        hasCarParking: shop.has_car_parking,
        isPetFriendly: shop.is_pet_friendly,
        hasPastryOrFood: shop.has_pastry,
        seatingComfort: shop.seating_comfort as SeatingComfort,
        powerOutlets: shop.power_outlets as PowerOutletLevel,
        noiseLevel: shop.noise_level as NoiseLevel,
        editorialDrinkScore: shop.drink_score,
        editorialServiceScore: shop.service_score,
        editorialSpaceScore: shop.space_score,
        overallExperienceScore: overallScore,
        shortSummary: shop.short_summary,
        editorialMarkdown: markdownReview,
        sourceReferenceUrl: shop.source_url,
        coverImageUrl,
        galleryImages,
      },
      create: {
        approvedByAdminId: admin.id,
        name: shop.name,
        slug: shop.slug,
        addressLine: shop.address,
        district: shop.district,
        latitude: shop.lat,
        longitude: shop.lng,
        openingHours: `${shop.open_time} - ${shop.close_time}`,
        openTime: shop.open_time,
        closeTime: shop.close_time,
        closedDays: shop.closed_days,
        isOpen247: shop.open_time === '00:00' && shop.close_time === '23:59',
        priceMin: shop.price_min,
        priceMax: shop.price_max,
        wifiPassword: shop.wifi_pass || null,
        wifiQuality: shop.wifi_quality as WifiQuality,
        hasAc: shop.has_ac,
        hasCarParking: shop.has_car_parking,
        isPetFriendly: shop.is_pet_friendly,
        hasPastryOrFood: shop.has_pastry,
        seatingComfort: shop.seating_comfort as SeatingComfort,
        powerOutlets: shop.power_outlets as PowerOutletLevel,
        noiseLevel: shop.noise_level as NoiseLevel,
        editorialDrinkScore: shop.drink_score,
        editorialServiceScore: shop.service_score,
        editorialSpaceScore: shop.space_score,
        overallExperienceScore: overallScore,
        shortSummary: shop.short_summary,
        editorialMarkdown: markdownReview,
        sourceReferenceUrl: shop.source_url,
        coverImageUrl,
        galleryImages,
        publishedAt: new Date(),
      },
    });

    // QUAN TRỌNG: Cập nhật cột không gian PostGIS (Kinh độ lng đứng trước, Vĩ độ lat đứng sau!)
    await prisma.$executeRaw`
      UPDATE coffee_shops
      SET location = ST_SetSRID(ST_MakePoint(${Number(shop.lng)}, ${Number(shop.lat)}), 4326)::geography
      WHERE id = ${createdShop.id}::uuid;
    `;

    // Xóa menu cũ (nếu chạy lại seed) và tạo lại danh sách món Signature
    await prisma.shopMenuItem.deleteMany({ where: { shopId: createdShop.id } });
    await prisma.shopMenuItem.createMany({
      data: shop.signature_drinks.map((drinkName: string, idx: number) => ({
        shopId: createdShop.id,
        name: drinkName,
        category: 'SIGNATURE',
        price: Math.round((shop.price_min + shop.price_max) / 2),
        isMustTry: true,
        imageUrl: galleryImages[(idx + 1) % Math.max(galleryImages.length, 1)] || coverImageUrl,
      })),
    });

    // Gắn thẻ phong cách (Tag đầu tiên là Primary Style để hiển thị màu Marker trên bản đồ)
    for (let i = 0; i < shop.styles.length; i++) {
      const tagId = tagMap.get(shop.styles[i]);
      if (tagId) {
        await prisma.coffeeShopTag.upsert({
          where: { shopId_tagId: { shopId: createdShop.id, tagId } },
          update: { isPrimaryStyle: i === 0 },
          create: { shopId: createdShop.id, tagId, isPrimaryStyle: i === 0 },
        });
      }
    }
  }

  console.log(
    `Hoàn tất nạp ${shops.length} quán cà phê Hà Nội cùng tọa độ không gian PostGIS!`,
  );
}

main()
  .catch((e) => {
    console.error('Lỗi khi chạy seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
