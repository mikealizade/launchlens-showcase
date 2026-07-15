import { stripe } from '../lib/stripe';
import {
  stripeAttachCheckoutSessionModel,
  stripeCreatePurchaseModel,
  stripeGetPurchaseByUserAndCheckoutSessionIdModel,
  stripePurchaseStatusModel,
  stripeUpdatePurchaseModel,
} from '../models/stripe';
import type { PurchaseRecord, StripeSessionStatus } from './types';

export const stripeCreatePurchaseService = async (purchaseRecord: PurchaseRecord, userId: string) => {
  return stripeCreatePurchaseModel(purchaseRecord, userId);
};

export const stripeLinkPurchaseIdToCheckoutSessionService = async (
  userId: string,
  purchaseId: string | null | undefined,
  checkoutSessionId: string,
) => {
  return stripeAttachCheckoutSessionModel(userId, purchaseId, checkoutSessionId);
};

export const stripeUpdatePurchaseService = async (userId: string, purchaseRecord: PurchaseRecord) => {
  return stripeUpdatePurchaseModel(userId, purchaseRecord);
};

export const stripePurchaseStatusService = async (userId: string) => {
  return stripePurchaseStatusModel(userId);
};

export const stripeSessionStatusService = async (
  userId: string,
  sessionId: string,
): Promise<StripeSessionStatus | null> => {
  const purchase = await stripeGetPurchaseByUserAndCheckoutSessionIdModel(userId, sessionId);

  if (!purchase) {
    return null;
  }

  const session = await stripe.checkout.sessions.retrieve(sessionId);

  return {
    sessionId: session.id,
    status: session.status,
    paymentIntentId:
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : session.payment_intent?.id ?? null,
  };
};
