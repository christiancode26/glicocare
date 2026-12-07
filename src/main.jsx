import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  carregarMedicoes, contextos, dataParaCampo, horarioValido,
  ordenarMedicoes, proximoId, salvarMedicoes, textoValor,
} from "./medicoes.js";
import { Grafico, Historico, Resumo } from "./painel.jsx";
import "./style.css";

function App({ dadosIniciais }) {
  // O estado guarda o que muda na tela. Os indicadores são calculados a partir da lista.
  const [medicoes, setMedicoes] = useState(dadosIniciais.lista);
  const [status, setStatus] = useState(dadosIniciais.aviso);
  const [filtro, setFiltro] = useState("");
  const [edicao, setEdicao] = useState(null);
  const [exclusao, setExclusao] = useState(null);

  // Refs dão acesso aos elementos para foco, reset e abertura do diálogo nativo.
  const formulario = useRef(null);
  const campoValor = useRef(null);
  const campoMomento = useRef(null);
  const campoContexto = useRef(null);
  const dialogo = useRef(null);
  const tituloHistorico = useRef(null);
  const ordenadas = ordenarMedicoes(medicoes);

  function reiniciarFormulario() {
    formulario.current.reset();
    campoMomento.current.value = dataParaCampo(new Date());
    setEdicao(null);
  }

  function atualizar(lista, mensagem) {
    setMedicoes(lista);
    try {
      salvarMedicoes(lista);
    } catch {
      mensagem += " O navegador não conseguiu salvar a alteração para a próxima visita.";
    }
    setStatus(mensagem);
  }

  function registrar(evento) {
    evento.preventDefault();
    const momento = campoMomento.current.value;
    if (!horarioValido(momento)) {
      setStatus("Informe uma data e um horário válidos.");
      campoMomento.current.focus();
      return;
    }

    const medicao = {
      id: edicao ?? proximoId(medicoes),
      valor: campoValor.current.valueAsNumber,
      unidade: "mg/dL",
      momento,
      contexto: campoContexto.current.value,
    };

    // Cada alteração gera um novo array para o React renderizar.
    const lista = medicoes.slice();
    if (edicao === null) {
      lista.push(medicao);
    } else {
      const indice = lista.findIndex((item) => item.id === edicao);
      lista[indice] = medicao;
    }

    if (filtro && filtro !== medicao.contexto) setFiltro("");
    atualizar(lista, edicao === null ? "Medição registrada." : "Medição atualizada.");
    reiniciarFormulario();
    campoValor.current.focus();
  }

  function editar(medicao) {
    setEdicao(medicao.id);
    setStatus("");
    campoValor.current.value = medicao.valor;
    campoMomento.current.value = medicao.momento;
    campoContexto.current.value = medicao.contexto;
    campoValor.current.focus();
  }

  function pedirExclusao(medicao) {
    setExclusao(medicao);
    dialogo.current.returnValue = "";
    dialogo.current.showModal();
  }

  function fecharDialogo() {
    if (dialogo.current.returnValue === "excluir" && exclusao) {
      atualizar(medicoes.filter((item) => item.id !== exclusao.id), "Medição excluída.");
      if (edicao === exclusao.id) reiniciarFormulario();
      tituloHistorico.current.focus();
    }
    setExclusao(null);
  }

  // JSX descreve a tela para o estado atual. O React atualiza o DOM ao mudar o estado.
  return (
    <>
      <header className="topo">
        <div className="limite barra">
          <a className="marca" href="./"><span aria-hidden="true">✚</span> Glicocare</a>
          <nav aria-label="Navegação principal">
            <a href="#registro">Registrar</a>
            <a href="#historico">Histórico</a>
          </nav>
        </div>
      </header>

      <main className="limite">
        <section className="introducao" aria-labelledby="titulo">
          <h1 id="titulo">Diário de glicemia</h1>
          <p>Registre suas medições e acompanhe a evolução ao longo dos dias.</p>
          <p className="demo">Projeto de portfólio · Use dados fictícios</p>
        </section>
        <Resumo medicoes={ordenadas} />

        <div className="painel">
          <section className="cartao" id="registro">
            <h2>{edicao === null ? "Nova medição" : "Editar medição"}</h2>
            <form ref={formulario} onSubmit={registrar}>
              <label htmlFor="valor">Glicemia (mg/dL)</label>
              <input ref={campoValor} id="valor" type="number" min="0.1" step="0.1" required placeholder="Ex. 105" />
              <label htmlFor="momento">Data e hora</label>
              <input ref={campoMomento} id="momento" type="datetime-local" required defaultValue={dataParaCampo(new Date())} />
              <label htmlFor="contexto">Contexto</label>
              <select ref={campoContexto} id="contexto">
                {contextos.map((item) => <option key={item}>{item}</option>)}
              </select>
              <div className="acoes-form">
                <button type="submit">{edicao === null ? "Registrar" : "Salvar alteração"}</button>
                {edicao !== null && (
                  <button className="secundario" type="button" onClick={() => {
                    reiniciarFormulario();
                    setStatus("Edição cancelada.");
                    campoValor.current.focus();
                  }}>Cancelar</button>
                )}
              </div>
            </form>
            <p id="status" role="status" aria-atomic="true">{status}</p>
          </section>
          <Grafico medicoes={ordenadas} />
        </div>

        <Historico medicoes={ordenadas} filtro={filtro} onFiltro={setFiltro}
          onEditar={editar} onExcluir={pedirExclusao} tituloRef={tituloHistorico} />
      </main>

      <footer className="limite rodape">
        <p>Glicocare · Demonstração educacional</p>
        <a href="./codigo.html">Ler código-fonte e guia de estudo</a>
      </footer>

      <dialog ref={dialogo} onClose={fecharDialogo} aria-labelledby="titulo-dialogo">
        <h2 id="titulo-dialogo">Excluir medição?</h2>
        {exclusao && <p>A medição de {textoValor(exclusao)} será removida do histórico.</p>}
        <form method="dialog" className="acoes-form">
          <button className="secundario" value="cancelar" autoFocus>Cancelar</button>
          <button className="perigo" value="excluir">Excluir</button>
        </form>
      </dialog>
    </>
  );
}

createRoot(document.getElementById("root")).render(<App dadosIniciais={carregarMedicoes()} />);