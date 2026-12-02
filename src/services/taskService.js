// Toda conversa com a API passa pelo httpClient (endereço, token, erros).
import { requisicao, requisicaoPaginada } from './httpClient'

// O máximo que a API aceita em `limit`. Sem `limit`, ela devolveria só 100.
const LIMITE_MAXIMO = 1000

// A tela escolhe "recente", "prazo" ou "prioridade"; a API quer `ordenarPor` e
// `ordem`. Prazo e prioridade vão em `asc`: prazo mais próximo e urgente
// primeiro (tarefa sem prazo a API põe sempre no fim).
const ORDENACAO = {
  recente: { ordenarPor: 'criadoEm', ordem: 'desc' },
  prazo: { ordenarPor: 'prazo', ordem: 'asc' },
  prioridade: { ordenarPor: 'prioridade', ordem: 'asc' },
}

// "todas" quer dizer "não filtre". A API não conhece esse valor (responderia
// 422); vira `undefined`, e o httpClient deixa o filtro fora da URL.
function semFiltro(valor) {
  return valor === 'todas' ? undefined : valor
}

/** Lista as tarefas do usuário dono do token, com filtros, ordenação e
 * limite aplicados NO SERVIDOR. Devolve `{ itens, total }` — `total` vem do
 * cabeçalho `X-Total-Count` (quantas atendem aos filtros, sem o limite). */
async function listar({ busca, status, prioridade, ordenarPor = 'recente', limite = LIMITE_MAXIMO } = {}) {
  return requisicaoPaginada('/tasks', {
    consulta: {
      busca,
      status: semFiltro(status),
      prioridade: semFiltro(prioridade),
      ...ORDENACAO[ordenarPor],
      limit: limite,
    },
  })
}

// Cria uma tarefa. Só os campos do contrato: o dono vem do token e toda
// tarefa nasce pendente (a API garante as duas coisas).
async function criar({ titulo, prioridade, prazo }) {
  return requisicao('/tasks', { metodo: 'POST', corpo: { titulo, prioridade, prazo } })
}

/** Patch parcial — serve tanto pra editar (título/prioridade/prazo) quanto
 * pra concluir/reabrir (`{ status: 'concluida' | 'pendente' }`). Quem calcula
 * o `concluidoEm` é a API (regra RN-03). */
async function atualizar(id, dadosParciais) {
  return requisicao(`/tasks/${id}`, { metodo: 'PATCH', corpo: dadosParciais })
}

// Apaga uma tarefa. A API responde 204 (sem corpo).
async function remover(id) {
  await requisicao(`/tasks/${id}`, { metodo: 'DELETE' })
}

// Números do Painel (total, pendentes, concluídas, atrasadas), calculados pela API.
async function resumo() {
  return requisicao('/tasks/resumo')
}

// Análises da página Analytics, calculadas pela API com pandas. `dias` é o
// tamanho da janela do gráfico "Concluídas por dia".
async function analytics(dias = 7) {
  return requisicao('/tasks/analytics', { consulta: { dias } })
}

// Objeto que reúne as operações — é isto que hooks e páginas importam.
const taskService = {
  listar,
  criar,
  atualizar,
  remover,
  resumo,
  analytics,
}

export { taskService }
