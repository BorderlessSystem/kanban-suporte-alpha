import { iniciarKanban } from './src/components/kanban.js';
import { iniciarSidebar } from './src/components/sidebar.js';
import { iniciarNavbar } from './src/components/navbar.js';

// Variáveis globais que precisam estar no escopo global
window.ultimoTicketSelecionado = null;
window.logado = true;
window.usuarioAtual = "suporte-1";

// Inicializa os components
window.addEventListener('DOMContentLoaded', () => {
  iniciarNavbar();
  iniciarSidebar();
  iniciarKanban();
});
