
const CHAVE = "glicocare.medicoes.v1";
const $ = (id) => document.getElementById(id);
const formulario = $("formulario");
const valor = $("valor");
const momento = $("momento");
const contexto = $("contexto");
const filtro = $("filtro");
const dialogo = $("dialogo");
const formatoNumero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const formatoData = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });
const formatoDia = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
const contextos = ["Jejum", "Antes da refeição", "Após a refeição", "Outro"];
let idEmEdicao = null;
let idParaExcluir = null;
let botaoExclusao = null;

function dataParaCampo(data) {
  const doisDigitos = (numero) => String(numero).padStart(2, "0");
  const mes = doisDigitos(data.getMonth() + 1);
  const dia = doisDigitos(data.getDate());
  const hora = doisDigitos(data.getHours());
  const minuto = doisDigitos(data.getMinutes());
  return `${data.getFullYear()}-${mes}-${dia}T${hora}:${minuto}`;
}

function criarExemplos() {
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

function horarioValido(texto) {
  return typeof texto === "string"
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(texto)
    && Number.isFinite(new Date(texto).getTime())
    && dataParaCampo(new Date(texto)) === texto;
}

function avisar(mensagem) {
  $("status").textContent = mensagem;
}

function carregarMedicoes() {
  try {
    const dados = localStorage.getItem(CHAVE);
    if (dados === null) return criarExemplos();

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
    return lista;
  } catch {
    avisar("O histórico salvo não pôde ser lido. O diário foi aberto com medições fictícias.");
    return criarExemplos();
  }
}

let medicoes = carregarMedicoes();

function atualizarMedicoes(novaLista, mensagem) {
  medicoes = novaLista;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(medicoes));
  } catch {
    mensagem += " O navegador não conseguiu salvar a alteração para a próxima visita.";
  }
  renderizar();
  avisar(mensagem);
}

function textoValor(medicao) {
  return `${formatoNumero.format(medicao.valor)} ${medicao.unidade}`;
}

function criarElemento(tag, texto) {
  const elemento = document.createElement(tag);
  elemento.textContent = texto;
  return elemento;
}

function renderizarResumo(ordenadas) {
  const ultima = ordenadas[0];
  let soma = 0;

  for (const medicao of ordenadas) soma += medicao.valor;

  $("ultima").textContent = ultima ? textoValor(ultima) : "—";
  $("data-ultima").textContent = ultima ? formatoData.format(new Date(ultima.momento)) : "";
  $("media").textContent = ultima ? `${formatoNumero.format(soma / ordenadas.length)} mg/dL` : "—";
  $("total").textContent = ordenadas.length;
}

function renderizarGrafico(ordenadas) {
  const grafico = $("grafico");
  grafico.replaceChildren();
  $("grafico-vazio").hidden = ordenadas.length > 0;
  const recentes = ordenadas.slice(0, 7).reverse();
  let maior = 0;

  for (const medicao of recentes) maior = Math.max(maior, medicao.valor);

  for (const medicao of recentes) {
    const item = document.createElement("li");
    const coluna = document.createElement("div");
    coluna.className = "coluna";
    coluna.style.height = `${medicao.valor / maior * 150}px`;
    coluna.setAttribute("aria-hidden", "true");

    const data = new Date(medicao.momento);
    const dia = criarElemento("time", formatoDia.format(data));
    dia.dateTime = medicao.momento;
    dia.title = formatoData.format(data);
    item.append(criarElemento("strong", formatoNumero.format(medicao.valor)), coluna, dia);
    grafico.append(item);
  }
}

function botaoDeLinha(rotulo, estilo, medicao, acao) {
  const botao = criarElemento("button", rotulo);
  botao.type = "button";
  botao.className = estilo;
  botao.setAttribute("aria-label", `${rotulo} medição de ${textoValor(medicao)} em ${formatoData.format(new Date(medicao.momento))}`);
  botao.addEventListener("click", () => acao(medicao, botao));
  return botao;
}

