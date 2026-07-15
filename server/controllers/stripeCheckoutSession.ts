import type { Request, Response } from 'express';
import {
  stripeLinkPurchaseIdToCheckoutSessionService,
  stripeCreatePurchaseService,
  stripePurchaseStatusService,
  stripeSessionStatusService,
  stripeUpdatePurchaseService,
} from '../services/stripe';
import { stripe } from '../lib/stripe';

const priceId = process.env.STRIPE_PRICE_ID;

export const stripeCheckoutSession = async (req: Request, res: Response) => {
  const userId = res.locals.userId;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const purchaseId = typeof req.body?.purchaseId === 'string' ? req.body.purchaseId : null;

  const session = await stripe.checkout.sessions.create({
    ui_mode: 'embedded_page',
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    mode: 'payment',
    return_url: `${process.env.APP_URI}/success?session_id={CHECKOUT_SESSION_ID}`,
  });

  await stripeLinkPurchaseIdToCheckoutSessionService(userId, purchaseId, session.id);

  res.send({ clientSecret: session.client_secret });
};

export const stripeSessionStatus = async (req: Request, res: Response) => {
  const userId = res.locals.userId;
  const sessionId = req.query.session_id;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  if (typeof sessionId !== 'string' || !sessionId) {
    return res.status(400).json({ message: 'Missing session_id' });
  }

  const session = await stripeSessionStatusService(userId, sessionId);

  if (!session) {
    return res.status(404).json({ message: 'Purchase not found' });
  }

  res.send(session);
};

export const stripePurchaseStatusController = async (_req: Request, res: Response) => {
  const userId = res.locals.userId;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const purchase = await stripePurchaseStatusService(userId);

  return res.status(200).json(purchase);
};

export const stripeCreatePurchaseController = async (req: Request, res: Response) => {
  const userId = res.locals.userId;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const purchaseRecord = req.body;

  const purchase = await stripeCreatePurchaseService(purchaseRecord, userId);
  return res.status(200).json(purchase);
};

export const stripeUpdatePurchaseController = async (req: Request, res: Response) => {
  const userId = res.locals.userId;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const purchaseRecord = req.body;

  const purchase = await stripeUpdatePurchaseService(userId, purchaseRecord);
  return res.status(200).json(purchase);
};
