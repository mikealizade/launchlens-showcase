import type { GithubRepository } from '../types';
import { GitHubRepositoriesPanelItem } from './GitHubRepositoriesPanelItem';

type Props = {
  isLoading: boolean;
  repositories: GithubRepository[] | null;
  selectedRepository: GithubRepository | null;
  onSelectRepository: (repository: GithubRepository) => void;
};

export function Repositories({ isLoading, repositories, selectedRepository, onSelectRepository }: Props) {
  return (
    <div className="mt-5 space-y-3">
      {isLoading ? (
        <div className="rounded-[20px] border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">
          Loading your repositories...
        </div>
      ) : repositories && repositories.length > 0 ? (
        repositories.map((repo) => (
          <GitHubRepositoriesPanelItem
            key={repo.githubRepoId}
            repository={repo}
            isSelected={selectedRepository?.githubRepoId === repo.githubRepoId}
            onSelect={onSelectRepository}
          />
        ))
      ) : (
        <div className="rounded-[20px] border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">
          No repositories were returned.
        </div>
      )}
    </div>
  );
}
