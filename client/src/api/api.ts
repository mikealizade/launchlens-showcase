import type {
  AdminContactMessage,
  AdminContactMessageCreateRecord,
  AdminContactMessageUpdateRecord,
  AuditResultsResponse,
  LatestAuditJobResponse,
  PurchaseRecord,
  PurchaseUpdateRecord,
} from '../components/types';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '');
type GetToken = () => Promise<string | null>;

function buildApiUrl(path: string) {
  return `${apiBaseUrl ?? ''}${path}`;
}

export async function apiFetch(path: string, options: RequestInit = {}, getToken?: GetToken) {
  const headers = new Headers(options.headers);

  if (getToken) {
    const token = await getToken();

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  return fetch(buildApiUrl(path), {
    ...options,
    headers,
  });
}

type GithubInstallResponse = {
  installUrl: string;
};

export const connectToGitHub = async (getToken?: GetToken) => {
  const response = await apiFetch('/api/github/install', {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  }, getToken);

  if (!response.ok) {
    throw new Error(`Failed to start GitHub install flow: ${response.status}`);
  }

  const data = (await response.json()) as GithubInstallResponse;
  window.location.href = data.installUrl;
};

// this is badly names - change to reflect task
export const getGithubRepositories = async (getToken?: GetToken) => {
  const response = await apiFetch('/api/github/repositories', {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  }, getToken);

  if (!response.ok) {
    throw new Error(`Failed to get GitHub repositories: ${response.status}`);
  }

  return response.json();
};

export const createAuditJob = async (githubRepoId: string, getToken?: GetToken) => {
  const response = await apiFetch('/api/auditjob', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ githubRepoId }),
  }, getToken);

  if (!response.ok) {
    throw new Error(`Failed to run audit job: ${response.status}`);
  }

  return response.json();
};

export const getAuditStatus = async (auditJobId: string, getToken?: GetToken) => {
  const response = await apiFetch(`/api/auditjob/${auditJobId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  }, getToken);

  if (!response.ok) {
    throw new Error(`Failed to run audit job: ${response.status}`);
  }

  return response.json();
};

export const getAuditResults = async (auditJobId: string, getToken?: GetToken): Promise<AuditResultsResponse> => {
  const response = await apiFetch(`/api/auditresults/${auditJobId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  }, getToken);

  if (!response.ok) {
    throw new Error('Failed to get audit results');
  }

  return response.json();
};

export const getAuditLatestAuditJobId = async (getToken?: GetToken): Promise<LatestAuditJobResponse> => {
  const response = await apiFetch('/api/audits/latest', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  }, getToken);

  if (!response.ok) {
    throw new Error('Failed to get latest audit');
  }

  return response.json();
};

export const checkGithubInstallationForUser = async (getToken?: GetToken) => {
  const response = await apiFetch('/api/github/installationid', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  }, getToken);

  if (!response.ok) {
    throw new Error('Unable to check installation id of returning user');
  }

  return response.json();
};

export const getPurchaseSessionStatus = async (sessionId: string, getToken?: GetToken) => {
  const response = await apiFetch(`/api/stripe/session-status?session_id=${encodeURIComponent(sessionId)}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  }, getToken);

  if (!response.ok) {
    throw new Error('Unable to get Stripe session status');
  }

  return response.json();
};

export const checkUserPurchaseStatus = async (getToken?: GetToken) => {
  const response = await apiFetch('/api/check-user-purchase-status', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  }, getToken);

  if (!response.ok) {
    throw new Error('Unable to check user purchase status');
  }

  return response.json();
};

export const createPurchaseRecord = async (purchaseRecord: PurchaseRecord, getToken?: GetToken) => {
  const response = await apiFetch('/api/create-purchase', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(purchaseRecord),
  }, getToken);

  if (!response.ok) {
    throw new Error('Unable to create purchase record');
  }

  return response.json();
};

export const updatePurchaseRecord = async (purchaseRecord: PurchaseUpdateRecord, getToken?: GetToken) => {
  const response = await apiFetch('/api/update-purchase', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(purchaseRecord),
  }, getToken);

  if (!response.ok) {
    throw new Error('Unable to update purchase record');
  }

  return response.json();
};

export const createAdminContactMessage = async (
  contactMessage: AdminContactMessageCreateRecord,
  getToken?: GetToken,
): Promise<{ contactMessage: AdminContactMessage }> => {
  const response = await apiFetch('/api/admin/contact-messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(contactMessage),
  }, getToken);

  if (!response.ok) {
    throw new Error(`Unable to submit contact message: ${response.status}`);
  }

  return response.json();
};

export const getAdminContactMessages = async (getToken?: GetToken): Promise<{ contactMessages: AdminContactMessage[] }> => {
  const response = await apiFetch('/api/admin/contact-messages', {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  }, getToken);

  if (!response.ok) {
    throw new Error(`Unable to load contact messages: ${response.status}`);
  }

  return response.json();
};

export const updateAdminContactMessage = async (
  contactMessage: AdminContactMessageUpdateRecord,
  getToken?: GetToken,
): Promise<{ contactMessage: AdminContactMessage }> => {
  const response = await apiFetch(`/api/admin/contact-messages/${encodeURIComponent(contactMessage.id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(contactMessage),
  }, getToken);

  if (!response.ok) {
    throw new Error(`Unable to update contact message: ${response.status}`);
  }

  return response.json();
};
