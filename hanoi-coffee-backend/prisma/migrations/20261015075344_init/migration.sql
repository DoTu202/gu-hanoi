-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "postgis";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'SHOP_OWNER', 'ADMIN');

-- CreateEnum
CREATE TYPE "AuthProvider" AS ENUM ('LOCAL', 'GOOGLE', 'PHONE');

-- CreateEnum
CREATE TYPE "ShopOriginType" AS ENUM ('ADMIN_SEEDED', 'OWNER_SUBMITTED');

-- CreateEnum
CREATE TYPE "ShopStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'NEEDS_REVISION', 'PUBLISHED', 'REJECTED', 'TEMPORARILY_CLOSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ModerationRequestType" AS ENUM ('NEW_SHOP_SUBMISSION', 'CLAIM_EXISTING_SHOP', 'UPDATE_SHOP_INFO');

-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "WifiQuality" AS ENUM ('GOOD', 'MEDIUM', 'POOR', 'NONE');

-- CreateEnum
CREATE TYPE "SeatingComfort" AS ENUM ('HIGH_TABLE_WORK', 'ERGONOMIC_SOFA_AND_DESK', 'ERGONOMIC_MIXED', 'HIGH_TABLE_AND_ATTIC', 'BALCONY_AND_INDOOR', 'BAR_AND_GARDEN', 'BAR_AND_COMPACT', 'COMPACT_COZY', 'LOW_CHILL_CHAIR');

-- CreateEnum
CREATE TYPE "PowerOutletLevel" AS ENUM ('MANY', 'MEDIUM', 'FEW', 'NONE');

-- CreateEnum
CREATE TYPE "NoiseLevel" AS ENUM ('QUIET', 'MODERATE', 'LIVELY');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(20),
    "password_hash" VARCHAR(255),
    "full_name" VARCHAR(150) NOT NULL,
    "avatar_url" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "auth_provider" "AuthProvider" NOT NULL DEFAULT 'LOCAL',
    "google_id" TEXT,
    "phone_verified" BOOLEAN NOT NULL DEFAULT false,
    "business_name" VARCHAR(255),
    "social_or_license_url" TEXT,
    "is_verified_owner" BOOLEAN NOT NULL DEFAULT false,
    "hashed_refresh_token" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_taste_profiles" (
    "user_id" UUID NOT NULL,
    "preferred_districts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "preferred_styles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "favorite_drinks" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "needs_car_parking" BOOLEAN NOT NULL DEFAULT false,
    "needs_work_table" BOOLEAN NOT NULL DEFAULT false,
    "needs_pet_friendly" BOOLEAN NOT NULL DEFAULT false,
    "max_price_preference" INTEGER NOT NULL DEFAULT 100000,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "user_taste_profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "style_tags" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name_vi" VARCHAR(100) NOT NULL,
    "icon_name" VARCHAR(50),
    "marker_color" VARCHAR(20) NOT NULL DEFAULT '#6F4E37',

    CONSTRAINT "style_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coffee_shops" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "owner_id" UUID,
    "approved_by_admin_id" UUID,
    "name" VARCHAR(255) NOT NULL,
    "slug" VARCHAR(255) NOT NULL,
    "address_line" TEXT NOT NULL,
    "district" VARCHAR(100) NOT NULL,
    "alley_directions_note" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "location" geography(Point, 4326),
    "opening_hours" VARCHAR(150) NOT NULL,
    "open_time" VARCHAR(10) NOT NULL DEFAULT '07:30',
    "close_time" VARCHAR(10) NOT NULL DEFAULT '22:00',
    "closed_days" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_open_24_7" BOOLEAN NOT NULL DEFAULT false,
    "price_min" INTEGER NOT NULL DEFAULT 30000,
    "price_max" INTEGER NOT NULL DEFAULT 70000,
    "wifi_password" VARCHAR(100),
    "wifi_quality" "WifiQuality" NOT NULL DEFAULT 'GOOD',
    "has_ac" BOOLEAN NOT NULL DEFAULT true,
    "has_car_parking" BOOLEAN NOT NULL DEFAULT false,
    "is_pet_friendly" BOOLEAN NOT NULL DEFAULT false,
    "allow_outdoor_smoking" BOOLEAN NOT NULL DEFAULT true,
    "has_pastry_or_food" BOOLEAN NOT NULL DEFAULT false,
    "parking_info" TEXT,
    "seating_comfort" "SeatingComfort" NOT NULL DEFAULT 'ERGONOMIC_MIXED',
    "power_outlets" "PowerOutletLevel" NOT NULL DEFAULT 'MEDIUM',
    "noise_level" "NoiseLevel" NOT NULL DEFAULT 'QUIET',
    "editorial_drink_score" DOUBLE PRECISION NOT NULL DEFAULT 8.5,
    "editorial_service_score" DOUBLE PRECISION NOT NULL DEFAULT 8.5,
    "editorial_space_score" DOUBLE PRECISION NOT NULL DEFAULT 8.5,
    "community_drink_avg" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "community_service_avg" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "community_space_avg" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "total_reviews_count" INTEGER NOT NULL DEFAULT 0,
    "overall_experience_score" DOUBLE PRECISION NOT NULL DEFAULT 8.5,
    "short_summary" VARCHAR(300) NOT NULL,
    "editorial_markdown" TEXT NOT NULL,
    "owner_announcement_markdown" TEXT,
    "source_reference_url" TEXT,
    "cover_image_url" TEXT,
    "gallery_images" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "origin_type" "ShopOriginType" NOT NULL DEFAULT 'ADMIN_SEEDED',
    "status" "ShopStatus" NOT NULL DEFAULT 'PUBLISHED',
    "published_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "coffee_shops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coffee_shop_tags" (
    "shop_id" UUID NOT NULL,
    "tag_id" INTEGER NOT NULL,
    "is_primary_style" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "coffee_shop_tags_pkey" PRIMARY KEY ("shop_id","tag_id")
);

