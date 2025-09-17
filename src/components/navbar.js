export function iniciarNavbar() {
  let logado = true;
  const authBtn = document.getElementById('auth-btn');
  const themeToggle = document.getElementById('theme-toggle');
  function atualizarBotaoAuth() {
    authBtn.textContent = logado ? 'Logout' : 'Login';
  }
  atualizarBotaoAuth();
  authBtn.addEventListener('click', () => {
    logado = !logado;
    alert(logado ? 'Você entrou no sistema.' : 'Você saiu do sistema.');
    atualizarBotaoAuth();
  });
  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    themeToggle.textContent = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
  });
}
