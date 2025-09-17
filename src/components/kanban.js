import { usuarioPodeFinalizarObservacao as permissaoFinalizar } from '../utils/permissions.js';
import { allowDrop as allowDropUtil, drag as dragUtil } from '../utils/dragdrop.js';
import { getSupabase } from '../utils/supabaseClient.js';
import { toFrontStatus, toDbStatus, toClassPriority } from '../utils/statusMap.js';

let usuarioAtual = "suporte-1";
let ultimoTicketSelecionado = null;

// Funções utilitárias
function capitalizar(texto) {
  const mapa = {
    pendente: "Pendente",
    "em-andamento": "Em Atendimento",
    resolvido: "Resolvido",
    observacao: "Observação"
  };
  return mapa[texto] || texto;
}

function showTicketDetails(ticket) {
  const sidebar = document.querySelector('.sidebar');
  const painel = document.getElementById('painel-suporte');
  sidebar.classList.add('sidebar-expanded');

  const titulo = ticket.querySelector(".ticket-title").textContent;
  const cliente = ticket.querySelector(".ticket-client").textContent;
  const data = ticket.querySelector(".ticket-datetime").textContent;
  const coluna = ticket.parentElement.parentElement.getAttribute("data-status");

  let usuarioResponsavel = "";
  if (coluna === "em-andamento") {
    usuarioResponsavel = `${usuarioAtual} (atendendo)`;
  } else if (coluna === "observacao") {
    const observador = ticket.getAttribute("data-observador") || "desconhecido";
    usuarioResponsavel = `${observador} (marcou como observação)`;
  }

  ultimoTicketSelecionado = ticket;

  const logsPorPrioridade = {
    "prioridade-baixa": ["Verificar acesso básico", "Reiniciar serviço", "Encaminhar ao nível 1"],
    "prioridade-media": ["Validar dados com cliente", "Reproduzir erro em ambiente de teste", "Aguardar posicionamento externo"],
    "prioridade-alta": ["Ação emergencial imediata", "Encaminhar para dev sênior", "Registrar incidente crítico"]
  };

  const prioridadeClasse = Array.from(ticket.classList).find(c => c.startsWith("prioridade"));
  const logs = logsPorPrioridade[prioridadeClasse] || [];

  painel.innerHTML = `
    <button class="close-panel" onclick="closeTicketDetails()">×</button>
    <h2>Providências</h2>
    <hr />
    <p><strong>Erro:</strong> ${titulo}</p>
    <p><strong>Cliente:</strong> ${cliente}</p>
    <p><strong>Data/Hora:</strong> ${data}</p>
    <hr />
    <p><strong>Responsável:</strong> ${usuarioResponsavel}</p>
    <h3 style="margin-top: 20px;">Registrar Providência</h3>
    <label for="logSelecionado">Tipo de providência:</label>
    <select id="logSelecionado" style="width: 100%;">${logs.map(log => `<option value="${log}">${log}</option>`).join("")}</select>
    <label for="campoProvidencia" style="margin-top: 10px; display: block;">Comentário (<span id="contador">450</span> caracteres restantes):</label>
    <textarea id="campoProvidencia" maxlength="450" style="width: 100%; border-radius: 8px; padding: 8px; resize: vertical;"></textarea>
    <div style="margin-top: 15px;">
      <button onclick="confirmarAcao('finalizar')">Finalizar</button>
      <button onclick="confirmarAcao('observar')">Observar</button>
      <button onclick="confirmarAcao('salvar')">Salvar</button>
    </div>
  `;

  painel.classList.add('visible');

  setTimeout(() => {
    const textarea = document.getElementById("campoProvidencia");
    const contador = document.getElementById("contador");

    textarea.addEventListener("input", () => {
      contador.textContent = 450 - textarea.value.length;
    });
  }, 100);
}

function closeTicketDetails() {
  const sidebar = document.querySelector('.sidebar');
  const painel = document.getElementById('painel-suporte');
  painel.classList.remove('visible');
  sidebar.classList.remove('sidebar-expanded');
}
window.closeTicketDetails = closeTicketDetails;

// Permissões (usando módulo utils)
function usuarioPodeFinalizarObservacao() {
  return permissaoFinalizar(usuarioAtual);
}

