-- AlterTable
ALTER TABLE "coffee_shops" ADD COLUMN     "temporarily_closed_until" TIMESTAMPTZ,
ADD COLUMN     "temporary_closure_note" VARCHAR(300);

-- AlterTable
ALTER TABLE "experience_reviews" ADD COLUMN     "owner_reply" TEXT,
ADD COLUMN     "owner_reply_at" TIMESTAMPTZ;

-- CreateTable
CREATE TABLE "shop_change_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "shop_id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "action" VARCHAR(30) NOT NULL,
    "changes" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shop_change_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_shop_change_logs_shop_time" ON "shop_change_logs"("shop_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "shop_change_logs" ADD CONSTRAINT "shop_change_logs_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "coffee_shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shop_change_logs" ADD CONSTRAINT "shop_change_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
