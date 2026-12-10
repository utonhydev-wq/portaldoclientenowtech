import { Buffer } from 'node:buffer';
import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import process from 'node:process';

interface VercelApiRequest extends IncomingMessage {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelApiResponse extends ServerResponse {
  status?: (code: number) => VercelApiResponse;
  json?: (payload: unknown) => VercelApiResponse;
}

interface GoogleErrorPayload {
  error?:
    | string
    | {
        code?: number;
        message?: string;
        status?: string;
      };
  error_description?: string;
}

interface AccountsLookupPayload extends GoogleErrorPayload {
  users?: Array<{
    localId?: string;
    disabled?: boolean;
  }>;
}

interface FirestoreDocumentPayload extends GoogleErrorPayload {
  fields?: {
    role?: {
      stringValue?: string;
    };
  };
}

const GOOGLE_TOKEN_URI = 'https://oauth2.googleapis.com/token';
const GOOGLE_AUTH_SCOPES =
  'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/datastore';

function sendJson(res: VercelApiResponse, statusCode: number, payload: unknown): void {
  res.setHeader('Cache-Control', 'no-store');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode).json(payload);
    return;
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function cleanEnvValue(value: string | undefined): string {
  return (value ?? '').trim().replace(/^["']|["']$/g, '').trim();
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function extractGoogleErrorMessage(payload: GoogleErrorPayload | null, status: number): string {
  if (payload?.error_description) {
    return payload.error_description;
  }
  if (typeof payload?.error === 'string' && payload.error) {
    return payload.error;
  }
  if (
    payload?.error &&
    typeof payload.error === 'object' &&
    typeof payload.error.message === 'string' &&
    payload.error.message
  ) {
    return payload.error.message;
  }
  return `HTTP ${status}`;
}

function getSafeErrorMessage(err: unknown): string {
  const rawMessage =
    err instanceof Error && err.message
      ? err.message
      : typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message || '')
        : '';

  if (!rawMessage) {
    return 'Erro interno ao excluir cliente.';
  }

  if (/BEGIN[A-Z ]*PRIVATE KEY/i.test(rawMessage)) {
    return 'Formato inválido em FIREBASE_PRIVATE_KEY no servidor.';
  }

  return rawMessage;
}

function createServiceAccountJwt(clientEmail: string, privateKey: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: clientEmail,
    sub: clientEmail,
    aud: GOOGLE_TOKEN_URI,
    scope: GOOGLE_AUTH_SCOPES,
    iat: now,
    exp: now + 3600,
  };

  const signingInput = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
    JSON.stringify(payload)
  )}`;

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();

  const signature = signer.sign(privateKey);
  return `${signingInput}.${base64UrlEncode(signature)}`;
}

async function fetchGoogleAccessToken(
  clientEmail: string,
  privateKey: string
): Promise<string> {
  const assertion = createServiceAccountJwt(clientEmail, privateKey);
  const formBody = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });

  const response = await fetch(GOOGLE_TOKEN_URI, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formBody.toString(),
  });

  const data = await parseJsonSafe<GoogleErrorPayload & { access_token?: string }>(response);

  if (!response.ok || typeof data?.access_token !== 'string' || !data.access_token) {
    const detail = extractGoogleErrorMessage(data, response.status);
    throw new Error(`Falha na autenticação da conta de serviço: ${detail}`);
  }

  return data.access_token;
}

export default async function handler(
  req: VercelApiRequest,
  res: VercelApiResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Método não permitido. Utilize POST.' });
    return;
  }

  const rawAuthHeader = req.headers.authorization ?? req.headers.Authorization;
  const authHeader = Array.isArray(rawAuthHeader) ? rawAuthHeader[0] : rawAuthHeader;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    sendJson(res, 401, {
      error: 'Autenticação obrigatória. Token de acesso ausente.',
    });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    sendJson(res, 401, {
      error: 'Autenticação obrigatória. Token de acesso inválido.',
    });
    return;
  }

  const projectId = cleanEnvValue(process.env.FIREBASE_PROJECT_ID);
  const clientEmail = cleanEnvValue(process.env.FIREBASE_CLIENT_EMAIL);
  const rawKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !rawKey || !rawKey.trim()) {
    sendJson(res, 500, {
      error: 'Variáveis de ambiente do Firebase Admin ausentes no servidor.',
    });
    return;
  }

  const privateKey = rawKey
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n');

  if (!privateKey) {
    sendJson(res, 500, {
      error: 'Variáveis de ambiente do Firebase Admin ausentes no servidor.',
    });
    return;
  }

  try {
    const accessToken = await fetchGoogleAccessToken(clientEmail, privateKey);
    const encodedProjectId = encodeURIComponent(projectId);

    // 1. Validate caller's Firebase ID token via Identity Toolkit REST API
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${encodedProjectId}/accounts:lookup`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ idToken }),
      }
    );

    const lookupData = await parseJsonSafe<AccountsLookupPayload>(lookupRes);

    if (!lookupRes.ok) {
      const detail = extractGoogleErrorMessage(lookupData, lookupRes.status);
      if (
        lookupRes.status === 400 ||
        lookupRes.status === 401 ||
        /INVALID_ID_TOKEN|EXPIRED_ID_TOKEN|TOKEN_EXPIRED|USER_NOT_FOUND|USER_DISABLED/i.test(
          detail
        )
      ) {
        sendJson(res, 401, {
          error: 'Sessão inválida ou expirada. Faça login novamente e tente de novo.',
        });
        return;
      }
      throw new Error(`Erro ao validar sessão do administrador: ${detail}`);
    }

    const callerUser = Array.isArray(lookupData?.users) ? lookupData.users[0] : undefined;
    const callerUid =
      callerUser && typeof callerUser.localId === 'string' ? callerUser.localId.trim() : '';

    if (!callerUid || callerUser?.disabled) {
      sendJson(res, 401, {
        error: 'Sessão inválida ou expirada. Faça login novamente e tente de novo.',
      });
      return;
    }

    // 2. Confirm caller has role === 'admin' in Cloud Firestore
    const callerDocRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodedProjectId}/databases/(default)/documents/users/${encodeURIComponent(
        callerUid
      )}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (callerDocRes.status === 404) {
      sendJson(res, 403, {
        error: 'Acesso negado. Apenas administradores podem excluir clientes.',
      });
      return;
    }

    const callerDocData = await parseJsonSafe<FirestoreDocumentPayload>(callerDocRes);

    if (!callerDocRes.ok) {
      const detail = extractGoogleErrorMessage(callerDocData, callerDocRes.status);
      throw new Error(`Erro ao verificar permissão no Firestore: ${detail}`);
    }

    if (callerDocData?.fields?.role?.stringValue !== 'admin') {
      sendJson(res, 403, {
        error: 'Acesso negado. Apenas administradores podem excluir clientes.',
      });
      return;
    }

    // 3. Parse and validate target { uid }
    let body: Record<string, unknown> = {};
    try {
      const parsed: unknown =
        typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        body = parsed as Record<string, unknown>;
      }
    } catch {
      sendJson(res, 400, { error: 'Corpo da requisição JSON inválido.' });
      return;
    }

    const uid = typeof body.uid === 'string' ? body.uid.trim() : '';

    if (
      !uid ||
      uid.length > 128 ||
      uid.includes('/') ||
      uid.includes('..') ||
      uid.includes('?') ||
      uid.includes('#') ||
      /\s/.test(uid)
    ) {
      sendJson(res, 400, {
        error: 'Identificador do cliente (uid) inválido.',
      });
      return;
    }

    if (uid === callerUid) {
      sendJson(res, 400, {
        error: 'Não é permitido excluir a própria conta de administrador.',
      });
      return;
    }

    // 4. Delete target account from Firebase Authentication (ignore USER_NOT_FOUND)
    const deleteAuthRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${encodedProjectId}/accounts:delete`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ localId: uid }),
      }
    );

    if (!deleteAuthRes.ok) {
      const deleteAuthData = await parseJsonSafe<GoogleErrorPayload>(deleteAuthRes);
      const detail = extractGoogleErrorMessage(deleteAuthData, deleteAuthRes.status);
      if (!/USER_NOT_FOUND/i.test(detail)) {
        throw new Error(`Erro ao excluir acesso no Firebase Auth: ${detail}`);
      }
    }

    // 5. Delete client document from Cloud Firestore (and optional internal notes)
    const encodedTargetUid = encodeURIComponent(uid);
    const deleteDocRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodedProjectId}/databases/(default)/documents/users/${encodedTargetUid}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!deleteDocRes.ok && deleteDocRes.status !== 404) {
      const deleteDocData = await parseJsonSafe<GoogleErrorPayload>(deleteDocRes);
      const detail = extractGoogleErrorMessage(deleteDocData, deleteDocRes.status);
      throw new Error(`Erro ao excluir cadastro no Firestore: ${detail}`);
    }

    await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodedProjectId}/databases/(default)/documents/clientInternalNotes/${encodedTargetUid}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    ).catch(() => undefined);

    sendJson(res, 200, { success: true });
  } catch (err: unknown) {
    console.error('[api/delete-user] Error deleting user:', err);
    sendJson(res, 500, {
      error: getSafeErrorMessage(err),
    });
  }
}
