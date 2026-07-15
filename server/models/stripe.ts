import { prisma } from '../lib/prisma';
import type { PurchaseRecord } from '../services/types';

export const stripePurchaseDataModel = async (userId: string) => {
  const purchaseData = await prisma.purchases.findFirst({
    where: {
      userId,
      status: 'PAID',
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return purchaseData;
};

export const stripeCreatePurchaseModel = async (purchaseRecord: PurchaseRecord, userId: string) => {
  const existingPurchase = await prisma.purchases.findFirst({
    where: {
      userId,
      status: 'PENDING',
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  if (existingPurchase) {
    return existingPurchase;
  }

  const purchaseData = await prisma.purchases.create({
    data: {
      userId,
      ...purchaseRecord,
    },
  });

  return purchaseData;
};

export const stripeAttachCheckoutSessionModel = async (
  userId: string,
  purchaseId: string | null | undefined,
  checkoutSessionId: string,
) => {
  const purchase = purchaseId
    ? await prisma.purchases.findFirst({
        where: {
          id: purchaseId,
          userId,
        },
      })
    : await prisma.purchases.findFirst({
        where: {
          userId,
          status: 'PENDING',
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

  if (!purchase) {
    throw new Error('No pending purchase found for user');
  }

  if (purchase.checkoutSessionId === checkoutSessionId) {
    return purchase;
  }

  const purchaseData = await prisma.purchases.update({
    where: {
      id: purchase.id,
    },
    data: {
      checkoutSessionId,
    },
  });

  return purchaseData;
};

export const stripeUpdatePurchaseModel = async (userId: string, purchaseRecord: PurchaseRecord) => {
  const purchase =
    purchaseRecord.id != null
      ? await prisma.purchases.findFirst({
          where: {
            id: purchaseRecord.id,
            userId,
          },
        })
      : purchaseRecord.checkoutSessionId != null
        ? await prisma.purchases.findFirst({
            where: {
              userId,
              checkoutSessionId: purchaseRecord.checkoutSessionId,
            },
          })
        : await prisma.purchases.findFirst({
            where: {
              userId,
              status: 'PENDING',
            },
            orderBy: {
              createdAt: 'desc',
            },
          });

  if (!purchase) {
    throw new Error('No purchase found for user');
  }

  const purchaseDataToPersist = {
    status: purchaseRecord.status,
    credit: purchaseRecord.credit,
    auditJobId: purchaseRecord.auditJobId,
    checkoutSessionId: purchaseRecord.checkoutSessionId,
    paymentIntentId: purchaseRecord.paymentIntentId,
    paidAt: purchaseRecord.paidAt,
  };

  const purchaseData = await prisma.purchases.update({
    where: {
      id: purchase.id,
    },
    data: {
      ...purchaseDataToPersist,
    },
  });

  return purchaseData;
};

export const stripePurchaseStatusModel = async (userId: string) => {
  const purchaseData = await prisma.purchases.findFirst({
    where: {
      userId,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return purchaseData;
};

export const stripeGetPurchaseByUserAndCheckoutSessionIdModel = async (
  userId: string,
  checkoutSessionId: string,
) => {
  const purchaseData = await prisma.purchases.findFirst({
    where: {
      userId,
      checkoutSessionId,
    },
    select: {
      id: true,
      checkoutSessionId: true,
    },
  });

  return purchaseData;
};
