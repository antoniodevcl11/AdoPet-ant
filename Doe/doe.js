// === IMPORTS FIREBASE ===
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-auth.js";
import { getDatabase, ref, get } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-database.js";

// === CONFIGURAÇÃO FIREBASE ===
const firebaseConfig = {
  apiKey: "AIzaSyBRVmQSKkQ2uyM-wqhHwQTcZVreNRk3u9w",
  authDomain: "adopet-pi.firebaseapp.com",
  projectId: "adopet-pi",
  storageBucket: "adopet-pi.firebasestorage.app",
  messagingSenderId: "797305766384",
  appId: "1:797305766384:web:46beb3e1346878df149d35",
  measurementId: "G-0HP9DHD1ZF",
  databaseURL: "https://adopet-pi-default-rtdb.firebaseio.com/"
};

// === INICIALIZAÇÃO SEGURA DO FIREBASE ===
let app;
try {
  app = initializeApp(firebaseConfig);
} catch (e) {
  console.warn("Firebase já inicializado — reutilizando instância existente.");
  app = getApp();
}

const auth = getAuth(app);
const db = getDatabase(app);

// === ESTADO DE AUTENTICAÇÃO ===
let currentUser = null;
let authResolved = false;
const authReady = new Promise((resolve) => {
  onAuthStateChanged(auth, (user) => {
    currentUser = user || null;
    if (!authResolved) {
      authResolved = true;
      resolve(user);
    }
  });
});

// === ELEMENTOS DO DOM ===
const gridInstituicoes = document.getElementById("gridInst");
const btnCarregarInst = document.getElementById("btnCarregarInstituicoes");

// === FUNÇÃO DE CRIAÇÃO DOS CARDS ===
function criarCardInst(data) {
  const pj = data?.cadastro?.PessoaJuridica || {};
  const local = data?.localizacao || {};

  if (!pj.instituicao) return null; // ignora cadastros inválidos

  const div = document.createElement("div");
  div.className = "col";
  div.innerHTML = `
    <div class="inst-card card shadow-sm"
      data-cidade="${local.cidade || ''}"
      data-estado="${local.estado || ''}"
      data-causes="animais"
      data-modalities="${pj.aceitaDoacoes === 'Sim' ? 'doacao' : ''}"
      data-distance="5">
      <img src="${pj.fotoUrl || 'https://via.placeholder.com/150?text=Sem+Foto'}"
           class="card-img-top"
           alt="${pj.instituicao}">
      <div class="card-body">
        <h5 class="card-title">${pj.instituicao}</h5>
        <p class="card-text text-muted mb-1"><strong>Responsável:</strong> ${pj.responsavel || '-'}</p>
        <p class="card-text text-muted mb-1"><strong>Cidade:</strong> ${local.cidade || '-'}</p>
        <p class="card-text text-muted mb-2"><strong>Telefone:</strong> ${pj.telefone || '-'}</p>
        <button class="btn btn-warning w-100">Doar</button>
      </div>
    </div>
  `;
  return div;
}

// === FUNÇÃO PRINCIPAL: CARREGAR INSTITUIÇÕES ===
async function carregarInstituicoes() {
  if (!gridInstituicoes) {
    console.warn("Elemento gridInst não encontrado no DOM.");
    return;
  }

  gridInstituicoes.innerHTML = `
    <div class="text-center my-4" id="loadingMsg">
      <div class="spinner-border text-warning" role="status"></div>
      <p class="mt-2 text-muted">Carregando instituições...</p>
    </div>
  `;

  try {
    const refUsers = ref(db, "usuarios");
    const snapshot = await get(refUsers);

    if (!snapshot.exists()) {
      gridInstituicoes.innerHTML = `
        <div class="text-center text-muted my-5">
          <i class="bi bi-exclamation-circle" style="font-size:2rem;"></i>
          <p class="mt-2">Nenhuma instituição encontrada.</p>
        </div>
      `;
      return;
    }

    gridInstituicoes.innerHTML = "";
    let total = 0;

    snapshot.forEach((child) => {
      const data = child.val();
      const pj = data?.cadastro?.PessoaJuridica || null;
      if (!pj) return; // ignora Pessoa Física
      const card = criarCardInst(data);
      if (card) {
        gridInstituicoes.appendChild(card);
        total++;
      }
    });

    if (total === 0) {
      gridInstituicoes.innerHTML = `
        <div class="text-center text-muted my-5">
          <i class="bi bi-exclamation-circle" style="font-size:2rem;"></i>
          <p class="mt-2">Nenhuma instituição PJ cadastrada ainda.</p>
        </div>
      `;
    }

    // Se houver função applyAll() (filtros), reaplica
    if (typeof applyAll === "function") {
      setTimeout(() => applyAll(), 300);
    }

  } catch (err) {
    console.error("Erro ao carregar instituições:", err);
    gridInstituicoes.innerHTML = `
      <div class="text-center text-danger my-5">
        <p>Erro ao carregar as instituições.</p>
      </div>
    `;
  }
}

// === EVENTO DE BOTÃO (caso exista) ===
if (btnCarregarInst) {
  btnCarregarInst.addEventListener("click", async (e) => {
    e.preventDefault();
    try {
      await authReady;
      await carregarInstituicoes();
    } catch (e) {
      console.error("Erro ao carregar via botão:", e);
    }
  });
}

// === CARREGAMENTO AUTOMÁTICO ===
document.addEventListener("DOMContentLoaded", async () => {
  try {
    await authReady;
    await carregarInstituicoes();
  } catch (e) {
    console.error("Erro ao iniciar:", e);
  }
});
