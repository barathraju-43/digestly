ALTER TABLE "UserSetting"
ADD COLUMN "forwardingHandle" TEXT;

CREATE UNIQUE INDEX "UserSetting_forwardingHandle_key" ON "UserSetting"("forwardingHandle");
