import type { PurchaseStatus } from '../prisma/generated/prisma/enums';

export const repositoryAuditSectionKeys = [
  'securityAndAccessControl',
  'dataAndPrivacy',
  'testingAndConfidence',
  'codeAndArchitecture',
  'productionReadiness',
  'reliabilityAndObservability',
  'performanceAndScalability',
  'uxAndAccessibility',
] as const;

export type RepositoryAuditSectionKey = (typeof repositoryAuditSectionKeys)[number];

export type AuditSeverity = 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type OverallRisk = 'low' | 'medium' | 'high' | 'critical';

export type RepositoryAuditEvidenceReference = {
  filePath: string;
  lineStart: number;
  lineEnd: number;
  excerpt: string;
  reason: string;
};

export type RepositoryAuditStrength = {
  section: RepositoryAuditSectionKey;
  title: string;
  details: string;
};

export type RepositoryAuditFinding = {
  section: RepositoryAuditSectionKey;
  category: string;
  severity: AuditSeverity;
  title: string;
  details: string;
  recommendation: string;
  evidence: RepositoryAuditEvidenceReference[];
  verificationStatus?: 'verified' | 'unverified' | 'needs-review';
};

export type RepositoryAuditReport = {
  repository: {
    rootName: string;
    packageManager: string | null;
    defaultBranch: string | null;
  };
  summary: {
    overallRisk: OverallRisk;
    totalFindings: number;
    countsBySeverity: Record<Lowercase<AuditSeverity>, number>;
    countsBySection: Record<RepositoryAuditSectionKey, number>;
  };
  strengths: RepositoryAuditStrength[];
  findings: RepositoryAuditFinding[];
  sections?: Array<RepositoryAuditSectionSummary<RepositoryAuditFinding>>;
};

export type RepositoryAuditPilotReport = Pick<RepositoryAuditReport, 'repository' | 'summary' | 'findings'>;

export type RepositoryAuditResultFinding = {
  id: string;
  section: RepositoryAuditSectionKey;
  category: string;
  severity: AuditSeverity;
  title: string;
  details: string;
  recommendation: string;
  overallRisk: string;
  totalFindings: number;
  createdAt: string;
  verificationStatus: 'verified' | 'unverified' | 'needs-review';
};

export type RepositoryAuditSectionResult = {
  auditJobId: string;
  repositoryOwnerLogin: string;
  repositoryName: string;
  repositoryFullName: string;
  section: RepositoryAuditSectionKey;
  category: string;
  severity: AuditSeverity;
  title: string;
  summary: string;
  details: string;
  recommendation: string;
  overallRisk: string;
  sectionFindings: RepositoryAuditResultFinding[];
  totalFindings: number;
};

export type RepositoryAuditResultsResponse = {
  repositoryOwnerLogin: string;
  repositoryName: string;
  repositoryFullName: string;
  strengths: RepositoryAuditStrength[];
  sections: RepositoryAuditSectionResult[];
};

export type RepositoryAuditSectionSummary<
  TFinding extends {
    section: RepositoryAuditSectionKey;
    category: string;
    severity: AuditSeverity;
    title: string;
    details: string;
    recommendation: string;
  } = RepositoryAuditFinding,
> = {
  section: RepositoryAuditSectionKey;
  category: string;
  severity: AuditSeverity;
  title: string;
  summary: string;
  details: string;
  recommendation: string;
  overallRisk: string;
  sectionFindings: TFinding[];
  totalFindings: number;
};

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

type UserData = {
  isPaymentExempt: boolean;
};

export type GitHubRepoResponse = {
  repositories: GithubRepository[];
  userData: UserData | null;
};

export type PurchaseRecord = {
  status: PurchaseStatus;
  credit: number;
  auditJobId: string | null;
  checkoutSessionId?: string | null;
  paymentIntentId?: string | null;
  paidAt?: Date | null;
  id?: string;
};

export type StripeSessionStatus = {
  sessionId: string;
  status: string | null;
  paymentIntentId: string | null;
};
