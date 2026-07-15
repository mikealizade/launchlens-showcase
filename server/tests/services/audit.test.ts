import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

let createAuditJobModelImpl: (githubRepoId: string, userId: string) => Promise<{ id: string } | null> = async () =>
  ({ id: 'audit-job-1' });
let getAuditJobStatusModelImpl: (
  auditJobId: string,
  userId: string,
) => Promise<{ status: string; errorMessage: string | null } | null> = async () => ({
  status: 'QUEUED',
  errorMessage: null,
});
let getAuditResultsModelImpl: (auditJobId: string, userId: string) => Promise<unknown[]> = async () => [];
let getAuditJobRepositoryModelImpl: (
  auditJobId: string,
  userId: string,
) => Promise<{ ownerLogin: string; name: string; fullName: string } | null> = async () => null;
let getLatestAuditJobIdModelImpl: (userId: string) => Promise<string | null> = async () => null;

mock.module('../../models/audit', {
  namedExports: {
    createAuditJobModel: (githubRepoId: string, userId: string) => createAuditJobModelImpl(githubRepoId, userId),
    getAuditJobStatusModel: (auditJobId: string, userId: string) => getAuditJobStatusModelImpl(auditJobId, userId),
    getAuditResultsModel: (auditJobId: string, userId: string) => getAuditResultsModelImpl(auditJobId, userId),
    getAuditJobRepositoryModel: (auditJobId: string, userId: string) =>
      getAuditJobRepositoryModelImpl(auditJobId, userId),
    getLatestAuditJobIdModel: (userId: string) => getLatestAuditJobIdModelImpl(userId),
  },
});

const {
  createAuditJobservice,
  requestAuditJobStatusService,
  requestAuditResultsService,
  requestLatestAuditJobIdService,
} = await import('../../services/audit');

function createMockRes() {
  const res: {
    statusCode?: number;
    body?: unknown;
    status: (code: number) => typeof res;
    json: (body: unknown) => typeof res;
  } = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  return res;
}

test('createAuditJobservice returns 404 when the repository is not accessible', async () => {
  createAuditJobModelImpl = async () => null;
  const res = createMockRes();

  await createAuditJobservice(res as never, 'repo_1', 'user_123');

  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.body, { message: 'Repository not found' });
});

test('createAuditJobservice returns the created audit job on success', async () => {
  createAuditJobModelImpl = async () => ({ id: 'audit-job-2' });
  const res = createMockRes();

  await createAuditJobservice(res as never, 'repo_1', 'user_123');

  assert.deepEqual(res.body, { auditJob: { id: 'audit-job-2' } });
});

test('requestAuditJobStatusService returns 404 when the audit job does not belong to the user', async () => {
  getAuditJobStatusModelImpl = async () => null;
  const res = createMockRes();

  await requestAuditJobStatusService(res as never, 'job_1', 'user_123');

  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.body, { message: 'Status not found' });
});

test('requestAuditJobStatusService returns the scoped status payload', async () => {
  getAuditJobStatusModelImpl = async () => ({ status: 'SUCCEEDED', errorMessage: null });
  const res = createMockRes();

  await requestAuditJobStatusService(res as never, 'job_1', 'user_123');

  assert.deepEqual(res.body, { status: 'SUCCEEDED', errorMessage: null });
});

test('requestAuditResultsService returns the scoped results payload', async () => {
  getAuditResultsModelImpl = async () => [
    {
      id: 'result_1',
      kind: 'FINDING',
      section: 'securityAndAccessControl',
      category: 'auth',
      severity: 'HIGH',
      title: 'Missing auth guard',
      details: 'The route is exposed without a guard.',
      recommendation: 'Protect the route with authentication.',
      overallRisk: 'high',
      totalFindings: 2,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      verificationStatus: 'verified',
    },
    {
      id: 'result_strength_1',
      kind: 'STRENGTH',
      section: 'securityAndAccessControl',
      category: 'strength',
      severity: 'INFO',
      title: 'Strong auth guard coverage',
      details: 'Critical routes have explicit auth protection.',
      recommendation: 'No action needed',
      overallRisk: 'high',
      totalFindings: 2,
      createdAt: new Date('2026-01-01T00:00:01.000Z'),
      verificationStatus: null,
    },
    {
      id: 'result_2',
      kind: 'FINDING',
      section: 'uxAndAccessibility',
      category: 'labels',
      severity: 'LOW',
      title: 'Missing labels',
      details: 'Some controls are unlabeled.',
      recommendation: 'Add accessible labels.',
      overallRisk: 'high',
      totalFindings: 2,
      createdAt: new Date('2026-01-02T00:00:00.000Z'),
      verificationStatus: 'unverified',
    },
  ];
  getAuditJobRepositoryModelImpl = async () => ({
    ownerLogin: 'acme',
    name: 'launchlens',
    fullName: 'acme/launchlens',
  });
  const res = createMockRes();

  await requestAuditResultsService(res as never, 'job_1', 'user_123');

  assert.deepEqual(res.body, {
    repositoryOwnerLogin: 'acme',
    repositoryName: 'launchlens',
    repositoryFullName: 'acme/launchlens',
    strengths: [
      {
        section: 'securityAndAccessControl',
        title: 'Strong auth guard coverage',
        details: 'Critical routes have explicit auth protection.',
      },
    ],
    sections: [
      {
        auditJobId: 'job_1',
        repositoryOwnerLogin: 'acme',
        repositoryName: 'launchlens',
        repositoryFullName: 'acme/launchlens',
        section: 'securityAndAccessControl',
        category: 'auth',
        severity: 'HIGH',
        title: 'Missing auth guard',
        summary: 'The route is exposed without a guard',
        details: 'The route is exposed without a guard.',
        recommendation: 'Protect the route with authentication.',
        overallRisk: 'high',
        sectionFindings: [
          {
            id: 'result_1',
            section: 'securityAndAccessControl',
            category: 'auth',
            severity: 'HIGH',
            title: 'Missing auth guard',
            details: 'The route is exposed without a guard.',
            recommendation: 'Protect the route with authentication.',
            overallRisk: 'high',
            totalFindings: 2,
            createdAt: '2026-01-01T00:00:00.000Z',
            verificationStatus: 'verified',
          },
        ],
        totalFindings: 2,
      },
      {
        auditJobId: 'job_1',
        repositoryOwnerLogin: 'acme',
        repositoryName: 'launchlens',
        repositoryFullName: 'acme/launchlens',
        section: 'uxAndAccessibility',
        category: 'labels',
        severity: 'LOW',
        title: 'Missing labels',
        summary: 'Some controls are unlabeled',
        details: 'Some controls are unlabeled.',
        recommendation: 'Add accessible labels.',
        overallRisk: 'high',
        sectionFindings: [
          {
            id: 'result_2',
            section: 'uxAndAccessibility',
            category: 'labels',
            severity: 'LOW',
            title: 'Missing labels',
            details: 'Some controls are unlabeled.',
            recommendation: 'Add accessible labels.',
            overallRisk: 'high',
            totalFindings: 2,
            createdAt: '2026-01-02T00:00:00.000Z',
            verificationStatus: 'unverified',
          },
        ],
        totalFindings: 2,
      },
    ],
  });
});

test('requestLatestAuditJobIdService returns null when the user has no audits', async () => {
  getLatestAuditJobIdModelImpl = async () => null;
  const res = createMockRes();

  await requestLatestAuditJobIdService(res as never, 'user_123');

  assert.deepEqual(res.body, { auditJobId: null });
});

test('requestLatestAuditJobIdService returns the latest audit job id', async () => {
  getLatestAuditJobIdModelImpl = async () => 'audit-job-99';
  const res = createMockRes();

  await requestLatestAuditJobIdService(res as never, 'user_123');

  assert.deepEqual(res.body, { auditJobId: 'audit-job-99' });
});
