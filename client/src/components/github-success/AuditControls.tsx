type Props = {
  hasPurchaseCredit: boolean;
  isPaymentExempt: boolean;
  canRunAudit: boolean;
  onUnlockAudit: () => void;
  onRunAudit: () => void;
};

export function AuditControls({ hasPurchaseCredit, isPaymentExempt, canRunAudit, onUnlockAudit, onRunAudit }: Props) {
  return (
    <div className="mt-6 flex justify-end gap-x-3">
      {hasPurchaseCredit ? (
        <p className="inline-flex items-center gap-2 rounded-full bg-accent-green-pale px-5 py-3 text-sm font-semibold text-emerald-800 shadow-[0_10px_24px_-18px_rgba(24,169,47,0.45)]">
          Purchase successful, now choose a repo to audit
        </p>
      ) : (
        <>
          {!isPaymentExempt ? (
            <button
              type="button"
              onClick={onUnlockAudit}
              className="inline-flex items-center justify-center rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white transition cursor-pointer hover:bg-brand-strong"
            >
              Unlock audit
            </button>
          ) : null}
        </>
      )}
      <button
        type="button"
        disabled={!canRunAudit}
        onClick={onRunAudit}
        className="inline-flex min-w-[150px] items-center justify-center rounded-full px-5 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none enabled:bg-brand enabled:text-white enabled:hover:bg-brand-strong"
      >
        Run audit
      </button>
    </div>
  );
}
