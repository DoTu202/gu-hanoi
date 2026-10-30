-- AlterTable
ALTER TABLE "coffee_shops" ADD COLUMN     "bean_origin_note" VARCHAR(200),
ADD COLUMN     "brew_methods" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "roasts_in_house" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "strengths" TEXT[] DEFAULT ARRAY[]::TEXT[];
