import { prisma } from '../lib/prisma';
import type { InstallationData, StoreRepositoryDataInput } from './types';
import type { GithubRepository } from '../services/types';

export const storeGithubInstallationData = async ({ installationId, userId }: InstallationData) => {
  const installationData = await prisma.$transaction([
    // set all installation records for that user to inactive
    prisma.githubInstallation.updateMany({
      where: {
        userId,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    }),

    // set to active for that user for that installationId
    prisma.githubInstallation.upsert({
      where: {
        installationId,
      },
      update: {
        userId,
        isActive: true,
      },
      create: {
        installationId,
        userId,
        isActive: true,
      },
    }),
  ]);

  return installationData;
};

export const getInstallationId = async (userId: string) => {
  const installationData = await prisma.githubInstallation.findFirst({
    where: {
      userId,
      isActive: true,
    },
  });

  return installationData?.installationId ?? null;
};

export const storeRepositoryData = async ({ installationId, repositories }: StoreRepositoryDataInput) => {
  const installation = await prisma.githubInstallation.findUnique({
    where: {
      installationId,
    },
    select: {
      id: true,
    },
  });

  if (!installation) {
    throw new Error(`No GitHub installation found for installationId: ${installationId}`);
  }

  const toRepositoryData = (repository: GithubRepository) => ({
    installationId: installation.id,
    ownerLogin: repository.ownerLogin,
    name: repository.name,
    fullName: repository.fullName,
    htmlUrl: repository.htmlUrl,
    private: repository.private,
    archived: repository.archived,
    defaultBranch: repository.defaultBranch,
    pushedAt: repository.pushedAt,
  });

  return prisma.$transaction(
    repositories.map((repository) =>
      prisma.githubRepository.upsert({
        where: {
          githubRepoId: BigInt(repository.githubRepoId),
        },
        update: {
          ...toRepositoryData(repository),
        },
        create: {
          githubRepoId: BigInt(repository.githubRepoId),
          ...toRepositoryData(repository),
        },
      }),
    ),
  );
};
