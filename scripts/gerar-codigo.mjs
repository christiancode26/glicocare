// Node executa este arquivo antes do Vite. A página gerada pode ser hospedada como HTML estático.
import { mkdir, readFile, writeFile } from "node:fs/promises";

const arquivos = ["README.md", "index.html", "src/main.jsx", "src/medicoes.js", "src/painel.jsx", "src/style.css", "scripts/gerar-codigo.mjs", "package.json"];
const links = [];
const secoes = [];

for (let i = 0; i < arquivos.length; i++) {
  const caminho = arquivos[i];
  const conteudo = await readFile(new URL("../" + caminho, import.meta.url), "utf8");
  const texto = conteudo.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  links.push(`<a href="#arquivo-${i}">${caminho}</a>`);
  secoes.push(`<section id="arquivo-${i}"><h2>${caminho}</h2><pre tabindex="0"><code>${texto}</code></pre></section>`);
}

const pasta = new URL("../public/", import.meta.url);
await mkdir(pasta, { recursive: true });
await writeFile(new URL("codigo.html", pasta), `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Glicocare | Código-fonte em React</title>
<style>
body { font: 1rem system-ui, sans-serif; max-width: 72rem; margin: 2rem auto; padding: 0 1rem; background: #f4f7f3; color: #16382e; }
a { color: #176347; }
nav { line-height: 2; }
pre { background: #fff; border: 1px solid #cbdcd2; border-radius: .5rem; overflow: auto; padding: 1rem; line-height: 1.5; }
</style>
</head>
<body>
<h1>Código-fonte do Glicocare em React</h1>
<nav aria-label="Arquivos">${links.join(" · ")}</nav>
<p><a href="./">Voltar ao Glicocare</a> · <a href="./glicocare-react.zip" download>Baixar projeto</a></p>
${secoes.join("\n")}
</body>
</html>
`);