// Drag & Drop (usando módulo utils)
window.allowDrop = function(ev) { allowDropUtil(ev); };
window.drag = function(ev) { dragUtil(ev); };
window.drop = function(ev) {
  ev.preventDefault();
  const ticketId = ev.dataTransfer.getData("text");
  const ticket = document.getElementById(ticketId);
  const targetColumn = ev.currentTarget;
  const sourceColumn = ticket.parentElement;

  const origem = sourceColumn.parentElement.getAttribute('data-status');
  const destino = targetColumn.parentElement.getAttribute('data-status');

  // Impede retorno para Pendente
  if (destino === "pendente") {
    alert("Tickets não podem retornar para Pendente.");
    return;
  }

  // Impede movimentação de Resolvido
  if (origem === "resolvido") {
    alert("Tickets resolvidos não podem ser movidos.");
    return;
  }

  // Observação só pode ir para Resolvido se usuário for admin ou autorizado
  if (origem === "observacao" && destino === "resolvido" && !usuarioPodeFinalizarObservacao()) {
    alert("Apenas administradores podem finalizar tickets em Observação.");
    return;
  }

  const permitido = {
    pendente: ["em-andamento", "observacao"],
    "em-andamento": ["resolvido", "observacao"],
    observacao: ["resolvido"]
  };

  if (origem === destino || (permitido[origem] && permitido[origem].includes(destino))) {
    // Marca ticket como já saiu de Pendente
    if (!ticket.dataset.saiuDePendente && origem === "pendente") {
      ticket.dataset.saiuDePendente = "true";
    }
    // Impede retorno para Pendente
    if (destino === "pendente" && ticket.dataset.saiuDePendente === "true") {
      alert("Tickets não podem retornar para Pendente.");
      return;
    }
    targetColumn.appendChild(ticket);
    if (destino === "observacao") {
      ticket.setAttribute("data-observador", usuarioAtual);
    }
    // Clique tratado por delegação; não atribuímos handlers por elemento

    // Persistência (best-effort)
    (async () => {
      const supabase = getSupabase();
      if (!supabase) return;
      const dbNew = toDbStatus(destino);
      const idNum = parseInt(ticket.id.replace('ticket-', ''), 10);
      const updates = { status: dbNew };
      if (dbNew === 'andamento') updates.assigned_user_id = null; // pode setar após auth
      if (dbNew === 'observacao') updates.observed_by_user_id = null; // idem
      await supabase.from('tickets').update(updates).eq('id', idNum);
      await supabase.from('ticket_logs').insert({
        ticket_id: idNum,
        user_id: null,
        old_status: toDbStatus(origem),
        new_status: dbNew,
        action: `move:${origem}->${destino}`
      });
    })();
  } else {
    alert(`Movimentação inválida de "${capitalizar(origem)}" para "${capitalizar(destino)}".`);
  }
};

// Popup de confirmação
function mostrarPopupConfirmacao(mensagem, callback) {
  const popup = document.createElement("div");
  popup.className = "popup-confirmacao";
  popup.innerHTML = `<div class='popup-content'><p>${mensagem}</p><button id='popup-sim'>Sim</button><button id='popup-nao'>Não</button></div>`;
  document.body.appendChild(popup);
  document.getElementById("popup-sim").onclick = () => { document.body.removeChild(popup); callback(true); };
  document.getElementById("popup-nao").onclick = () => { document.body.removeChild(popup); callback(false); };
}

window.confirmarAcao = function(acao) {
  const ticket = ultimoTicketSelecionado;
  if (!ticket) return;
  if (acao === "finalizar") {
    mostrarPopupConfirmacao("Deseja mesmo finalizar?", (resposta) => {
      if (resposta) {
        // Só permite finalizar se não estiver em pendente
        const origem = ticket.parentElement.parentElement.getAttribute("data-status");
        if (origem === "resolvido") return;
        const colunaResolvido = document.querySelector('[data-status="resolvido"] .column-content');
        colunaResolvido.appendChild(ticket);
        closeTicketDetails();
      }
    });
  } else if (acao === "observar") {
    mostrarPopupConfirmacao("Deseja mesmo Observar?", (resposta) => {
      if (resposta) {
        const origem = ticket.parentElement.parentElement.getAttribute("data-status");
        if (origem === "resolvido") return;
        const colunaObservacao = document.querySelector('[data-status="observacao"] .column-content');
        colunaObservacao.appendChild(ticket);
        ticket.setAttribute("data-observador", usuarioAtual);
        closeTicketDetails();
      }
    });
  } else if (acao === "salvar") {
    // Aqui você pode implementar o salvamento dos dados do painel
    alert("Providência salva!");
    closeTicketDetails();
  }
};

