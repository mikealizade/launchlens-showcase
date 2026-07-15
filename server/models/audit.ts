import { prisma } from '../lib/prisma';
import type { AuditJob, AuditJobStatus, AuditResult } from '../prisma/generated/prisma/client';
import type { RepositoryAuditReport } from '../services/types';

export const createAuditJobModel = async (githubRepoId: string, userId: string): Promise<AuditJob | null> => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      isPaymentExempt: true,
    },
  });

  if (!user) {
    return null;
  }

  const repository = await prisma.githubRepository.findFirst({
    where: {
      githubRepoId: BigInt(githubRepoId),
      installation: {
        is: {
          userId,
        },
      },
    },
    select: {
      id: true,
    },
  });

  if (!repository) {
    return null;
  }

  const activeAuditJob = await prisma.auditJob.findFirst({
    where: {
      userId,
      repositoryId: repository.id,
      status: {
        in: ['QUEUED', 'PREPARING', 'RUNNING'],
      },
    },
    orderBy: {
      queuedAt: 'desc',
    },
  });

  if (activeAuditJob) {
    return activeAuditJob;
  }

  if (user.isPaymentExempt) {
    return prisma.auditJob.create({
      data: {
        userId,
        repositoryId: repository.id,
      },
    });
  }

  const paidPurchase = await prisma.purchases.findFirst({
    where: {
      userId,
      credit: 1,
      auditJobId: null,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  if (!paidPurchase) {
    return null;
  }

  const currentJob = await prisma.$transaction(async (tx) => {
    const auditJob = await tx.auditJob.create({
      data: {
        userId,
        repositoryId: repository.id,
      },
    });

    await tx.purchases.update({
      where: {
        id: paidPurchase.id,
      },
      data: {
        credit: 0,
        auditJobId: auditJob.id,
      },
    });

    return auditJob;
  });

  return currentJob;
};

export const getAuditJobStatusModel = async (
  auditJobId: string,
  userId: string,
): Promise<{ status: AuditJobStatus; errorMessage: string | null } | null> => {
  const auditJob = await prisma.auditJob.findFirst({
    where: {
      id: auditJobId,
      userId,
    },
    select: {
      status: true,
      errorMessage: true,
    },
  });

  return auditJob ?? null;
};

export const getAuditResultsModel = async (auditJobId: string, userId: string): Promise<AuditResult[]> => {
  const auditResults = await prisma.auditResult.findMany({
    where: {
      auditJobId,
      auditJob: {
        is: { userId },
      },
    },
    orderBy: [
      {
        kind: 'asc',
      },
      {
        createdAt: 'asc',
      },
    ],
  });

  return auditResults;
};

export const getAuditJobRepositoryModel = async (
  auditJobId: string,
  userId: string,
): Promise<{ ownerLogin: string; name: string; fullName: string } | null> => {
  const auditJob = await prisma.auditJob.findFirst({
    where: {
      id: auditJobId,
      userId,
    },
    select: {
      repository: {
        select: {
          ownerLogin: true,
          name: true,
          fullName: true,
        },
      },
    },
  });

  if (!auditJob) {
    return null;
  }

  return {
    ...auditJob.repository,
  };
};

export const saveAuditReportModel = async (jobId: string, auditReport: RepositoryAuditReport): Promise<boolean> => {
  const rows = [
    ...auditReport.findings.map((finding) => ({
      auditJobId: jobId,
      kind: 'FINDING' as const,
      verificationStatus: finding.verificationStatus ?? 'needs-review',
      section: finding.section,
      category: finding.category,
      severity: finding.severity,
      title: finding.title,
      details: finding.details,
      recommendation: finding.recommendation,
      overallRisk: auditReport.summary.overallRisk,
      totalFindings: auditReport.summary.totalFindings,
    })),
    ...auditReport.strengths.map((strength) => ({
      auditJobId: jobId,
      kind: 'STRENGTH' as const,
      verificationStatus: null,
      section: strength.section,
      category: 'strength',
      severity: 'INFO' as const,
      title: strength.title,
      details: strength.details,
      recommendation: 'No action needed',
      overallRisk: auditReport.summary.overallRisk,
      totalFindings: auditReport.summary.totalFindings,
    })),
  ];

  const report = await prisma.auditResult.createMany({
    data: rows,
  });

  return report.count > 0 || rows.length === 0;
};

export const getLatestAuditJobIdModel = async (userId: string) => {
  const latestAudit = await prisma.auditJob.findFirst({
    where: {
      userId,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  if (!latestAudit) {
    return null;
  }

  return latestAudit?.id;
};
