import React from "react";
import { contextos, formatoData, formatoDia, formatoNumero, textoValor } from "./medicoes.js";

// Props são os dados recebidos do App. Estes componentes descrevem a interface.
export function Resumo({ medicoes }) {
  const ultima = medicoes[0];
  let soma = 0;
  for (const medicao of medicoes) soma += medicao.valor;
  const media = ultima ? formatoNumero.format(soma / medicoes.length) + " mg/dL" : "—";

  return (
    <section className="indicadores" aria-label="Resumo das medições">
      <article><h2>Última medição</h2><p>{ultima ? textoValor(ultima) : "—"}</p>
        <small>{ultima && formatoData.format(new Date(ultima.momento))}</small></article>
      <article><h2>Média das medições</h2><p>{media}</p><small>Todos os registros</small></article>
      <article><h2>Total de registros</h2><p>{medicoes.length}</p><small>Medições no diário</small></article>
    </section>
  );
}

export function Grafico({ medicoes }) {
  const recentes = medicoes.slice(0, 7).reverse();
  let maior = 0;
  for (const medicao of recentes) maior = Math.max(maior, medicao.valor);

  return (
    <section className="cartao" aria-labelledby="titulo-grafico">
      <h2 id="titulo-grafico">Medições recentes</h2>
      <p className="apoio">Até 7 registros em ordem cronológica · mg/dL</p>
      {recentes.length === 0 ? <p className="apoio">Registre uma medição para ver o gráfico.</p> : (
        <ul className="grafico" aria-label="Valores das medições recentes">
          {recentes.map((medicao) => (
            <li key={medicao.id}>
              <strong>{formatoNumero.format(medicao.valor)}</strong>
              <div className="coluna" style={{ height: medicao.valor / maior * 150 }} aria-hidden="true" />
              <time dateTime={medicao.momento} title={formatoData.format(new Date(medicao.momento))}>
                {formatoDia.format(new Date(medicao.momento))}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Historico({ medicoes, filtro, onFiltro, onEditar, onExcluir, tituloRef }) {
  const visiveis = filtro ? medicoes.filter((medicao) => medicao.contexto === filtro) : medicoes;

  return (
    <section className="cartao historico" id="historico">
      <div className="cabecalho-historico">
        <h2 tabIndex={-1} ref={tituloRef} id="titulo-historico">Histórico</h2>
        <div>
          <label htmlFor="filtro">Filtrar por contexto</label>
          <select id="filtro" value={filtro} onChange={(evento) => onFiltro(evento.target.value)}>
            <option value="">Todos</option>
            {contextos.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
      </div>
      {visiveis.length === 0 ? (
        <p className="apoio">{medicoes.length ? "Nenhuma medição neste contexto." : "As medições cadastradas aparecerão aqui."}</p>
      ) : (
        <div className="rolagem">
          <table aria-labelledby="titulo-historico">
            <thead><tr><th scope="col">Data e hora</th><th scope="col">Glicemia</th><th scope="col">Contexto</th><th scope="col">Ações</th></tr></thead>
            <tbody>
              {visiveis.map((medicao) => {
                const data = formatoData.format(new Date(medicao.momento));
                const identificacao = `medição de ${textoValor(medicao)} em ${data}`;
                return (
                  <tr key={medicao.id}>
                    <td>{data}</td><td>{textoValor(medicao)}</td><td>{medicao.contexto}</td>
                    <td><div className="acoes-linha">
                      <button type="button" className="secundario" aria-label={`Editar ${identificacao}`} onClick={() => onEditar(medicao)}>Editar</button>
                      <button type="button" className="perigo" aria-label={`Excluir ${identificacao}`} onClick={() => onExcluir(medicao)}>Excluir</button>
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}