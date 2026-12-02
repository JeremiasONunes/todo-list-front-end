import { taskService } from '../services/taskService'
import { useAsync } from './useAsync'

/** Números do Painel, já calculados pela API (`GET /tasks/resumo`). A função
 * do serviço é sempre a mesma, então vai direto para o `useAsync`. */
function useResumo() {
  return useAsync(taskService.resumo)
}

export { useResumo }
