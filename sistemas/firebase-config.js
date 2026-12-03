// Configuração Oficial e Centralizada do Firebase - Escola Municipal Castro Alves
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";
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
  getDocs,
  arrayUnion
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyAqMmZEFRa2TIqkq1NRM1r8wasDH4vmLJc",
  authDomain: "castro-alves-43a37.firebaseapp.com",
  projectId: "castro-alves-43a37",
  storageBucket: "castro-alves-43a37.firebasestorage.app",
  messagingSenderId: "1068181780181",
  appId: "1:1068181780181:web:6b96f438ac846a9248d45c",
  measurementId: "G-86C66W87P2"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// ============================================================
// LISTA DE ADMINISTRADORES — Acesso Total (Secretaria Geral)
// ============================================================
export const ADMIN_EMAILS = [
  'jfernandes.guilherme.lima@gmail.com',
  'secretariacastroalves7@gmail.com',
  'secretaria@castroalves.escola',
  'admin@castroalves.escola'
];

export const TODOS_MODULOS = [
  'secretaria',
  'quadro-pessoal',
  'estudio-3x4',
  'convite-formatura',
  'portaria',
  'transporte',
  'aee',
  'voluntarios'
];

// ============================================================
// PERFIS PERSONALIZADOS FIXOS — Nome, cargo e módulos garantidos
// ============================================================
export const PERFIS_FIXOS = {
  'angela-soares2010@hotmail.com': {
    nome: 'Angela Maria',
    cargo: 'Professora / Sala de Recursos',
    perfil: 'aee_voluntarios',
    modulos: ['aee', 'voluntarios']
  },
  'julianaemanuela123@gmail.com': {
    nome: 'Juliana Soares',
    cargo: 'Apoio da Sala de Recursos',
    perfil: 'aee_voluntarios',
    modulos: ['aee', 'voluntarios']
  }
};

function normalizarModulos(perfil, modulosRaw) {
  if (perfil === 'secretaria') return [...TODOS_MODULOS];
  if (Array.isArray(modulosRaw) && modulosRaw.length > 0) return modulosRaw;
  if (perfil === 'aee_voluntarios') return ['aee', 'voluntarios'];
  if (perfil === 'transporte') return ['transporte', 'portaria'];
  if (perfil) return [perfil];
  return ['portaria'];
}

/**
 * Converte um e-mail ou texto antigo para o nome amigável da pessoa
 */
export function formatarNomePorEmail(valor) {
  if (!valor) return 'Secretaria';
  const v = String(valor).trim();
  const lower = v.toLowerCase();

  if (PERFIS_FIXOS[lower]) return PERFIS_FIXOS[lower].nome;
  if (lower.includes('angela-soares')) return 'Angela Maria';
  if (lower.includes('julianaemanuela')) return 'Juliana Soares';
  if (
    ADMIN_EMAILS.includes(lower) ||
    lower.includes('jfernandes') ||
    lower.includes('secretaria') ||
    lower.includes('admin') ||
    lower.includes('direcao')
  ) {
    return 'Secretaria';
  }
  if (v.includes('@')) return v.split('@')[0];
  return v;
}

/**
 * Saudação cordial apenas com o nome (sem cargo)
 */
export function saudacaoPorHorario(nome) {
  const h = new Date().getHours();
  const cumpr = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  return `${cumpr}, ${nome || 'Bem-vindo(a)'}!`;
}

/**
 * Verifica se o perfil possui acesso a um módulo específico
 */
export function temAcessoModulo(perfilObj, modulo) {
  if (!perfilObj) return false;
  const role = (perfilObj.perfil || '').toLowerCase();
  if (role === 'secretaria') return true;
  if (Array.isArray(perfilObj.modulos) && perfilObj.modulos.includes(modulo)) return true;
  return role === modulo;
}

/**
 * OBTÉM O PERFIL DO USUÁRIO
 */
