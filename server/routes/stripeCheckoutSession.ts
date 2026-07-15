import { Router } from 'express';
import {
  stripeCheckoutSession,
  stripeCreatePurchaseController,
  stripePurchaseStatusController,
  // stripePurchaseDataController,
  stripeSessionStatus,
  stripeUpdatePurchaseController,
} from '../controllers/stripeCheckoutSession';
import { verifyUser } from '../middleware/verifyUser';

const router = Router();

router.post('/stripe/create-checkout-session', verifyUser, stripeCheckoutSession);
router.get('/stripe/session-status', verifyUser, stripeSessionStatus);
router.get('/check-user-purchase-status', verifyUser, stripePurchaseStatusController);
router.post('/create-purchase', verifyUser, stripeCreatePurchaseController);
router.patch('/update-purchase', verifyUser, stripeUpdatePurchaseController);

export default router;
