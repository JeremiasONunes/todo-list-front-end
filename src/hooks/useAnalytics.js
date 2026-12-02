import { useCallback } from 'react'

import { taskService } from '../services/taskService'
import { useAsync } from './useAsync'

/** Análises da página Analytics (`GET /tasks/analytics`). A busca depende de
 * `dias` (janela do gráfico): mudou `dias`, busca de novo. */
function useAnalytics(dias = 7) {
  const buscar = useCallback(() => taskService.analytics(dias), [dias])
  return useAsync(buscar)
}

export { useAnalytics }
