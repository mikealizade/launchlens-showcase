import { chmod, mkdtemp, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildClonePath, buildGitCloneEnv } from './workerSafety';
import type { CloneGithubRepositoryInput, ClonedRepository } from './types';

async function runGitClone(args: string[], env: NodeJS.ProcessEnv) {
  return await new Promise<void>((resolve, reject) => {
    const child = spawn('git', args, {
      env,
      stdio: 'inherit',
    });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`git exited with code ${code ?? 'unknown'}`));
    });
  });
}

export async function cloneGithubRepository(input: CloneGithubRepositoryInput, accessToken: string): Promise<ClonedRepository> {
  const workspace = await mkdtemp(path.join(tmpdir(), `launchlens-audit-${input.jobId}-`));
  await chmod(workspace, 0o700);
  const askPassPath = path.join(workspace, 'git-askpass.sh');

  await writeFile(
    askPassPath,
    `#!/bin/sh
case "$1" in
  *Username*) echo "x-access-token" ;;
  *Password*) echo "$GITHUB_TOKEN" ;;
  *) echo "$GITHUB_TOKEN" ;;
esac
`,
    { mode: 0o700 },
  );

  await chmod(askPassPath, 0o700);

  const clonePath = buildClonePath(workspace, input.ownerLogin, input.name);
  const repoUrl = `https://github.com/${input.ownerLogin}/${input.name}.git`;
  const cloneArgs = ['clone', '--depth', '1'];

  if (input.defaultBranch) {
    cloneArgs.push('--single-branch', '--branch', input.defaultBranch);
  }

  cloneArgs.push(repoUrl, clonePath);

  await runGitClone(cloneArgs, buildGitCloneEnv(accessToken, askPassPath));

  return { clonePath, workspacePath: workspace };
}