function renderizarHistorico(ordenadas) {
  const registros = $("registros");
  registros.replaceChildren();
  let quantidadeVisivel = 0;

  for (const medicao of ordenadas) {
    if (filtro.value && filtro.value !== medicao.contexto) continue;

    const linha = document.createElement("tr");
    const acoes = document.createElement("div");
    acoes.className = "acoes-linha";
    acoes.append(
      botaoDeLinha("Editar", "secundario", medicao, iniciarEdicao),
      botaoDeLinha("Excluir", "perigo", medicao, confirmarExclusao),
    );
    const celulaAcoes = document.createElement("td");
    celulaAcoes.append(acoes);
    linha.append(
      criarElemento("td", formatoData.format(new Date(medicao.momento))),
      criarElemento("td", textoValor(medicao)),
      criarElemento("td", medicao.contexto),
      celulaAcoes,
    );
    registros.append(linha);
    quantidadeVisivel++;
  }

  $("tabela").hidden = quantidadeVisivel === 0;
  $("historico-vazio").hidden = quantidadeVisivel > 0;
  $("historico-vazio").textContent = ordenadas.length
    ? "Nenhuma medição neste contexto."
    : "As medições cadastradas aparecerão aqui.";
}

function ordenarMedicoes() {
  return medicoes.slice().sort((a, b) => b.momento.localeCompare(a.momento) || b.id - a.id);
}

function renderizar() {
  const ordenadas = ordenarMedicoes();
  renderizarResumo(ordenadas);
  renderizarGrafico(ordenadas);
  renderizarHistorico(ordenadas);
}

function reiniciarFormulario() {
  formulario.reset();
  momento.value = dataParaCampo(new Date());
  idEmEdicao = null;
  $("titulo-form").textContent = "Nova medição";
  $("enviar").textContent = "Registrar";
  $("cancelar").hidden = true;
}

function iniciarEdicao(medicao) {
  idEmEdicao = medicao.id;
  valor.value = medicao.valor;
  momento.value = medicao.momento;
  contexto.value = medicao.contexto;
  $("titulo-form").textContent = "Editar medição";
  $("enviar").textContent = "Salvar alteração";
  $("cancelar").hidden = false;
  avisar("");
  valor.focus();
}

function confirmarExclusao(medicao, botao) {
  idParaExcluir = medicao.id;
  botaoExclusao = botao;
  dialogo.returnValue = "";
  $("descricao-exclusao").textContent =
    `A medição de ${textoValor(medicao)} em ${formatoData.format(new Date(medicao.momento))} será removida do histórico.`;
  dialogo.showModal();
}

function proximoId() {
  let maiorId = 0;
  for (const medicao of medicoes) maiorId = Math.max(maiorId, medicao.id);
  return maiorId + 1;
}

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();

  if (!horarioValido(momento.value)) {
    avisar("Informe uma data e um horário válidos.");
    momento.focus();
    return;
  }

  const editando = idEmEdicao !== null;
  const medicao = {
    id: editando ? idEmEdicao : proximoId(),
    valor: valor.valueAsNumber,
    unidade: "mg/dL",
    momento: momento.value,
    contexto: contexto.value,
  };

  const novaLista = medicoes.slice();
  if (editando) {
    const indice = novaLista.findIndex((item) => item.id === medicao.id);
    novaLista[indice] = medicao;
  } else {
    novaLista.push(medicao);
  }

  // Mostra o registro recém-salvo mesmo se o filtro anterior ocultaria sua linha.
  if (filtro.value && filtro.value !== medicao.contexto) filtro.value = "";

  reiniciarFormulario();
  atualizarMedicoes(novaLista, editando ? "Medição atualizada." : "Medição registrada.");
  valor.focus();
});

$("cancelar").addEventListener("click", () => {
  reiniciarFormulario();
  avisar("Edição cancelada.");
  valor.focus();
});

filtro.addEventListener("change", () => renderizarHistorico(ordenarMedicoes()));

dialogo.addEventListener("close", () => {
  if (dialogo.returnValue === "excluir") {
    const novaLista = medicoes.filter((medicao) => medicao.id !== idParaExcluir);
    if (idEmEdicao === idParaExcluir) reiniciarFormulario();
    atualizarMedicoes(novaLista, "Medição excluída.");
    $("titulo-historico").focus();
  } else {
    botaoExclusao.focus();
  }
  idParaExcluir = null;
  botaoExclusao = null;
});

reiniciarFormulario();
renderizar();