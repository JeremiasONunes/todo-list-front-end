import { useCallback } from 'react'

import { taskService } from '../services/taskService'
import { useAsync } from './useAsync'

/**
 * Leitura das tarefas do usuário logado — filtrar, ordenar e limitar é
 * trabalho da API (o banco foi feito para isso); o hook só repassa os
 * filtros escolhidos na tela.
 *
 * Busca com mínimo de 3 caracteres: abaixo disso ela vai vazia, e digitar a
 * 1ª e a 2ª letra nem dispara requisição (`buscaEfetiva` não muda).
 * @param {{ busca?: string, status?: 'todas'|'pendente'|'concluida', prioridade?: 'todas'|'baixa'|'media'|'alta'|'urgente', ordenarPor?: 'recente'|'prazo'|'prioridade', limite?: number }} filtros
 */
function useTasks(filtros = {}) {
  // Desestrutura os filtros já com valores padrão (usados se não vierem).
  const { busca = '', status = 'todas', prioridade = 'todas', ordenarPor = 'recente', limite } = filtros
  const termo = busca.trim()
  const buscaEfetiva = termo.length >= 3 ? termo : ''

  // `useCallback` mantém a MESMA função enquanto os filtros não mudam; quando
  // muda um filtro (ou o limite), a função é recriada e o `useAsync` busca de novo.
  const buscar = useCallback(
    () => taskService.listar({ busca: buscaEfetiva, status, prioridade, ordenarPor, limite }),
    [buscaEfetiva, status, prioridade, ordenarPor, limite],
  )

  // O serviço devolve `{ itens, total }`. Quem usa o hook continua recebendo
  // `dado` como lista, e ganha o `total` (usado na paginação da TasksPage).
  const { dado, ...estado } = useAsync(buscar)
  return { ...estado, dado: dado?.itens ?? null, total: dado?.total ?? 0 }
}

export { useTasks }
