import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  type Firestore,
} from 'firebase/firestore';
import {
  type ClientProfile,
  type NewClientFormData,
  type ProjectStage,
  computeEtapaAtual,
  createInitialStages,
  normalizeStages,
  getTodayIsoDate,
} from '../types/solar';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !firebaseConfig.apiKey.startsWith('SUA_')
);

let primaryApp: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (isFirebaseConfigured) {
  const existingPrimary = getApps().find((a) => a.name === '[DEFAULT]');
  primaryApp = existingPrimary || initializeApp(firebaseConfig);
  authInstance = getAuth(primaryApp);
  dbInstance = getFirestore(primaryApp);

  // Persist session locally so PWA users stay logged in on iPhone Safari and Android Chrome
  void setPersistence(authInstance, browserLocalPersistence).catch(() => undefined);
}

export const auth = authInstance;
export const db = dbInstance;

function requireFirebase(): { auth: Auth; db: Firestore } {
  if (!authInstance || !dbInstance) {
    throw new Error(
      'Firebase não configurado. Defina as variáveis VITE_FIREBASE_* na Vercel ou no arquivo .env.'
    );
  }
  return { auth: authInstance, db: dbInstance };
}

function getSecondaryAuth(): Auth {
  requireFirebase();
  const secondaryApp =
    getApps().find((a) => a.name === 'AdminClientCreator') ||
    initializeApp(firebaseConfig, 'AdminClientCreator');
  return getAuth(secondaryApp);
}

export function translateFirebaseError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'E-mail inválido. Verifique o endereço digitado.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'E-mail ou senha incorretos.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado.';
    case 'auth/weak-password':
      return 'A senha deve ter pelo menos 6 caracteres.';
    case 'auth/requires-recent-login':
      return 'Por segurança, saia e faça login novamente antes de alterar sua senha.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.';
    case 'auth/user-disabled':
      return 'Esta conta foi desativada. Entre em contato com a Central NowTech.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
    case 'permission-denied':
      return 'Sem permissão para acessar estes dados. Verifique seu perfil e as regras do Firestore.';
    case 'unavailable':
      return 'Serviço temporariamente indisponível. Verifique sua conexão e tente novamente.';
    default:
      if (err instanceof Error && err.message) {
        return err.message;
      }
      return 'Não foi possível concluir a operação. Tente novamente.';
  }
}

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  if (!authInstance) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(authInstance, callback);
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const { auth: a } = requireFirebase();
  await setPersistence(a, browserLocalPersistence).catch(() => undefined);
  const credential = await signInWithEmailAndPassword(a, email.trim(), password);
  return credential.user;
}

export async function logoutCurrentUser(): Promise<void> {
  if (!authInstance) return;
  await signOut(authInstance);
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { auth: a } = requireFirebase();
  await sendPasswordResetEmail(a, email.trim());
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const { auth: a } = requireFirebase();
  const user = a.currentUser;
  if (!user || !user.email) {
    throw new Error('Sessão expirada. Faça login novamente para alterar sua senha.');
  }
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
}