export async function obterPerfilUsuario(user) {
  if (!user) return null;

  const emailLower = (user.email || '').trim().toLowerCase();

  const isMasterAdmin = ADMIN_EMAILS.includes(emailLower) ||
                        emailLower.includes('admin') ||
                        emailLower.includes('secretaria') ||
                        emailLower.includes('direcao');

  if (isMasterAdmin) {
    return {
      uid: user.uid,
      email: user.email,
      nome: 'Secretaria',
      cargo: 'Secretaria Geral',
      perfil: 'secretaria',
      modulos: [...TODOS_MODULOS],
      ativo: true
    };
  }

  const fixo = PERFIS_FIXOS[emailLower] || null;
  const nomeFallback = fixo?.nome || user.displayName || emailLower.split('@')[0];
  const cargoFallback = fixo?.cargo || '';
  const perfilFallback = fixo?.perfil || 'portaria';
  const modulosFallback = normalizarModulos(perfilFallback, fixo?.modulos);

  const perfilPadrao = {
    uid: user.uid,
    email: user.email,
    nome: nomeFallback,
    cargo: cargoFallback,
    perfil: perfilFallback,
    modulos: modulosFallback,
    ativo: true,
    carregadoEm: new Date().toISOString()
  };

  const promessaFirestore = async () => {
    try {
      const docId = emailLower.replace(/[@.]/g, '_');
      const docRef = doc(db, "perfis_email", docId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const dados = docSnap.data();
        const perfilDoc = dados.perfil || perfilFallback;
        const modulosDoc = normalizarModulos(perfilDoc, dados.modulos || fixo?.modulos);
        return {
          uid: user.uid,
          email: user.email,
          nome: dados.nome || nomeFallback,
          cargo: dados.cargo || cargoFallback,
          perfil: perfilDoc,
          modulos: modulosDoc,
          ativo: true
        };
      }
      return perfilPadrao;
    } catch (err) {
      console.warn("Firestore offline ou aguardando regras:", err);
      return perfilPadrao;
    }
  };

  const timeoutPromessa = new Promise((resolve) => {
    setTimeout(() => resolve(perfilPadrao), 2000);
  });

  return Promise.race([promessaFirestore(), timeoutPromessa]);
}

// ============================================================
// MURAL DE RECADOS POR SISTEMA (compartilhado no Firestore)
// Armazenado na coleção "perfis_email" com tipo="recado"
// ============================================================
const RECADOS_CACHE_KEY = 'castro_recados_cache_v2';

export function rotuloSistemaRecado(modulo) {
  const mapa = {
    todos: '🏫 Todos os Sistemas',
    voluntarios: '🤝 Voluntários Sociais',
    aee: '🌟 AEE / Sala de Recursos',
    portaria: '🚪 Portaria & Pátio',
    transporte: '🚌 Transporte Escolar'
  };
  return mapa[modulo] || '🤝 Voluntários Sociais';
}

export function recadoEhParaUsuario(recado, perfilObj, moduloAtual = null) {
  if (!recado) return false;
  const modRecado = (recado.modulo || 'voluntarios').toLowerCase();

  // Dentro de um sistema específico (ex: Voluntários Sociais), mostra apenas recados desse sistema (ou gerais)
  if (moduloAtual) {
    return modRecado === moduloAtual || modRecado === 'todos';
  }

  // No Hub: Secretaria vê todos; equipe vê apenas dos sistemas que possui acesso
  if (!perfilObj) return true;
  if ((perfilObj.perfil || '').toLowerCase() === 'secretaria') return true;
  if (modRecado === 'todos') return true;
  return temAcessoModulo(perfilObj, modRecado);
}

export async function listarRecados() {
  try {
    const q = query(collection(db, "perfis_email"), where("tipo", "==", "recado"));
    const snap = await getDocs(q);
    const lista = [];
    snap.forEach(d => lista.push({ id: d.id, ...d.data() }));
    lista.sort((a, b) => new Date(b.criadoEm || 0) - new Date(a.criadoEm || 0));
    localStorage.setItem(RECADOS_CACHE_KEY, JSON.stringify(lista));
    return lista;
  } catch (err) {
    console.warn("Erro ao buscar recados no Firestore, usando cache local:", err);
    try {
      return JSON.parse(localStorage.getItem(RECADOS_CACHE_KEY) || '[]');
    } catch {
      return [];
    }
  }
}

export async function publicarRecado({ titulo, mensagem, modulo, prioridade, autorNome, autorEmail }) {
  const id = 'recado_' + Date.now();
  const payload = {
    tipo: 'recado',
    titulo: (titulo || 'Aviso da Secretaria').trim(),
    mensagem: (mensagem || '').trim(),
    modulo: modulo || 'voluntarios',
    prioridade: prioridade || 'importante',
    autorNome: autorNome || 'Secretaria',
    autorEmail: autorEmail || '',
    criadoEm: new Date().toISOString(),
    cientes: []
  };
  await setDoc(doc(db, "perfis_email", id), payload);
  return { id, ...payload };
}

export async function marcarRecadoCiente(recadoId, nomeUsuario) {
  if (!recadoId || !nomeUsuario) return;
  await updateDoc(doc(db, "perfis_email", recadoId), {
    cientes: arrayUnion(nomeUsuario)
  });
}

export async function excluirRecado(recadoId) {
  if (!recadoId) return;
  await deleteDoc(doc(db, "perfis_email", recadoId));
}

export { signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail };
