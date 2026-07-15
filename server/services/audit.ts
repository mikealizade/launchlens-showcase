import type { Response } from 'express';
import {
  createAuditJobModel,
  getAuditJobStatusModel,
  getAuditResultsModel,
  getAuditJobRepositoryModel,
  getLatestAuditJobIdModel,
} from '../models/audit';
import { logger } from '../lib/logger';
import {
  type RepositoryAuditResultsResponse,
  type RepositoryAuditResultFinding,
  type RepositoryAuditStrength,
  type RepositoryAuditSectionKey,
} from './types';
import { groupAuditFindingsBySection } from './repositoryAuditAnalysis';

export const createAuditJobservice = async (res: Response, githubRepoId: string, userId: string) => {
  if (!githubRepoId) {
    logger.warn({ userId }, 'Missing githubRepoId for audit job creation');
    return res.status(400).json({ message: 'githubRepoId is required' });
  }

  const auditJob = await createAuditJobModel(githubRepoId, userId);

  if (!auditJob) {
    logger.warn({ userId, githubRepoId }, 'Repository not found while creating audit job');
    return res.status(404).json({ message: 'Repository not found' });
  }

  return res.json({ auditJob });
};

export const requestAuditJobStatusService = async (res: Response, auditJobId: string, userId: string) => {
  if (!auditJobId) {
    logger.warn({ userId }, 'Missing auditJobId for audit job status request');
    return res.status(400).json({ message: 'AuditJobId is required' });
  }

  const jobStatus = await getAuditJobStatusModel(auditJobId, userId);

  if (!jobStatus) {
    logger.warn({ userId, auditJobId }, 'Audit job status not found');
    return res.status(404).json({ message: 'Status not found' });
  }

  return res.json(jobStatus);
};

export const requestLatestAuditJobIdService = async (res: Response, userId: string) => {
  const latestAudit = await getLatestAuditJobIdModel(userId);

  if (!latestAudit) {
    logger.warn({ userId }, 'Audit not found');
    return res.status(200).json({ auditJobId: null });
  }

  return res.json({ auditJobId: latestAudit });
};

export const requestAuditResultsService = async (res: Response, auditJobId: string, userId: string) => {
  if (!auditJobId) {
    logger.warn({ userId }, 'Missing auditJobId for audit results request');
    return res.status(400).json({ message: 'AuditJobId is required' });
  }

  const [results, repository] = await Promise.all([
    getAuditResultsModel(auditJobId, userId),
    getAuditJobRepositoryModel(auditJobId, userId),
  ]);

  if (!repository) {
    logger.warn({ userId, auditJobId }, 'Repository not found while fetching audit results');
    return res.status(404).json({ message: 'Repository not found' });
  }

  const findingRows = results.filter((result) => result.kind === 'FINDING');
  const strengthRows = results.filter((result) => result.kind === 'STRENGTH');
  const normalisedResults = findingRows.map((result) => {
    return {
      id: result.id,
      section: result.section as RepositoryAuditSectionKey,
      category: result.category,
      severity: result.severity,
      title: result.title,
      details: result.details,
      recommendation: result.recommendation,
      overallRisk: result.overallRisk,
      totalFindings: result.totalFindings,
      createdAt: new Date(result.createdAt).toISOString(),
      verificationStatus:
        result.verificationStatus === 'verified' ||
        result.verificationStatus === 'unverified' ||
        result.verificationStatus === 'needs-review'
          ? result.verificationStatus
          : 'needs-review',
    } satisfies RepositoryAuditResultFinding;
  });

  const totalFindings = normalisedResults.length;
  const overallRisk = normalisedResults[0]?.overallRisk ?? results[0]?.overallRisk ?? 'low';
  const strengths = normalizeStrengths(strengthRows);
  const sections = groupAuditFindingsBySection(normalisedResults, overallRisk, totalFindings).map((section) => ({
    ...section,
    auditJobId,
    repositoryOwnerLogin: repository.ownerLogin,
    repositoryName: repository.name,
    repositoryFullName: repository.fullName,
  }));

  const response: RepositoryAuditResultsResponse = {
    repositoryOwnerLogin: repository.ownerLogin,
    repositoryName: repository.name,
    repositoryFullName: repository.fullName,
    strengths,
    sections,
  };

  return res.json(response);
};

function normalizeStrengths(
  strengths: Array<{
    kind: string;
    section: string;
    title: string;
    details: string;
  }>,
): RepositoryAuditStrength[] {
  return strengths.flatMap((strength) => {
    if (strength.kind !== 'STRENGTH') {
      return [];
    }

    return [
      {
        section: strength.section as RepositoryAuditSectionKey,
        title: strength.title,
        details: strength.details,
      },
    ];
  });
}
