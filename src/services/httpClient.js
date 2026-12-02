/**
 * O ÚNICO arquivo do projeto que conversa com a API — assume o papel que o
 * `mockStorage.js` tinha quando os dados moravam no `localStorage`. Tudo o que
 * se repete em toda chamada (endereço, token, JSON, tratamento de erro) mora
 * aqui, uma vez só; os `entidadeService.js` só dizem O QUE querem pedir.
 */
import { lerToken } from '../context/authStorage'

// O endereço da API vem do `.env` (variável `VITE_API_URL`), nunca do código:
// na máquina de cada um é `localhost:8000`; no site publicado, outro.
const URL_DA_API = import.meta.env.VITE_API_URL

// Começa vazia; o `AuthContext` troca pela função dele ao montar. O httpClient
// só AVISA que a sessão caiu — quem decide o que fazer é a sessão.
let aoSessaoInvalida = () => {}

function registrarAoSessaoInvalida(funcao) {
  aoSessaoInvalida = funcao
}

/** Um `Error` comum com um campo a mais: o `status` HTTP da resposta. */
class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem)
    this.name = 'ErroHttp'
    this.status = status
  }
}

// Junta endereço + caminho + filtros. Filtro vazio (`undefined`, `null`, `''`)
// fica FORA da URL — é assim que "todas" vira "sem filtro".
function montarUrl(caminho, consulta) {
  const url = new URL(caminho, URL_DA_API)
  for (const [chave, valor] of Object.entries(consulta ?? {})) {
    if (valor !== undefined && valor !== null && valor !== '') {
      url.searchParams.set(chave, valor)
    }
  }
  return url
}

/** Faz a requisição e devolve `{ dados, resposta }` — a resposta inteira serve
 * para ler cabeçalhos (ex.: `X-Total-Count`, em `requisicaoPaginada`). */
async function enviar(caminho, { metodo = 'GET', corpo, consulta } = {}) {
  if (!URL_DA_API) {
    throw new Error('VITE_API_URL não foi definida. Copie o .env.example para .env e reinicie o npm run dev.')
  }
  const cabecalhos = {}
  if (corpo !== undefined) {
    cabecalhos['Content-Type'] = 'application/json'
  }
  // Com sessão aberta, o token vai em toda requisição: é por ele que a API
  // sabe quem está pedindo.
  const token = lerToken()
  if (token) {
    cabecalhos.Authorization = `Bearer ${token}`
  }
  let resposta
  try {
    resposta = await fetch(montarUrl(caminho, consulta), {
      method: metodo,
      headers: cabecalhos,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    })
  } catch {
    // `fetch` só lança quando NÃO houve resposta (API desligada, sem rede).
    throw new Error('Não foi possível falar com o servidor. Verifique se a API está no ar.')
  }
  // 204 = deu certo, sem corpo (ex.: depois de excluir).
  const dados = resposta.status === 204 ? null : await resposta.json().catch(() => null)
  if (!resposta.ok) {
    // Com sessão aberta, 401 = o token deixou de valer (venceu, por exemplo).
    if (resposta.status === 401 && token) {
      aoSessaoInvalida()
    }
    // A API manda sempre `{ "detail": "frase em português" }`: ela vira a
    // `message` do erro, e os formulários continuam fazendo `setErro(e.message)`.
    throw new ErroHttp(resposta.status, dados?.detail ?? `Erro ${resposta.status} ao falar com o servidor.`)
  }
  return { dados, resposta }
}

/** A função que os serviços usam: devolve só os dados. */
async function requisicao(caminho, opcoes) {
  const { dados } = await enviar(caminho, opcoes)
  return dados
}

/** Para listagens paginadas: devolve a lista e o total do cabeçalho
 * `X-Total-Count` (quantos registros atendem aos filtros, sem o `limit`). */
async function requisicaoPaginada(caminho, opcoes) {
  const { dados, resposta } = await enviar(caminho, opcoes)
  const total = Number(resposta.headers.get('X-Total-Count') ?? dados.length)
  return { itens: dados, total }
}

export { requisicao, requisicaoPaginada, registrarAoSessaoInvalida, ErroHttp }
