import { Router } from 'express';
import { getGithubRepositories } from '../controllers/installationAccessToken';
import { verifyUser } from '../middleware/verifyUser';

const router = Router();

router.get('/github/repositories', verifyUser, getGithubRepositories);

export default router;