// --------- Carregamento e renderização dinâmica de tickets ---------

function obterContêineresPorStatus() {
  return {
    pendente: document.querySelector('[data-status="pendente"] .column-content'),
    "em-andamento": document.querySelector('[data-status="em-andamento"] .column-content'),
    resolvido: document.querySelector('[data-status="resolvido"] .column-content'),
    observacao: document.querySelector('[data-status="observacao"] .column-content')
  };
}

function criarElementoTicket(ticket) {
  const el = document.createElement('div');
  el.className = `ticket ${ticket.priority}`;
  el.id = ticket.id;
  el.draggable = true;
  el.innerHTML = `
    <div class="ticket-title">${ticket.title}</div>
    <div class="ticket-client">${ticket.client}</div>
    <div class="ticket-datetime">${ticket.datetime}</div>
  `;
  el.addEventListener('dragstart', (ev) => window.drag(ev));
  return el;
}

async function carregarTickets() {
  const supabase = getSupabase();
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('tickets')
        .select('id, title, status, priority, created_at, client_details:user_id ( id ), company_id');
      if (error) throw error;
      const mapped = (data || []).map((t) => ({
        id: `ticket-${t.id}`,
        title: t.title,
        client: `#${t.client_details?.id || '---'} - Cliente`,
        datetime: new Date(t.created_at).toLocaleString(),
        priority: toClassPriority(t.priority || 'baixa'),
        status: toFrontStatus(t.status || 'novo')
      }));
      if (mapped.length) return mapped;
    }
  } catch (e) {
    // cai para o fallback
  }
  try {
    const resp = await fetch('./src/data/tickets.json', { cache: 'no-store' });
    if (!resp.ok) throw new Error('Falha ao carregar tickets');
    return await resp.json();
  } catch (e) {
    return [
      { id: 'ticket-1', title: 'Login não funciona', client: '#001 - João da Silva', datetime: '30/05/2025 - 14:32', priority: 'prioridade-baixa', status: 'pendente' },
      { id: 'ticket-2', title: 'Erro na página inicial', client: '#002 - Maria Souza', datetime: '30/05/2025 - 15:05', priority: 'prioridade-media', status: 'pendente' },
      { id: 'ticket-3', title: 'Problema com pagamento', client: '#003 - Carlos Alberto', datetime: '30/05/2025 - 15:25', priority: 'prioridade-alta', status: 'pendente' }
    ];
  }
}

function renderizarTickets(tickets) {
  const containers = obterContêineresPorStatus();
  const fragments = {
    pendente: document.createDocumentFragment(),
    "em-andamento": document.createDocumentFragment(),
    resolvido: document.createDocumentFragment(),
    observacao: document.createDocumentFragment()
  };
  for (const t of tickets) {
    const el = criarElementoTicket(t);
    const destino = fragments[t.status] ? t.status : 'pendente';
    fragments[destino].appendChild(el);
  }
  Object.keys(fragments).forEach((k) => {
    if (containers[k]) {
      containers[k].innerHTML = '';
      containers[k].appendChild(fragments[k]);
    }
  });
}

function configurarDelegacaoClique() {
  const containers = document.querySelectorAll('.column-content');
  containers.forEach((col) => {
    col.addEventListener('click', (ev) => {
      const ticket = ev.target.closest('.ticket');
      if (!ticket) return;
      const coluna = col.parentElement.getAttribute('data-status');
      if (coluna === 'em-andamento' || coluna === 'observacao') {
        showTicketDetails(ticket);
      }
    });
  });
}

export async function iniciarKanban() {
  const tickets = await carregarTickets();
  renderizarTickets(tickets);
  configurarDelegacaoClique();
}

// Submenu lateral
const submenuTicket = document.getElementById('submenu-ticket');
submenuTicket.addEventListener('click', () => {
  if (ultimoTicketSelecionado) {
    showTicketDetails(ultimoTicketSelecionado);
  } else {
    alert("Nenhum ticket foi selecionado ainda.");
  }
});
// Veja as regras de movimentação, permissões e popups implementadas conforme solicitado.
