const administradores = ["admin", "suporte-1"];

export function isAdmin(usuario) {
  return administradores.includes(usuario);
}

export function usuarioPodeFinalizarObservacao(usuario) {
  return isAdmin(usuario);
}






