import { Octokit } from 'octokit';
import type { GitHubRepoResponse } from './types';
import { getUser } from '../models/user';

export const requestGithubRepositoriesService = async (
  accessToken: string,
  userId?: string,
): Promise<GitHubRepoResponse> => {
  const octokit = new Octokit({
    auth: accessToken,
  });

  const response = await octokit.request('GET /installation/repositories', {
    per_page: 100,
  });

  const userData = userId ? await getUser(userId) : null;

  const repositories = response.data.repositories.map((repository) => ({
    githubRepoId: repository.id.toString(),
    ownerLogin: repository.owner?.login ?? '',
    name: repository.name,
    fullName: repository.full_name,
    htmlUrl: repository.html_url ?? null,
    private: repository.private,
    archived: repository.archived,
    defaultBranch: repository.default_branch ?? null,
    pushedAt: repository.pushed_at ? new Date(repository.pushed_at) : null,
  }));

  return { repositories, userData };
};
