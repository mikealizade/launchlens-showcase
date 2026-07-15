import { getGithubInstallationAccessToken } from '../lib/githubAccessToken';
import type { Request, Response } from 'express';
import { getInstallationId, storeRepositoryData } from '../models/storeGithubInstallationData';
import { logger } from '../lib/logger';
import { requestGithubRepositoriesService } from './githubRepositories';

export const requestInstallationAccessTokenService = async (_req: Request, res: Response, userId: string) => {
  const installationId = await getInstallationId(userId);

  if (!installationId) {
    logger.warn({ userId }, 'No GitHub installation found for repository fetch');
    return res.status(401).json({ message: 'There is no installation ID to create the access token' });
  }

  // get the token from Github to be able to get repo listing
  const accessToken = await getGithubInstallationAccessToken(installationId);
  // then get the repos from Github
  const { repositories, userData = null } = await requestGithubRepositoriesService(accessToken, userId);
  await storeRepositoryData({ installationId, repositories });

  return res.json({ repositories, userData });
};
