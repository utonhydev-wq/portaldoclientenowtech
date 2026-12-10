import type { IncomingMessage, ServerResponse } from 'node:http';
import process from 'node:process';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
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

function getFirebaseAdminApp(): App {
  const existingApps = getApps();
  if (existingApps.length > 0) {
    return existingApps[0];
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();
  const privateKey = rawPrivateKey
    ?.replace(/^["']|["']$/g, '')
    .replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('FIREBASE_ADMIN_CONFIG_MISSING');
  }

  return initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
}

function parseRequestBody(body: unknown): Record<string, unknown> | null {
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    return body as Record<string, unknown>;
  }
  if (typeof body === 'string' && body.trim()) {
    try {
      const parsed: unknown = JSON.parse(body);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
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

  const rawAuthHeader = req.headers.authorization;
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

  let adminApp: App;
  try {
    adminApp = getFirebaseAdminApp();
  } catch (err) {
    if (err instanceof Error && err.message === 'FIREBASE_ADMIN_CONFIG_MISSING') {
      sendJson(res, 500, {
        error:
          'Serviço de exclusão não configurado no servidor. Verifique as variáveis de ambiente na Vercel.',
      });
      return;
    }
    console.error('[api/delete-user] Admin SDK initialization error');
    sendJson(res, 500, {
      error: 'Falha ao inicializar o serviço administrativo no servidor.',
    });
    return;
  }

  const adminAuth = getAuth(adminApp);

  let callerUid: string;
  try {
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    callerUid = decodedToken.uid;
  } catch {
    sendJson(res, 401, {
      error: 'Sessão inválida ou expirada. Faça login novamente e tente de novo.',
    });
    return;
  }

  try {
    const firestore = getFirestore(adminApp);
    const callerDoc = await firestore.collection('users').doc(callerUid).get();

    if (!callerDoc.exists || callerDoc.data()?.role !== 'admin') {
      sendJson(res, 403, {
        error: 'Acesso negado. Apenas administradores podem excluir clientes.',
      });
      return;
    }

    const parsedBody = parseRequestBody(req.body);
    const targetUid =
      parsedBody && typeof parsedBody.uid === 'string' ? parsedBody.uid.trim() : '';

    if (
      !targetUid ||
      targetUid.length > 128 ||
      targetUid.includes('/') ||
      targetUid.includes('..') ||
      /\s/.test(targetUid)
    ) {
      sendJson(res, 400, {
        error: 'Identificador do cliente inválido.',
      });
      return;
    }

    if (targetUid === callerUid) {
      sendJson(res, 400, {
        error: 'Não é permitido excluir a própria conta de administrador.',
      });
      return;
    }

    try {
      await adminAuth.deleteUser(targetUid);
    } catch (authErr: unknown) {
      const code =
        typeof authErr === 'object' && authErr !== null && 'code' in authErr
          ? String((authErr as { code?: unknown }).code)
          : '';
      if (code !== 'auth/user-not-found') {
        throw authErr;
      }
    }

    await firestore.collection('users').doc(targetUid).delete();
    await firestore
      .collection('clientInternalNotes')
      .doc(targetUid)
      .delete()
      .catch(() => undefined);

    sendJson(res, 200, { success: true });
  } catch {
    console.error('[api/delete-user] Error while deleting client account');
    sendJson(res, 500, {
      error: 'Não foi possível excluir o cliente no servidor. Tente novamente em instantes.',
    });
  }
}
