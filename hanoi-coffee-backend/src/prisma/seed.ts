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

// Initialize Prisma with the PostgreSQL driver adapter.
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('Thiếu biến môi trường DATABASE_URL trong file .env!');
}
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

/**
 * Three kinds of data:
 * - Reference data (style tags): the app needs it everywhere, production included.
 * - The shop catalog (95 shops from seed_cfShops.json): loaded with the demo data, or
 *   alone with `SEED_CATALOG=true`, which is allowed in production. It is then
 *   approved by the existing real ADMIN, so run `create-admin.ts` first.
 * - Demo accounts (3 accounts sharing the password Password@123): local dev and
 *   e2e only. They are skipped when NODE_ENV=production and can never be forced there,
 *   since a known ADMIN password would be a backdoor. `SEED_DEMO=false` skips them locally.
 *
 * The seed only inserts or updates. It never deletes shops, and it leaves shops that
 * already have an owner untouched, so re-running it can't wipe real data.
 */
function seedPlan(): { demo: boolean; catalog: boolean } {
  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction && process.env.SEED_DEMO === 'true') {
    throw new Error(
      'Không nạp dữ liệu demo trên production (tài khoản mật khẩu chung Password@123). Tạo Admin bằng create-admin.',
    );
  }
  const demo = !isProduction && process.env.SEED_DEMO !== 'false';
  return { demo, catalog: demo || process.env.SEED_CATALOG === 'true' };
}

async function main() {
  const plan = seedPlan();
  const tagMap = await seedStyleTags();
  console.log(`Đã nạp ${tagMap.size} phong cách quán (style tags).`);

  if (!plan.catalog) {
    console.log(
      'Bỏ qua tài khoản demo và danh mục quán (production hoặc SEED_DEMO=false). Nạp quán bằng SEED_CATALOG=true.',
    );
    return;
  }

  const adminId = plan.demo
    ? await seedDemoAccounts()
    : await findRealAdminId();
  await seedShops(adminId, tagMap);
}

/** The catalog without demo accounts is approved by an existing (real) admin. */
async function findRealAdminId(): Promise<string> {
  const admin = await prisma.user.findFirst({
    where: { role: UserRole.ADMIN, deletedAt: null },
    orderBy: { createdAt: 'asc' },
    select: { id: true, email: true },
  });
  if (!admin) {
    throw new Error(
      'Chưa có tài khoản Admin. Chạy `npm run admin:create` trước khi nạp danh mục quán.',
    );
  }
  console.log(`Danh mục quán được duyệt bởi Admin ${admin.email}.`);
  return admin.id;
}

async function seedDemoAccounts(): Promise<string> {
  // Create sample accounts for each role.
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
      emailVerifiedAt: new Date(),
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
      emailVerifiedAt: new Date(),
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
      emailVerifiedAt: new Date(),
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
  return admin.id;
}

async function seedStyleTags(): Promise<Map<string, number>> {
  // Seed the seven shop styles.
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
  return tagMap;
}

async function seedShops(adminId: string, tagMap: Map<string, number>) {
  // Load shops, PostGIS coordinates, and images from the seed file.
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
  let skippedOwned = 0;

  for (const shop of shops) {
    // A claimed shop belongs to its owner now: don't overwrite their hours,
    // Wi-Fi or photos, and don't replace their menu.
    const existing = await prisma.coffeeShop.findUnique({
      where: { slug: shop.slug },
      select: { ownerId: true },
    });
    if (existing?.ownerId) {
      skippedOwned += 1;
      continue;
    }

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
        approvedByAdminId: adminId,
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

    // PostGIS coordinates must be longitude, then latitude.
    await prisma.$executeRaw`
      UPDATE coffee_shops
      SET location = ST_SetSRID(ST_MakePoint(${Number(shop.lng)}, ${Number(shop.lat)}), 4326)::geography
      WHERE id = ${createdShop.id}::uuid;
    `;

    // Replace existing menu items with the seeded signature drinks.
    await prisma.shopMenuItem.deleteMany({ where: { shopId: createdShop.id } });
    await prisma.shopMenuItem.createMany({
      data: shop.signature_drinks.map((drinkName: string, idx: number) => ({
        shopId: createdShop.id,
        name: drinkName,
        category: 'SIGNATURE',
        price: Math.round((shop.price_min + shop.price_max) / 2),
        isMustTry: true,
        imageUrl:
          galleryImages[(idx + 1) % Math.max(galleryImages.length, 1)] ||
          coverImageUrl,
      })),
    });

    // The first tag sets the shop's primary map marker color.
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
    `Hoàn tất nạp ${shops.length - skippedOwned} quán cà phê Hà Nội cùng tọa độ không gian PostGIS` +
      (skippedOwned ? ` (bỏ qua ${skippedOwned} quán đã có chủ).` : '!'),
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
