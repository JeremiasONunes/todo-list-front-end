import { useState } from 'react'

import { taskService } from '../services/taskService'

/** Mutation de criar tarefa — o dono NÃO vai no corpo: a API descobre quem
 * é pelo token (e ignora qualquer `usuarioId` enviado).
 * @param {(task: object) => void} [aoConcluir]
 */
function useCriarTask(aoConcluir) {
  // `true` enquanto a criação está em andamento.
  const [enviando, setEnviando] = useState(false)
  // Erro da última tentativa (ou `null`).
  const [erro, setErro] = useState(null)

  async function criar(dados) {
    setEnviando(true)
    setErro(null)
    try {
      const nova = await taskService.criar(dados)
      // `?.()` só chama a função se ela foi informada (é opcional).
      aoConcluir?.(nova)
      return nova
    } catch (e) {
      setErro(e)
      // Relança para o componente também poder mostrar a mensagem.
      throw e
    } finally {
      // Sempre desliga o "enviando", tenha dado certo ou não.
      setEnviando(false)
    }
  }

  return { criar, enviando, erro }
}

export { useCriarTask }
