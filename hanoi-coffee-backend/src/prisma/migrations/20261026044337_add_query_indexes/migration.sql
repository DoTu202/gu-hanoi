-- CreateIndex
CREATE INDEX "idx_shops_owner" ON "coffee_shops"("owner_id");

-- CreateIndex
CREATE INDEX "idx_reviews_shop_status_time" ON "experience_reviews"("shop_id", "status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_reviews_user_shop_time" ON "experience_reviews"("user_id", "shop_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_audit_logs_request" ON "moderation_audit_logs"("request_id");

-- CreateIndex
CREATE INDEX "idx_menu_items_shop" ON "shop_menu_items"("shop_id");

-- CreateIndex
CREATE INDEX "idx_moderation_requester" ON "shop_moderation_requests"("requester_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_moderation_target_shop" ON "shop_moderation_requests"("target_shop_id");

-- CreateIndex
CREATE INDEX "idx_interactions_user_type_time" ON "user_shop_interactions"("user_id", "interaction_type", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_interactions_shop" ON "user_shop_interactions"("shop_id");
