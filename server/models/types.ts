export type State = { state: string };

export type StoredState = {
  id: string;
  state: string;
  userId: string;
  expiresAt: Date;
  consumedAt: Date | null;
};

export type InstallationData = {
  installationId: string;
  userId: string;
};

export type StoreRepositoryDataInput = {
  installationId: string;
  repositories: Array<{
    githubRepoId: string;
    ownerLogin: string;
    name: string;
    fullName: string;
    htmlUrl: string | null;
    private: boolean;
    archived: boolean;
    defaultBranch: string | null;
    pushedAt: Date | null;
  }>;
};
