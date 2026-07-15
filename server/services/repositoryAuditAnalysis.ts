import type { RepositoryAuditResultFinding, RepositoryAuditSectionKey, RepositoryAuditSectionResult } from './types';

const sectionLabels: Record<RepositoryAuditSectionKey, string> = {
  securityAndAccessControl: 'Security',
  dataAndPrivacy: 'Data',
  testingAndConfidence: 'Tests',
  codeAndArchitecture: 'Architecture',
  productionReadiness: 'Deployment',
  reliabilityAndObservability: 'Reliability',
  performanceAndScalability: 'Performance',
  uxAndAccessibility: 'UX / Accessibility',
};

export function groupAuditFindingsBySection(
  findings: RepositoryAuditResultFinding[],
  overallRisk: string,
  totalFindings: number,
): RepositoryAuditSectionResult[] {
  const bySection = new Map<RepositoryAuditSectionKey, RepositoryAuditResultFinding[]>();

  for (const finding of findings) {
    const current = bySection.get(finding.section) ?? [];
    current.push(finding);
    bySection.set(finding.section, current);
  }

  return Array.from(bySection.entries()).map(([section, sectionFindings]) => ({
    section,
    category: sectionLabels[section],
    severity: sectionFindings[0]?.severity ?? 'LOW',
    title: `${sectionLabels[section]} review`,
    summary: `${sectionFindings.length} findings in ${sectionLabels[section].toLowerCase()}.`,
    details: sectionFindings[0]?.details ?? 'No details available.',
    recommendation: sectionFindings[0]?.recommendation ?? 'Review the section manually.',
    overallRisk,
    sectionFindings,
    totalFindings,
    auditJobId: '',
    repositoryOwnerLogin: '',
    repositoryName: '',
    repositoryFullName: '',
  }));
}

