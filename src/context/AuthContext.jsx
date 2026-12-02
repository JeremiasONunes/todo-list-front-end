// AuthContext.jsx — o "cérebro" da sessão: guarda QUEM está logado e expõe as
// ações de login, logout e cadastro para qualquer componente da árvore.
//
// Um Context do React resolve o problema de "prop drilling": em vez de passar
// `usuario` de pai em filho em filho, o `AuthProvider` publica o valor uma vez
// e qualquer componente lá embaixo lê com `useAuth()`.
import { createContext, useContext, useEffect, useState } from 'react'

import { registrarAoSessaoInvalida } from '../services/httpClient'
import { usuarioService } from '../services/usuarioService'
import { lerToken, persistirToken } from './authStorage'

// O Context em si. `null` é o valor padrão: só existe quando um componente é
// renderizado FORA de um `<AuthProvider>` — `useAuth` usa isso para avisar o erro.
const AuthContext = createContext(null)

/**
 * Provedor da sessão — precisa envolver toda a aplicação (ver `App.jsx`),
 * inclusive as rotas, para que `RequireAuth`, `Sidebar` e as páginas consigam
 * chamar `useAuth()`.
 * @param {{ children: import('react').ReactNode }} props
 */
function AuthProvider({ children }) {
  // Quem está logado (objeto do usuário) ou `null` se ninguém.
  const [usuario, setUsuario] = useState(null)
  // Começa `true`: enquanto o app confirma se já existia uma sessão salva, as
  // rotas protegidas esperam (senão a tela "piscaria" no /login antes de
  // descobrir que a pessoa já estava logada).
  const [carregando, setCarregando] = useState(true)

  // Roda UMA vez quando o app abre: "hidrata" a sessão a partir do token salvo.
  useEffect(() => {
    // Sinalizador de cancelamento: se o componente desmontar (ou o StrictMode
    // do React rodar o efeito duas vezes em desenvolvimento) antes da resposta
    // chegar, não atualizamos estado de algo que já não importa.
    let cancelado = false

    // O que fazer quando a API responder 401 (token vencido ou adulterado):
    // esquecer o token e o usuário. O `RequireAuth` leva a pessoa ao login.
    registrarAoSessaoInvalida(() => {
      persistirToken(null)
      setUsuario(null)
    })

    async function hidratar() {
      // Nada salvo = ninguém logado; só falta avisar que terminamos de checar.
      if (!lerToken()) return
      try {
        // Pergunta à API de quem é o token salvo.
        const conta = await usuarioService.buscarContaAtual()
        if (!cancelado) setUsuario(conta)
      } catch {
        // 401 já foi tratado pelo httpClient; API fora do ar = segue deslogado
      }
    }

    hidratar().finally(() => {
      if (!cancelado) setCarregando(false)
    })

    // Cleanup: marca este efeito como "cancelado" quando ele deixa de valer.
    return () => {
      cancelado = true
    }
  }, [])

  // Login e cadastro terminam do mesmo jeito: guardam o token e o usuário
  // que vieram na sessão devolvida pela API.
  function abrirSessao(sessao) {
    persistirToken(sessao.accessToken)
    setUsuario(sessao.usuario)
    return sessao.usuario
  }

  // Tenta autenticar. Devolve o usuário se e-mail/senha conferem, ou `null`
  // se não conferem — credencial errada é um fluxo NORMAL (quem chama decide
  // qual mensagem mostrar), por isso não lançamos erro aqui.
  async function login(email, senha) {
    const sessao = await usuarioService.verificarCredenciais(email, senha)

    if (!sessao) {
      return null
    }

    return abrirSessao(sessao)
  }

  // Encerra a sessão: esquece o usuário e o token. Com token, sair é só
  // esquecer: a API não guarda sessões. Quem redireciona para /login é o
  // `RequireAuth`, reagindo a `autenticado` virar false.
  function logout() {
    setUsuario(null)
    persistirToken(null)
  }

  // Cria a conta e já deixa a pessoa logada. A API não faz login no cadastro,
  // então aqui são duas chamadas — para quem está na tela, continua um passo
  // só. Um erro (ex.: e-mail já cadastrado, 409) propaga até o formulário.
  async function cadastrar(dados) {
    await usuarioService.criar(dados)
    return login(dados.email, dados.senha)
  }

  // Tudo que os componentes podem consumir. `autenticado` é um atalho
  // booleano derivado de `usuario` (`!!` converte objeto/null em true/false).
  const valor = {
    usuario,
    autenticado: !!usuario,
    carregando,
    login,
    logout,
    cadastrar,
  }

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

/**
 * Atalho para ler a sessão em qualquer componente: `const { usuario } = useAuth()`.
 * Lança um erro claro se for usado fora de um `<AuthProvider>`.
 */
function useAuth() {
  const contexto = useContext(AuthContext)

  if (!contexto) {
    throw new Error('useAuth precisa ser usado dentro de um AuthProvider.')
  }

  return contexto
}

export { AuthProvider, useAuth }
