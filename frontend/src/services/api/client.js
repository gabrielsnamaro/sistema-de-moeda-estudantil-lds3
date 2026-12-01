const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8080/api';

const CHAVE_SESSAO = 'moedaEstudantil.sessao';

export function obterSessao() {
  try {
    const bruto = sessionStorage.getItem(CHAVE_SESSAO);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

export function salvarSessao(sessao) {
  sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
}

export function limparSessao() {
  sessionStorage.removeItem(CHAVE_SESSAO);
}

export async function request(path, options = {}) {
  const sessao = obterSessao();
  const token = sessao?.token;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new Error(
      'Não foi possível conectar ao servidor. Se o backend estiver iniciando, aguarde alguns segundos e tente novamente.'
    );
  }

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      limparSessao();
      window.dispatchEvent(new Event('sessao-expirada'));
    }
    const err = new Error(
      data?.erro ||
        (response.status === 400
          ? 'Dados inválidos. Verifique os valores informados.'
          : 'Erro ao comunicar com o servidor.')
    );
    err.status = response.status;
    err.campos = data?.campos || null;
    throw err;
  }

  return data;
}
