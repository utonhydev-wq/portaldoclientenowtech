import type { IncomingMessage, ServerResponse } from 'node:http';
import process from 'node:process';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

interface VercelApiRequest extends IncomingMessage {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelApiResponse extends ServerResponse {
  status?: (code: number) => VercelApiResponse;
  json?: (payload: unknown) => VercelApiResponse;
}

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

function ensureFirebaseAdminInitialized(): void {
  if (getApps().length > 0) {
    return;
  }

  const projectId = cleanEnvValue(process.env.FIREBASE_PROJECT_ID);
  const clientEmail = cleanEnvValue(process.env.FIREBASE_CLIENT_EMAIL);
  const rawKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !rawKey || !rawKey.trim()) {
    throw new Error('FIREBASE_ADMIN_ENV_MISSING');
  }

  const privateKey = rawKey
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n');

  if (!privateKey) {
    throw new Error('FIREBASE_ADMIN_ENV_MISSING');
  }

  initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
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

  try {
    ensureFirebaseAdminInitialized();
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'FIREBASE_ADMIN_ENV_MISSING') {
      sendJson(res, 500, {
        error: 'Variáveis de ambiente do Firebase Admin ausentes no servidor.',
      });
      return;
    }
    console.error('[api/delete-user] Firebase Admin init failed:', err);
    sendJson(res, 500, {
      error: getSafeErrorMessage(err),
    });
    return;
  }

  try {
    let callerUid: string;
    try {
      const decodedToken = await getAuth().verifyIdToken(idToken);
      callerUid = decodedToken.uid;
    } catch {
      sendJson(res, 401, {
        error: 'Sessão inválida ou expirada. Faça login novamente e tente de novo.',
      });
      return;
    }

    const firestore = getFirestore();
    const callerDoc = await firestore.collection('users').doc(callerUid).get();

    if (!callerDoc.exists || callerDoc.data()?.role !== 'admin') {
      sendJson(res, 403, {
        error: 'Acesso negado. Apenas administradores podem excluir clientes.',
      });
      return;
    }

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

    try {
      await getAuth().deleteUser(uid);
    } catch (authErr: unknown) {
      const code =
        typeof authErr === 'object' && authErr !== null && 'code' in authErr
          ? String((authErr as { code?: unknown }).code)
          : '';
      if (code !== 'auth/user-not-found') {
        throw authErr;
      }
    }

    await firestore.collection('users').doc(uid).delete();
    await firestore
      .collection('clientInternalNotes')
      .doc(uid)
      .delete()
      .catch(() => undefined);

    sendJson(res, 200, { success: true });
  } catch (err: unknown) {
    console.error('[api/delete-user] Error deleting user:', err);
    sendJson(res, 500, {
      error: getSafeErrorMessage(err),
    });
  }
}
