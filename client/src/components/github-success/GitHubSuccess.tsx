import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/react-router';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  checkUserPurchaseStatus,
  createPurchaseRecord,
  getGithubRepositories,
  getPurchaseSessionStatus,
  updatePurchaseRecord,
} from '../../api/api';
import type { GithubRepository, SessionData } from '../types';
import { ErrorState } from '../ErrorState';
import { GitHubRepositoriesPanel } from './GitHubRepositoriesPanel';
import { PurchaseDrawer } from './PurchaseDrawer';
import { PageFooter } from '../PageFooter';

export function GitHubSuccess() {
  const { getToken } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [repositories, setRepositories] = useState<GithubRepository[] | null>(null);
  const [isLoading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedRepository, setSelectedRepository] = useState<GithubRepository | null>(null);
  const [isPurchaseDrawerOpen, setOpenPurchaseDrawer] = useState<boolean>(false);
  const [hasPurchaseCredit, setHasPurchaseCredit] = useState(false);
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [purchaseId, setPurchaseId] = useState<string | null>(null);
  const [isPaymentExempt, setIsPaymentExempt] = useState<boolean>(false);
  const sessionId = new URLSearchParams(location.search).get('session_id');

  const onRunAudit = () => {
    if (!selectedRepository) {
      return;
    }

    navigate(`/progress/${selectedRepository.githubRepoId}`);
  };

  const onUnlockAudit = async () => {
    const purchaseStatus = await checkUserPurchaseStatus(getToken);

    if (purchaseStatus?.credit > 0) {
      return;
    }

    if (purchaseStatus?.status?.toLowerCase() === 'pending' && purchaseStatus.id) {
      setPurchaseId(purchaseStatus.id);
      setOpenPurchaseDrawer(true);
      return;
    }

    const purchase = await createPurchaseRecord(
      {
        status: 'PENDING',
        credit: 0,
        auditJobId: null,
        checkoutSessionId: null,
        paymentIntentId: null,
      },
      getToken,
    );
    setPurchaseId(purchase?.id ?? null);

    setOpenPurchaseDrawer(true);
  };

  useEffect(() => {
    const fetchRepos = async () => {
      try {
        setLoading(true);
        setErrorMessage(null);
        const { repositories, userData } = await getGithubRepositories(getToken);
        setRepositories(repositories);
        setIsPaymentExempt(Boolean(userData?.isPaymentExempt));
      } catch {
        setRepositories(null);
        setErrorMessage('We could not load your repositories right now.');
      } finally {
        setLoading(false);
      }
    };

    const getStripeSessionStatus = async () => {
      if (!sessionId) return;
      try {
        const sessionData = await getPurchaseSessionStatus(sessionId, getToken);

        setHasPurchaseCredit(sessionData?.status?.toLowerCase() === 'complete');
        setSessionData(sessionData);
      } catch {
        setHasPurchaseCredit(false);
        setSessionData(null);
      }
    };

    fetchRepos();

    if (isPaymentExempt) return;

    getStripeSessionStatus();
  }, [isPaymentExempt, sessionId, getToken]);

  useEffect(() => {
    const updatePurchase = async () => {
      if (!sessionData?.sessionId) {
        return;
      }

      await updatePurchaseRecord(
        {
          status: 'PAID',
          credit: 1,
          auditJobId: null,
          checkoutSessionId: sessionData.sessionId,
          paymentIntentId: sessionData.paymentIntentId,
          paidAt: new Date(),
        },
        getToken,
      );
    };

    if (hasPurchaseCredit) updatePurchase();
  }, [getToken, hasPurchaseCredit, sessionData?.sessionId, sessionData?.paymentIntentId, sessionData]);

  return (
    <main className="px-4 pb-4 pt-6 text-slate-950 md:px-6 md:pb-6 md:pt-8">
      <section className="mx-auto w-full max-w-7xl">
        <article className="relative overflow-hidden rounded-[28px] bg-white shadow-[0_18px_50px_-30px_rgba(15,23,42,0.22)] ring-1 ring-slate-200/70">
          <div className="relative z-10 grid min-h-[calc(100vh-10rem)] xl:grid-cols-[1.1fr_0.9fr]">
            <div className="flex flex-col justify-start px-6 py-10 md:px-10 md:py-14 xl:px-14 xl:pt-16">
              <p className="text-xs font-bold uppercase tracking-[0.28em] text-emerald-600">GitHub connected</p>
              <h1 className="mt-4  text-4xl font-semibold leading-[0.96] tracking-[-0.05em] text-slate-950 md:text-6xl">
                Your repo is connected.
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
                LaunchLens can now review your selected GitHub repository to see what needs attention before launch.
              </p>

              {hasPurchaseCredit && (
                <div className="mt-8 flex flex-wrap gap-3">
                  <div className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-medium text-emerald-700">
                    Ready to scan
                  </div>
                </div>
              )}

              <div className="mt-10 rounded-[24px] border border-slate-200 bg-slate-50/80 p-5 shadow-[0_20px_40px_-34px_rgba(15,23,42,0.3)]">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-indigo-500">
                      What happens next
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      Choose a repository to see whether your app is ready to go live.
                    </p>
                  </div>
                  <div className="hidden h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand xl:flex">
                    <span className="text-lg font-semibold">→</span>
                  </div>
                </div>
              </div>
            </div>

            {errorMessage ? (
              <div className="flex flex-col justify-start px-6 pb-6 md:px-10 md:pb-14 xl:px-0 xl:pr-14 xl:py-16">
                <ErrorState message={errorMessage} />
              </div>
            ) : (
              <GitHubRepositoriesPanel
                isLoading={isLoading}
                repositories={repositories ?? null}
                hasPurchaseCredit={hasPurchaseCredit}
                selectedRepository={selectedRepository}
                onSelectRepository={setSelectedRepository}
                onRunAudit={onRunAudit}
                onUnlockAudit={onUnlockAudit}
                isPaymentExempt={isPaymentExempt}
              />
            )}
          </div>
        </article>
      </section>
      {isPurchaseDrawerOpen && purchaseId ? (
        <PurchaseDrawer
          isDrawerVisible={isPurchaseDrawerOpen}
          onCloseSectionDrawer={() => setOpenPurchaseDrawer(false)}
          purchaseId={purchaseId}
        />
      ) : null}
      <PageFooter />
    </main>
  );
}
