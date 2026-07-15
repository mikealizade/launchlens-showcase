import type { GitHubRepositoriesPanelProps } from '../types';
import { AuditControls } from './AuditControls';
import { Repositories } from './Repositories';

export function GitHubRepositoriesPanel({
  isLoading,
  repositories,
  hasPurchaseCredit,
  selectedRepository,
  onSelectRepository,
  onRunAudit,
  onUnlockAudit,
  isPaymentExempt,
}: GitHubRepositoriesPanelProps) {
  const canRunAudit = Boolean(selectedRepository) && (isPaymentExempt || hasPurchaseCredit);
  const hasPurchaseCreditText = isPaymentExempt || hasPurchaseCredit
    ? 'Select one repository, then run the audit below'
    : 'Unlock your audit to start the scan';

  return (
    <div className="flex flex-col justify-start px-6 pb-10 md:px-10 md:py-14 md:pt-0 xl:px-0 xl:pr-14 xl:py-14">
      <div className="rounded-[28px] bg-brand-soft p-5 shadow-[0_20px_50px_-34px_rgba(15,23,42,0.28)] ring-1 ring-slate-200/80 md:p-6">
        <div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">Repositories</p>
              <p className="mt-2 text-sm text-slate-500">{hasPurchaseCreditText}.</p>
            </div>
          </div>

          <Repositories
            isLoading={isLoading}
            repositories={repositories}
            selectedRepository={selectedRepository}
            onSelectRepository={onSelectRepository}
          />

          <AuditControls
            hasPurchaseCredit={hasPurchaseCredit}
            isPaymentExempt={isPaymentExempt}
            canRunAudit={canRunAudit}
            onUnlockAudit={onUnlockAudit}
            onRunAudit={onRunAudit}
          />
        </div>
      </div>
    </div>
  );
}
