export type GithubRepository = {
  githubRepoId: string;
  ownerLogin: string;
  name: string;
  fullName: string;
  htmlUrl: string | null;
  private: boolean;
  archived: boolean;
  defaultBranch: string | null;
  pushedAt: Date | null;
};

export type RepositoryAuditSectionKey =
  | 'securityAndAccessControl'
  | 'dataAndPrivacy'
  | 'testingAndConfidence'
  | 'codeAndArchitecture'
  | 'productionReadiness'
  | 'reliabilityAndObservability'
  | 'performanceAndScalability'
  | 'uxAndAccessibility';

export type RepositoryAuditStrength = {
  section: RepositoryAuditSectionKey;
  title: string;
  details: string;
};

export type RepositoryAuditResultFinding = {
  id: string;
  section: RepositoryAuditSectionKey;
  category: string;
  severity: 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  title: string;
  details: string;
  recommendation: string;
  overallRisk: string;
  totalFindings: number;
  createdAt: string;
  verificationStatus: 'verified' | 'unverified' | 'needs-review';
};

export type RepositoryAuditResultsResponse = {
  repositoryOwnerLogin: string;
  repositoryName: string;
  repositoryFullName: string;
  strengths: RepositoryAuditStrength[];
  sections: Array<{
    auditJobId: string;
    repositoryOwnerLogin: string;
    repositoryName: string;
    repositoryFullName: string;
    section: RepositoryAuditSectionKey;
    category: string;
    severity: 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    title: string;
    summary: string;
    details: string;
    recommendation: string;
    overallRisk: string;
    sectionFindings: RepositoryAuditResultFinding[];
    totalFindings: number;
  }>;
};

export type GitHubRepoResponse = {
  repositories: GithubRepository[];
  userData: { isPaymentExempt: boolean } | null;
};

export type PurchaseRecord = {
  status: 'PENDING' | 'PAID' | 'FAILED';
  credit: number;
  auditJobId: string | null;
  checkoutSessionId?: string | null;
  paymentIntentId?: string | null;
  paidAt?: Date | null;
  id?: string;
};

export type PurchaseUpdateRecord = Partial<PurchaseRecord> & {
  id?: string;
};

export type StripeSessionStatus = {
  sessionId: string;
  status: string | null;
  paymentIntentId: string | null;
};

export type SessionData = StripeSessionStatus;

export type GitHubRepositoriesPanelProps = {
  isLoading: boolean;
  repositories: GithubRepository[] | null;
  selectedRepository: GithubRepository | null;
  hasPurchaseCredit: boolean;
  onSelectRepository: (repository: GithubRepository) => void;
  onRunAudit: () => void;
  onUnlockAudit: () => void;
  isPaymentExempt: boolean;
};