function serializeTimestamp(value: unknown): string | undefined {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: unknown }).toDate === 'function'
  ) {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function mapDocToProfile(uid: string, data: Record<string, unknown>): ClientProfile {
  const etapas = normalizeStages(
    Array.isArray(data.etapas) ? (data.etapas as Partial<ProjectStage>[]) : undefined
  );
  const homStage = etapas.find((s) => s.id === 'homologacao');
  const protocolo =
    (typeof data.protocoloHomologacao === 'string' && data.protocoloHomologacao) ||
    homStage?.protocolo ||
    '';

  const localInstalacao =
    typeof data.localInstalacao === 'string'
      ? data.localInstalacao
      : typeof data.endereco === 'string'
        ? data.endereco
        : '';

  const etapaAtual =
    typeof data.etapaAtual === 'number' && data.etapaAtual >= 1 && data.etapaAtual <= 5
      ? data.etapaAtual
      : computeEtapaAtual(etapas);

  return {
    uid,
    role: data.role === 'admin' ? 'admin' : 'client',
    email: typeof data.email === 'string' ? data.email : '',
    nome: typeof data.nome === 'string' ? data.nome : 'Usuário NowTech',
    cpf: typeof data.cpf === 'string' ? data.cpf : '',
    dataNascimento: typeof data.dataNascimento === 'string' ? data.dataNascimento : '',
    telefone: typeof data.telefone === 'string' ? data.telefone : '',
    localInstalacao,
    contaContrato: typeof data.contaContrato === 'string' ? data.contaContrato : '',
    potenciaKit: typeof data.potenciaKit === 'string' ? data.potenciaKit : '',
    dataFechamento: typeof data.dataFechamento === 'string' ? data.dataFechamento : '',
    protocoloHomologacao: protocolo,
    observacoesInternas:
      typeof data.observacoesInternas === 'string' ? data.observacoesInternas : '',
    etapaAtual,
    etapas,
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

export async function fetchUserProfile(uid: string): Promise<ClientProfile | null> {
  const { db: firestore } = requireFirebase();
  const snap = await getDoc(doc(firestore, 'users', uid));
  if (!snap.exists()) return null;
  return mapDocToProfile(snap.id, snap.data() as Record<string, unknown>);
}

/**
 * Real-time listener for the authenticated user's profile document (`users/{uid}`).
 * Automatically reflects any stage or observation updates made by Admin without reload.
 */
export function subscribeUserProfile(
  uid: string,
  onData: (profile: ClientProfile | null) => void,
  onError: (error: unknown) => void
): () => void {
  const { db: firestore } = requireFirebase();
  return onSnapshot(
    doc(firestore, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapDocToProfile(snap.id, snap.data() as Record<string, unknown>));
    },
    (err) => {
      onError(err);
    }
  );
}

/**
 * Real-time listener for all client records in the Admin Dashboard.
 */
export function subscribeAllClients(
  onData: (clients: ClientProfile[]) => void,
  onError: (error: unknown) => void
): () => void {
  const { db: firestore } = requireFirebase();
  const q = query(collection(firestore, 'users'), where('role', 'in', ['client', 'cliente']));

  return onSnapshot(
    q,
    (snapshot) => {
      const clients = snapshot.docs.map((docSnap) =>
        mapDocToProfile(docSnap.id, docSnap.data() as Record<string, unknown>)
      );

      clients.sort((a, b) => {
        if (a.dataFechamento && b.dataFechamento) {
          return a.dataFechamento.localeCompare(b.dataFechamento);
        }
        if (a.dataFechamento) return -1;
        if (b.dataFechamento) return 1;
        return a.nome.localeCompare(b.nome, 'pt-BR');
      });

      onData(clients);
    },
    (err) => {
      onError(err);
    }
  );
}

export async function fetchClientInternalNotes(uid: string): Promise<string> {
  const { db: firestore } = requireFirebase();
  try {
    const snap = await getDoc(doc(firestore, 'clientInternalNotes', uid));
    if (!snap.exists()) return '';
    const data = snap.data() as { observacoesInternas?: string };
    return typeof data.observacoesInternas === 'string' ? data.observacoesInternas : '';
  } catch {
    return '';
  }
}

/**
 * Creates a client account on an isolated secondary Firebase App instance
 * ('AdminClientCreator') so the primary Admin session is never signed out.
 * Callers that only need the Auth UID can invoke this directly; it signs out
 * the secondary instance immediately after creation.
 */
export async function createClientAuthAccount(
  email: string,
  password: string
): Promise<string> {
  const secondaryAuth = getSecondaryAuth();
  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email.trim(),
      password
    );
    return credential.user.uid;
  } finally {
    await signOut(secondaryAuth).catch(() => undefined);
  }
}

/**
 * Mandatory Admin client-creation flow:
 * 1. Creates account on isolated secondary Firebase instance ('AdminClientCreator').
 * 2. Immediately writes complete client document to `users/{uid}` in Firestore.
 * 3. Executes `signOut(secondaryAuth)` on the secondary instance to clean its state.
 */
export async function createClientWithSecondaryAuth(
  form: NewClientFormData
): Promise<ClientProfile> {
  const { db: firestore } = requireFirebase();
  const secondaryAuth = getSecondaryAuth();

  let createdUid = '';
  try {
    // 1. Create Auth account exclusively on secondary instance
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      form.email.trim(),
      form.senha
    );
    createdUid = credential.user.uid;

    // 2. Immediately save complete client record in Firestore `users/{uid}`
    const today = getTodayIsoDate();
    const initialStages = createInitialStages(today);
    const etapaAtual = computeEtapaAtual(initialStages);

    const clientDocPayload = {
      uid: createdUid,
      role: 'client' as const,
      email: form.email.trim().toLowerCase(),
      nome: form.nome.trim(),
      cpf: form.cpf.trim(),
      dataNascimento: form.dataNascimento.trim(),
      telefone: form.telefone.trim(),
      localInstalacao: form.localInstalacao.trim(),
      contaContrato: form.contaContrato.trim(),
      potenciaKit: form.potenciaKit.trim(),
      dataFechamento: form.dataFechamento.trim(),
      protocoloHomologacao: '',
      etapaAtual,
      etapas: initialStages,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(firestore, 'users', createdUid), clientDocPayload);

    if (form.observacoesInternas.trim()) {
      await setDoc(doc(firestore, 'clientInternalNotes', createdUid), {
        clientId: createdUid,
        observacoesInternas: form.observacoesInternas.trim(),
        updatedAt: serverTimestamp(),
      });
    }

    const nowIso = new Date().toISOString();
    return {
      uid: createdUid,
      role: 'client',
      email: clientDocPayload.email,
      nome: clientDocPayload.nome,
      cpf: clientDocPayload.cpf,
      dataNascimento: clientDocPayload.dataNascimento,
      telefone: clientDocPayload.telefone,
      localInstalacao: clientDocPayload.localInstalacao,
      contaContrato: clientDocPayload.contaContrato,
      potenciaKit: clientDocPayload.potenciaKit,
      dataFechamento: clientDocPayload.dataFechamento,
      protocoloHomologacao: '',
      observacoesInternas: form.observacoesInternas.trim(),
      etapaAtual,
      etapas: initialStages,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } finally {
    // 3. Always sign out ONLY the secondary instance
    await signOut(secondaryAuth).catch(() => undefined);
  }
}

export async function updateClientRecord(
  uid: string,
  updates: {
    nome: string;
    cpf: string;
    dataNascimento: string;
    telefone: string;
    localInstalacao: string;
    contaContrato: string;
    potenciaKit: string;
    dataFechamento: string;
    protocoloHomologacao: string;
    observacoesInternas: string;
    etapas: ProjectStage[];
  }
): Promise<void> {
  const { db: firestore } = requireFirebase();
  const normalizedEtapas = normalizeStages(updates.etapas).map((stage) => {
    if (stage.id === 'homologacao') {
      return {
        ...stage,
        protocolo: updates.protocoloHomologacao.trim(),
      };
    }
    return stage;
  });

  const etapaAtual = computeEtapaAtual(normalizedEtapas);

  await updateDoc(doc(firestore, 'users', uid), {
    nome: updates.nome.trim(),
    cpf: updates.cpf.trim(),
    dataNascimento: updates.dataNascimento.trim(),
    telefone: updates.telefone.trim(),
    localInstalacao: updates.localInstalacao.trim(),
    contaContrato: updates.contaContrato.trim(),
    potenciaKit: updates.potenciaKit.trim(),
    dataFechamento: updates.dataFechamento.trim(),
    protocoloHomologacao: updates.protocoloHomologacao.trim(),
    etapaAtual,
    etapas: normalizedEtapas,
    updatedAt: serverTimestamp(),
  });

  await setDoc(
    doc(firestore, 'clientInternalNotes', uid),
    {
      clientId: uid,
      observacoesInternas: updates.observacoesInternas.trim(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function deleteClientRecord(uid: string): Promise<void> {
  const { db: firestore } = requireFirebase();
  await deleteDoc(doc(firestore, 'users', uid));
  await deleteDoc(doc(firestore, 'clientInternalNotes', uid)).catch(() => undefined);
}
