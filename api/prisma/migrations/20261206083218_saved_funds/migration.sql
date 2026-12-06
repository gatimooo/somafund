-- CreateTable
CREATE TABLE "SavedFund" (
    "userId" INTEGER NOT NULL,
    "fundId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedFund_pkey" PRIMARY KEY ("userId","fundId")
);

-- AddForeignKey
ALTER TABLE "SavedFund" ADD CONSTRAINT "SavedFund_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedFund" ADD CONSTRAINT "SavedFund_fundId_fkey" FOREIGN KEY ("fundId") REFERENCES "Fund"("id") ON DELETE CASCADE ON UPDATE CASCADE;
