import type { Request, Response } from 'express';
import {
  createAuditJobservice,
  requestAuditJobStatusService,
  requestAuditResultsService,
  requestLatestAuditJobIdService,
} from '../services/audit';
import { logger } from '../lib/logger';
import { z } from 'zod';

const githubRepoIdSchema = z.object({
  githubRepoId: z.string().nonempty(),
});

export const createAuditJob = async (req: Request, res: Response) => {
  const userId = res.locals.userId;
  const parsedRepoId = githubRepoIdSchema.safeParse(req.body);

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  if (!parsedRepoId.success) {
    logger.warn({ userId, body: req.body }, 'Invalid audit job create request');
    return res.status(400).json({ message: 'Valid githubRepoId is required' });
  }

  const { githubRepoId } = parsedRepoId.data;

  return createAuditJobservice(res, githubRepoId, userId);
};

export const requestAuditJobStatus = async (req: Request, res: Response) => {
  const userId = res.locals.userId;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const { auditJobId } = req.params;

  if (typeof auditJobId !== 'string') {
    logger.warn({ userId, params: req.params }, 'Invalid audit job status request');
    return res.status(400).json({ message: 'auditJobId is required' });
  }

  return requestAuditJobStatusService(res, auditJobId, userId);
};

export const requestAuditResults = async (req: Request, res: Response) => {
  const userId = res.locals.userId;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const { auditJobId } = req.params;

  if (typeof auditJobId !== 'string') {
    logger.warn({ userId, params: req.params }, 'Invalid audit results request');
    return res.status(400).json({ message: 'auditJobId is required' });
  }

  return requestAuditResultsService(res, auditJobId, userId);
};

export const requestLatestAuditJobId = async (_req: Request, res: Response) => {
  const userId = res.locals.userId;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  return requestLatestAuditJobIdService(res, userId);
};
