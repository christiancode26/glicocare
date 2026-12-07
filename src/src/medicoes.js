// Este módulo concentra os dados, a formatação e o acesso ao armazenamento.
const CHAVE = "glicocare.medicoes.v1";
export const contextos = ["Jejum", "Antes da refeição", "Após a refeição", "Outro"];
export const formatoNumero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
export const formatoData = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });
export const formatoDia = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

export function textoValor(medicao) {
  return `${formatoNumero.format(medicao.valor)} ${medicao.unidade}`;
}

export function dataParaCampo(data) {
  const doisDigitos = (numero) => String(numero).padStart(2, "0");
  const mes = doisDigitos(data.getMonth() + 1);
  const dia = doisDigitos(data.getDate());
  const hora = doisDigitos(data.getHours());
  const minuto = doisDigitos(data.getMinutes());
  return `${data.getFullYear()}-${mes}-${dia}T${hora}:${minuto}`;
}

export function criarExemplos() {
  const valores = [98, 123, 107, 112, 105];
  const exemplos = [];

  for (let i = 0; i < valores.length; i++) {
    const data = new Date();
    data.setDate(data.getDate() - valores.length + i);
    data.setHours(i % 2 === 0 ? 8 : 14, 0, 0, 0);
    exemplos.push({
      id: i + 1,
      valor: valores[i],
      unidade: "mg/dL",
      momento: dataParaCampo(data),
      contexto: i % 2 === 0 ? "Jejum" : "Após a refeição",
    });
  }

  return exemplos;
}

export function horarioValido(texto) {
  return typeof texto === "string"
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(texto)
    && Number.isFinite(new Date(texto).getTime())
    && dataParaCampo(new Date(texto)) === texto;
}

export function carregarMedicoes() {
  try {
    const dados = localStorage.getItem(CHAVE);
    if (dados === null) return { lista: criarExemplos(), aviso: '' };

    const lista = JSON.parse(dados);
    if (!Array.isArray(lista)) throw new Error("Formato inválido");

    const ids = new Set();
    for (const item of lista) {
      if (!item || !Number.isSafeInteger(item.id) || item.id <= 0 || ids.has(item.id)
        || !Number.isFinite(item.valor) || item.valor < 0.1 || item.unidade !== "mg/dL"
        || !horarioValido(item.momento) || !contextos.includes(item.contexto)) {
        throw new Error("Registro inválido");
      }
      ids.add(item.id);
    }
    return { lista, aviso: '' };
  } catch {
    return {
      lista: criarExemplos(),
      aviso: "O histórico salvo não pôde ser lido. O diário foi aberto com medições fictícias.",
    };
  }
}

export function salvarMedicoes(lista) {
  localStorage.setItem(CHAVE, JSON.stringify(lista));
}

export function ordenarMedicoes(lista) {
  // sort altera o array que recebe. A cópia preserva o array do estado.
  return lista.slice().sort((a, b) => b.momento.localeCompare(a.momento) || b.id - a.id);
}

export function proximoId(lista) {
  let maiorId = 0;
  for (const medicao of lista) maiorId = Math.max(maiorId, medicao.id);
  return maiorId + 1;
}