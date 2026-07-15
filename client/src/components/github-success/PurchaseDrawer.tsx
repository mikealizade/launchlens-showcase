import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@clerk/react-router';
import { useFocusTrap } from '../../lib/useFocusTrap';
import { loadStripe } from '@stripe/stripe-js';
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from '@stripe/react-stripe-js';
import { apiFetch, updatePurchaseRecord } from '../../api/api';

type Props = {
  isDrawerVisible: boolean;
  onCloseSectionDrawer: () => void;
  purchaseId: string;
};

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

export function PurchaseDrawer({ isDrawerVisible, onCloseSectionDrawer, purchaseId }: Props) {
  const { getToken } = useAuth();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const fetchClientSecret = useCallback(async () => {
    try {
      const response = await apiFetch(
        '/api/stripe/create-checkout-session',
        {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ purchaseId }),
        },
        getToken,
      );

      if (!response.ok) {
        throw new Error(`Failed to create checkout session: ${response.status}`);
      }

      const data = await response.json();

      if (!data.clientSecret) {
        throw new Error('Missing Stripe client secret');
      }

      return data.clientSecret;
    } catch (error) {
      await updatePurchaseRecord({
        id: purchaseId,
        status: 'FAILED',
      }, getToken);

      setCheckoutError('We could not start checkout right now.');
      throw error;
    }
  }, [getToken, purchaseId]);

  const options = { fetchClientSecret };

  useEffect(() => {
    if (!isDrawerVisible) {
      return;
    }

    closeButtonRef.current?.focus();
  }, [isDrawerVisible]);

  useFocusTrap({
    active: isDrawerVisible,
    containerRef: drawerRef,
    initialFocusRef: closeButtonRef,
    onEscape: onCloseSectionDrawer,
  });

  return (
    <div className={`fixed inset-0 z-50 ${isDrawerVisible ? 'pointer-events-auto' : 'pointer-events-none'}`}>
      <button
        type="button"
        tabIndex={-1}
        className={`absolute inset-0 bg-slate-950/20 backdrop-blur-[1px] transition-opacity duration-300 ${
          isDrawerVisible ? 'opacity-100' : 'opacity-0'
        }`}
        aria-label="Close section drawer"
        onClick={onCloseSectionDrawer}
      />

      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="section-drawer-title"
        tabIndex={-1}
        className={`absolute right-0 top-0 flex h-full w-full max-w-[44rem] flex-col overflow-hidden bg-white shadow-[0_24px_80px_-28px_rgba(15,23,42,0.45)] ring-1 ring-slate-200/80 transition-transform duration-300 ease-out ${
          isDrawerVisible ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-6">
          Complete your LaunchLens audit
        </div>
        <div id="checkout" className="overflow-y-auto">
          {checkoutError ? (
            <div className="px-6 py-6 text-sm text-rose-600">{checkoutError}</div>
          ) : (
            <EmbeddedCheckoutProvider stripe={stripePromise} options={options}>
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
          )}
        </div>
      </aside>
    </div>
  );
}
