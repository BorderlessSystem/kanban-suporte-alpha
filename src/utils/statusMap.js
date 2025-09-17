const FRONT_TO_DB = {
  pendente: 'novo',
  'em-andamento': 'andamento',
  observacao: 'observacao',
  resolvido: 'finalizado'
};

const DB_TO_FRONT = Object.fromEntries(Object.entries(FRONT_TO_DB).map(([k, v]) => [v, k]));

export function toDbStatus(frontStatus) {
  return FRONT_TO_DB[frontStatus] || 'novo';
}

export function toFrontStatus(dbStatus) {
  return DB_TO_FRONT[dbStatus] || 'pendente';
}

const PRIORITY_TO_CLASS = {
  baixa: 'prioridade-baixa',
  media: 'prioridade-media',
  alta: 'prioridade-alta'
};

const CLASS_TO_PRIORITY = Object.fromEntries(Object.entries(PRIORITY_TO_CLASS).map(([k, v]) => [v, k]));

export function toClassPriority(priority) {
  return PRIORITY_TO_CLASS[priority] || 'prioridade-baixa';
}

export function toDbPriority(priorityClass) {
  return CLASS_TO_PRIORITY[priorityClass] || 'baixa';
}





