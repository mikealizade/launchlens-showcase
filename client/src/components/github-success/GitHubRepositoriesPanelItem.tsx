import { LuCircleCheck } from 'react-icons/lu';
import type { GithubRepository } from '../types';

type Props = {
  repository: GithubRepository;
  isSelected: boolean;
  onSelect: (repository: GithubRepository) => void;
};

function formatName(name: string) {
  return name.replace(/-/g, ' ');
}

export function GitHubRepositoriesPanelItem({ repository, isSelected, onSelect }: Props) {
  return (
    <button
      type="button"
      onClick={() => onSelect(repository)}
      aria-pressed={isSelected}
      className={`group flex w-full items-center justify-between gap-4 rounded-[20px] px-4 py-4 text-left transition hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-24px_rgba(15,23,42,0.35)] ${
        isSelected
          ? 'border border-brand bg-brand text-white shadow-[0_14px_28px_-22px_rgba(15,23,42,0.38)] hover:bg-brand-strong'
          : 'border border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${isSelected ? 'bg-white' : 'bg-brand'}`} />
          <p className={`truncate text-sm font-semibold ${isSelected ? 'text-white' : 'text-slate-900'}`}>
            {formatName(repository.name)}
          </p>
        </div>
        <p className={`mt-1 truncate text-xs ${isSelected ? 'text-white/75' : 'text-slate-500'}`}>
          {repository.fullName}
        </p>
      </div>
      {isSelected ? (
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-brand">
          <LuCircleCheck className="h-4 w-4" aria-hidden="true" />
          Selected
        </span>
      ) : (
        <span className="inline-flex items-center gap-2 rounded-full bg-accent-orange px-3 py-1 text-xs font-medium text-white transition group-hover:bg-accent-orange-bright group-hover:text-white">
          Select
        </span>
      )}
    </button>
  );
}
