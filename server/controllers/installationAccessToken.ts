import type { Request, Response } from 'express';
import { requestInstallationAccessTokenService } from '../services/installationAccessToken';

export const getGithubRepositories = async (req: Request, res: Response) => {
  const userId = res.locals.userId;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  return requestInstallationAccessTokenService(req, res, userId);
};
