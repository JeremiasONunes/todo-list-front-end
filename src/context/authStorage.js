// authStorage.js — "lembra" quem está logado, mesmo depois de fechar o navegador.
//
// Assim como `httpClient.js` é o único arquivo que conversa com a API, este é
// o único que mexe na SESSÃO guardada no navegador. Separar os dois evita que
// componentes espalhem `localStorage.getItem(...)` pelo projeto inteiro.

// Nome da "gaveta" do localStorage onde o token fica guardado. O prefixo
// `todolist:` evita colidir com outras aplicações rodando no mesmo endereço.
const CHAVE_TOKEN = 'todolist:token'

// Lê o token da sessão salva. Devolve `null` se ninguém estava logado.
function lerToken() {
  return localStorage.getItem(CHAVE_TOKEN)
}

// Guarda o token recebido no login — ou apaga a sessão quando recebe `null`.
// O token é a chave da conta: quem tiver uma cópia age em nome da pessoa até
// ele expirar. Por isso ele nunca vai para console.log, URL ou código.
function persistirToken(token) {
  if (token) {
    localStorage.setItem(CHAVE_TOKEN, token)
  } else {
    localStorage.removeItem(CHAVE_TOKEN)
  }
}

export { lerToken, persistirToken }
