import pino from 'pino';
import { getGithubInstallationAccessToken } from '../lib/githubAccessToken';
import { prisma } from '../lib/prisma';
import { buildRepositoryEvidenceBundle } from './buildRepositoryEvidenceBundle';
import { analyzeRepositoryEvidence } from '../services/repositoryAuditAnalysis';
import { cloneGithubRepository } from './cloneGithubRepository';
import { saveAuditReport } from '../services/saveAuditReport';
import type { FailedAuditJob } from './types';
import { assertNonRootWorkerUser, cleanupStaleWorkspaces, cleanupWorkspace, formatError } from './workerSafety';

const workerLogger = pino({
  level: 'info',
}).child({ worker: 'audit' });

let isPolling = false;
let pollTimeout: NodeJS.Timeout | null = null;
let isShuttingDown = false;

async function claimNextQueuedJob() {
  const job = await prisma.auditJob.findFirst({
    where: { status: 'QUEUED' },
    orderBy: { queuedAt: 'asc' },
    include: {
      repository: {
        include: {
          installation: true, // get data assoc with this repo
        },
      },
    },
  });

  if (!job) {
    return null;
  }

  const result = await prisma.auditJob.updateMany({
    where: {
      id: job.id,
      status: 'QUEUED',
    },
    data: {
      status: 'PREPARING',
      startedAt: new Date(),
    },
  });

  if (result.count === 0) {
    return null;
  }

  return job;
}

async function updateAuditJobStatus(
  jobId: string,
  fromStatuses: Array<'PREPARING' | 'RUNNING'>,
  toStatus: 'RUNNING' | 'SUCCEEDED' | 'FAILED',
) {
  return prisma.auditJob.updateMany({
    where: {
      id: jobId,
      status: {
        in: fromStatuses,
      },
    },
    data: {
      status: toStatus,
      ...(toStatus === 'RUNNING' ? {} : { completedAt: new Date() }),
    },
  });
}

type ClaimedAuditJob = NonNullable<Awaited<ReturnType<typeof claimNextQueuedJob>>>;

async function processSuccessfulAuditJob({ jobId }: { jobId: string }) {
  try {
    const result = await updateAuditJobStatus(jobId, ['PREPARING', 'RUNNING'], 'SUCCEEDED');

    if (result.count === 0) {
      workerLogger.warn({ jobId }, 'Failed to save successful audit job because no active job was found');
    }
  } catch (error) {
    workerLogger.error({ jobId, err: error }, 'Failed to save successful audit job');
  }
}

async function processFailedAuditJob({ jobId, error }: FailedAuditJob) {
  workerLogger.warn({ jobId, error }, 'Marking audit job as FAILED');
  try {
    const result = await prisma.$transaction(async (tx) => {
      const auditJobResult = await tx.auditJob.updateMany({
        where: {
          id: jobId,
          status: {
            in: ['PREPARING', 'RUNNING'],
          },
        },
        data: {
          status: 'FAILED',
          errorMessage: error,
          completedAt: new Date(),
        },
      });

      const purchaseResult = await tx.purchases.updateMany({
        where: {
          auditJobId: jobId,
          status: 'PAID',
          credit: 0,
        },
        data: {
          status: 'PAID',
          credit: 1,
          auditJobId: null,
        },
      });

      return {
        auditJobResult,
        purchaseResult,
      };
    });

    if (result.auditJobResult.count === 0) {
      workerLogger.warn({ jobId }, 'Failed to save failed audit job because no active job was found');
    }

    if (result.purchaseResult.count === 0) {
      workerLogger.warn({ jobId }, 'Failed to restore audit credit because no consumed purchase was found');
    }
  } catch (error) {
    workerLogger.error({ jobId, err: error }, 'Failed to save failed audit job');
  }
}

const createInstallationAccessTokenWorker = async (job: ClaimedAuditJob) => {
  const installationId = job.repository.installation?.installationId;

  if (!installationId) {
    throw new Error(`No GitHub installation found for job ${job.id}`);
  }

  try {
    const accessToken = await getGithubInstallationAccessToken(installationId);
    return accessToken;
  } catch (error) {
    workerLogger.error(
      {
        jobId: job.id,
        installationId,
        err: error,
      },
      'Failed to create GitHub installation access token',
    );
    throw error;
  }
};

