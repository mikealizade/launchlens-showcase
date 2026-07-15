import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

let requestImpl: (
  route: string,
  args: unknown,
  auth: string,
) => Promise<{ data: { repositories: unknown[] } }> = async () => ({
  data: { repositories: [] },
});

class OctokitMock {
  config: { auth: string };

  constructor(config: { auth: string }) {
    this.config = config;
  }

  request = async (route: string, args: unknown) => {
    return requestImpl(route, args, this.config.auth);
  };
}

mock.module('octokit', {
  namedExports: {
    Octokit: OctokitMock,
  },
});

const { requestGithubRepositoriesService } = await import('../../services/githubRepositories');

test('requestGithubRepositoriesService maps GitHub repository metadata into LaunchLens repo records', async () => {
  requestImpl = async (route, args, auth) => {
    assert.equal(route, 'GET /installation/repositories');
    assert.deepEqual(args, { per_page: 100 });
    assert.equal(auth, 'token_123');

    return {
      data: {
        repositories: [
          {
            id: 42,
            owner: { login: 'acme' },
            name: 'launchlens',
            full_name: 'acme/launchlens',
            html_url: 'https://github.com/acme/launchlens',
            private: true,
            archived: false,
            default_branch: 'main',
            pushed_at: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
    };
  };

  const result = await requestGithubRepositoriesService('token_123');

  assert.deepEqual(result, {
    repositories: [
      {
        githubRepoId: '42',
        ownerLogin: 'acme',
        name: 'launchlens',
        fullName: 'acme/launchlens',
        htmlUrl: 'https://github.com/acme/launchlens',
        private: true,
        archived: false,
        defaultBranch: 'main',
        pushedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    ],
    userData: null,
  });
});

test('requestGithubRepositoriesService returns an empty repository list when GitHub has none', async () => {
  requestImpl = async () => ({
    data: { repositories: [] },
  });

  const result = await requestGithubRepositoriesService('token_empty');

  assert.deepEqual(result, { repositories: [], userData: null });
});

test('requestGithubRepositoriesService surfaces GitHub API failures', async () => {
  requestImpl = async () => {
    throw new Error('GitHub unavailable');
  };

  await assert.rejects(() => requestGithubRepositoriesService('token_fail'), /GitHub unavailable/);
});