-- CreateTable
CREATE TABLE "shop_menu_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "shop_id" UUID NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "category" VARCHAR(50) NOT NULL,
    "price" INTEGER,
    "description" TEXT,
    "is_must_try" BOOLEAN NOT NULL DEFAULT true,
    "image_url" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shop_menu_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shop_moderation_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "requester_id" UUID NOT NULL,
    "target_shop_id" UUID,
    "request_type" "ModerationRequestType" NOT NULL,
    "submitted_payload" JSONB NOT NULL,
    "admin_reviewer_id" UUID,
    "status" "ModerationStatus" NOT NULL DEFAULT 'PENDING',
    "admin_quality_notes" TEXT,
    "rejection_or_revision_reason" TEXT,
    "reviewed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "shop_moderation_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "moderation_audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "request_id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "previous_status" "ModerationStatus",
    "new_status" "ModerationStatus" NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "moderation_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "experience_reviews" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "shop_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "drink_rating" DOUBLE PRECISION NOT NULL,
    "service_rating" DOUBLE PRECISION NOT NULL,
    "space_rating" DOUBLE PRECISION NOT NULL,
    "ordered_items" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "visit_purpose" VARCHAR(50),
    "review_markdown" TEXT NOT NULL,
    "photos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_verified_visit" BOOLEAN NOT NULL DEFAULT false,
    "status" VARCHAR(20) NOT NULL DEFAULT 'PUBLISHED',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "experience_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_shop_interactions" (
    "id" BIGSERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "shop_id" UUID NOT NULL,
    "interaction_type" VARCHAR(30) NOT NULL,
    "dwell_time_seconds" INTEGER NOT NULL DEFAULT 0,
    "user_lat" DOUBLE PRECISION,
    "user_lng" DOUBLE PRECISION,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_shop_interactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "users_google_id_key" ON "users"("google_id");

-- CreateIndex
CREATE UNIQUE INDEX "style_tags_code_key" ON "style_tags"("code");

-- CreateIndex
CREATE UNIQUE INDEX "coffee_shops_slug_key" ON "coffee_shops"("slug");

-- CreateIndex
CREATE INDEX "idx_shops_published_score" ON "coffee_shops"("status", "district", "overall_experience_score" DESC);

-- CreateIndex
CREATE INDEX "idx_shops_location_gist" ON "coffee_shops" USING GIST ("location");

-- CreateIndex
CREATE INDEX "idx_moderation_pending" ON "shop_moderation_requests"("status", "created_at" ASC);

-- AddForeignKey
ALTER TABLE "user_taste_profiles" ADD CONSTRAINT "user_taste_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coffee_shops" ADD CONSTRAINT "coffee_shops_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coffee_shops" ADD CONSTRAINT "coffee_shops_approved_by_admin_id_fkey" FOREIGN KEY ("approved_by_admin_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coffee_shop_tags" ADD CONSTRAINT "coffee_shop_tags_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "coffee_shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coffee_shop_tags" ADD CONSTRAINT "coffee_shop_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "style_tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shop_menu_items" ADD CONSTRAINT "shop_menu_items_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "coffee_shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shop_moderation_requests" ADD CONSTRAINT "shop_moderation_requests_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shop_moderation_requests" ADD CONSTRAINT "shop_moderation_requests_target_shop_id_fkey" FOREIGN KEY ("target_shop_id") REFERENCES "coffee_shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shop_moderation_requests" ADD CONSTRAINT "shop_moderation_requests_admin_reviewer_id_fkey" FOREIGN KEY ("admin_reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_audit_logs" ADD CONSTRAINT "moderation_audit_logs_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "shop_moderation_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_audit_logs" ADD CONSTRAINT "moderation_audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experience_reviews" ADD CONSTRAINT "experience_reviews_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "coffee_shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experience_reviews" ADD CONSTRAINT "experience_reviews_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_shop_interactions" ADD CONSTRAINT "user_shop_interactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_shop_interactions" ADD CONSTRAINT "user_shop_interactions_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "coffee_shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;
