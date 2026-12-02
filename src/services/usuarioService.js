// Toda conversa com a API passa pelo httpClient (endereço, token, erros).
import { ErroHttp, requisicao } from './httpClient'

/** Login: devolve a sessão `{ accessToken, tokenType, expiraEm, usuario }` se
 * e-mail/senha conferem, ou `null` se não conferem. Para a API, senha errada é
 * erro (401); para o `AuthContext`, é um fluxo normal — o serviço traduz. */
async function verificarCredenciais(email, senha) {
  try {
    return await requisicao('/usuarios/login', { metodo: 'POST', corpo: { email, senha } })
  } catch (erro) {
    if (erro instanceof ErroHttp && erro.status === 401) {
      return null
    }
    // Qualquer outro erro (ex.: API fora do ar) continua subindo.
    throw erro
  }
}

// Cadastra a conta e devolve o usuário criado, SEM token: nesta API cadastrar
// e entrar são duas chamadas (quem junta as duas é o `AuthContext.cadastrar`).
// E-mail repetido chega como erro 409 com a mensagem pronta da API.
async function criar({ nome, email, senha }) {
  return requisicao('/usuarios', { metodo: 'POST', corpo: { nome, email, senha } })
}

// "De quem é este token?" — usado ao reabrir o app para validar a sessão
// salva. Não existe como pedir os dados de outra pessoa.
async function buscarContaAtual() {
  return requisicao('/usuarios/me')
}

async function solicitarRedefinicao(email) {
  return requisicao('/usuarios/esqueci-senha', { metodo: 'POST', corpo: { email } })
}

async function redefinirSenha(token, novaSenha) {
  return requisicao('/usuarios/redefinir-senha', { metodo: 'POST', corpo: { token, novaSenha } })
}

// Objeto que reúne as operações — é isto que o resto do app importa.
const usuarioService = {
  verificarCredenciais,
  criar,
  buscarContaAtual,
  solicitarRedefinicao,
  redefinirSenha,
}

export { usuarioService }