async function processAuditJob(job: ClaimedAuditJob) {
  let workspacePath: string | null = null;
  const jobStartedAt = Date.now();

  try {
    const accessToken = await createInstallationAccessTokenWorker(job);
    const cloneStartedAt = Date.now();
    workerLogger.info(
      {
        jobId: job.id,
        repository: job.repository.fullName,
      },
      'Cloning repository',
    );
    const clonedRepository = await cloneGithubRepository(
      {
        jobId: job.id,
        ownerLogin: job.repository.ownerLogin,
        name: job.repository.name,
        defaultBranch: job.repository.defaultBranch,
      },
      accessToken,
    );
    workspacePath = clonedRepository.workspacePath;
    workerLogger.info(
      {
        jobId: job.id,
        repository: job.repository.fullName,
        durationMs: Date.now() - cloneStartedAt,
      },
      'Repository cloned successfully',
    );

    const bundleStartedAt = Date.now();
    const evidenceBundle = await buildRepositoryEvidenceBundle(clonedRepository.clonePath, {
      defaultBranch: job.repository.defaultBranch,
    });
    workerLogger.info(
      {
        jobId: job.id,
        repository: job.repository.fullName,
        durationMs: Date.now() - bundleStartedAt,
      },
      'Built repository evidence bundle',
    );

    const runningJob = await updateAuditJobStatus(job.id, ['PREPARING'], 'RUNNING');
    if (runningJob.count === 0) {
      workerLogger.warn({ jobId: job.id }, 'Skipping audit analysis because the job is no longer active');
      return;
    }

    workerLogger.info(
      {
        jobId: job.id,
        repository: job.repository.fullName,
        fileCount: evidenceBundle.inventory.fileCount,
      },
      'Analyzing evidence bundle',
    );
    const analysisStartedAt = Date.now();
    const auditReport = await analyzeRepositoryEvidence(evidenceBundle);
    workerLogger.info(
      {
        jobId: job.id,
        repository: job.repository.fullName,
        durationMs: Date.now() - analysisStartedAt,
      },
      'Completed evidence analysis',
    );
    const isAuditReportSaved = await saveAuditReport(job.id, auditReport);
    if (!isAuditReportSaved) {
      throw new Error('Audit report could not be saved');
    }

    await processSuccessfulAuditJob({ jobId: job.id });
    workerLogger.info(
      {
        jobId: job.id,
        repository: job.repository.fullName,
        durationMs: Date.now() - jobStartedAt,
      },
      'Audit job completed successfully',
    );
  } catch (err: unknown) {
    const error = formatError(err);
    workerLogger.error(
      {
        jobId: job.id,
        repository: job.repository.fullName,
        error,
      },
      'Audit job processing failed',
    );
    await processFailedAuditJob({ jobId: job.id, error });
  } finally {
    if (workspacePath) {
      try {
        await cleanupWorkspace(workspacePath);
      } catch (error) {
        workerLogger.error(
          {
            jobId: job.id,
            workspacePath,
            err: error,
          },
          'Failed to clean up audit workspace',
        );
      }
    }
  }
}

async function pollQueuedJobs() {
  if (isPolling || isShuttingDown) return;

  isPolling = true;

  try {
    const queuedJob = await claimNextQueuedJob();

    if (queuedJob) {
      await processAuditJob(queuedJob);
    }
  } catch (error) {
    workerLogger.error({ err: error }, 'Failed to poll queued jobs');
  } finally {
    isPolling = false;
  }
}

function scheduleNextPoll(delayMs = 5000) {
  if (isShuttingDown) return;
  pollTimeout = setTimeout(() => {
    void runPollingLoop();
  }, delayMs);
}

function stopPolling() {
  if (isShuttingDown) return;

  isShuttingDown = true;

  if (pollTimeout) {
    clearTimeout(pollTimeout);
    pollTimeout = null;
  }
}

async function shutdown(signal: string) {
  workerLogger.info({ signal }, 'Worker received shutdown signal');
  stopPolling();
  await prisma.$disconnect();
  process.exit(0);
}

async function main() {
  assertNonRootWorkerUser();
  await cleanupStaleWorkspaces();
  workerLogger.info('Worker started');
  scheduleNextPoll(5000);

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

async function runPollingLoop() {
  await pollQueuedJobs();
  scheduleNextPoll(5000);
}

void main();
