import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

type OwnedPurchaseLookupArgs = {
  userId: string;
  checkoutSessionId: string;
};

type StripeRetrieveArgs = string;

let stripeGetPurchaseByUserAndCheckoutSessionIdModelImpl: (
  args: OwnedPurchaseLookupArgs,
) => Promise<{ id: string } | null> = async () => null;
let stripeCheckoutSessionRetrieveImpl: (sessionId: StripeRetrieveArgs) => Promise<{
  id: string;
  status: string;
  payment_intent: string | null;
}> = async (sessionId) => ({
  id: sessionId,
  status: 'open',
  payment_intent: null,
});

mock.module('../../models/stripe', {
  namedExports: {
    stripeAttachCheckoutSessionModel: async () => ({ id: 'purchase_123' }),
    stripeCreatePurchaseModel: async () => ({ id: 'purchase_123' }),
    stripeGetPurchaseByUserAndCheckoutSessionIdModel: (userId: string, checkoutSessionId: string) =>
      stripeGetPurchaseByUserAndCheckoutSessionIdModelImpl({ userId, checkoutSessionId }),
    stripePurchaseStatusModel: async () => null,
    stripeUpdatePurchaseModel: async () => ({ id: 'purchase_123' }),
  },
});

mock.module('../../lib/stripe', {
  namedExports: {
    stripe: {
      checkout: {
        sessions: {
          retrieve: (sessionId: string) => stripeCheckoutSessionRetrieveImpl(sessionId),
        },
      },
    },
  },
});

const { stripeSessionStatusService } = await import('../../services/stripe');

test('stripeSessionStatusService returns null when the session is not owned by the user', async () => {
  let retrieveCalled = false;
  stripeGetPurchaseByUserAndCheckoutSessionIdModelImpl = async () => null;
  stripeCheckoutSessionRetrieveImpl = async () => {
    retrieveCalled = true;
    return {
      id: 'cs_123',
      status: 'complete',
      payment_intent: 'pi_123',
    };
  };

  const result = await stripeSessionStatusService('user_123', 'cs_123');

  assert.equal(result, null);
  assert.equal(retrieveCalled, false);
});

test('stripeSessionStatusService returns minimal session data for an owned purchase', async () => {
  stripeGetPurchaseByUserAndCheckoutSessionIdModelImpl = async ({ userId, checkoutSessionId }) => {
    assert.equal(userId, 'user_123');
    assert.equal(checkoutSessionId, 'cs_123');
    return { id: 'purchase_123' };
  };
  stripeCheckoutSessionRetrieveImpl = async (sessionId) => {
    assert.equal(sessionId, 'cs_123');
    return {
      id: 'cs_123',
      status: 'complete',
      payment_intent: 'pi_123',
    };
  };

  const result = await stripeSessionStatusService('user_123', 'cs_123');

  assert.deepEqual(result, {
    sessionId: 'cs_123',
    status: 'complete',
    paymentIntentId: 'pi_123',
  });
});
