import { Router } from 'express';
import {
  requestAuditJobStatus,
  createAuditJob,
  requestAuditResults,
  requestLatestAuditJobId,
} from '../controllers/audit';
import { verifyUser } from '../middleware/verifyUser';

const router = Router();

router.get('/auditjob/:auditJobId', verifyUser, requestAuditJobStatus);
router.get('/auditresults/:auditJobId', verifyUser, requestAuditResults);
router.post('/auditjob', verifyUser, createAuditJob);
router.get('/audits/latest', verifyUser, requestLatestAuditJobId);

export default router;
