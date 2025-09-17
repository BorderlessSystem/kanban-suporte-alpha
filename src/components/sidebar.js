export function iniciarSidebar() {
  const sidebar = document.querySelector('.sidebar');
  const dropdownBtns = document.querySelectorAll('.dropdown-btn');
  dropdownBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (!sidebar.classList.contains('sidebar-expanded')) {
        sidebar.classList.add('sidebar-expanded');
      } else {
        const dropdownContent = btn.nextElementSibling;
        dropdownContent.style.display = dropdownContent.style.display === 'block' ? 'none' : 'block';
      }
    });
  });
}
