# Site do PPG em Neurologia e Neurociências – UFF

Site estático do Programa de Pós-Graduação Stricto Sensu em Neurologia e Neurociências da Universidade Federal Fluminense.

- **Hospedagem:** GitHub Pages (gratuita, com HTTPS), publicada pela ação **Publicar o site** (`.github/workflows/publicar.yml`).
  Em **Settings › Pages**, a opção **Source** deve estar em **GitHub Actions**.
- **Painel de administração:** Pages CMS, em <https://app.pagescms.org>, ligado a este repositório.

## Como atualizar o conteúdo

1. Entre em <https://app.pagescms.org> com a conta do GitHub do programa (ou pelo convite recebido por e-mail).
2. Abra este repositório e escolha, no menu à esquerda, o que quer editar: aviso da página inicial, docentes, cronograma, editais, notícias etc.
3. Salve. A ação **Publicar o site** roda sozinha e a alteração aparece no site em um ou dois minutos.

Todo o conteúdo fica na pasta `dados/` (arquivos JSON). Fotos e arquivos enviados pelo painel ficam em `midia/`.
O arquivo `.pages.yml` define os campos do painel. Ele só precisa mudar se a estrutura do site mudar.

## Estrutura

```
index.html, */index.html   páginas do site em português (a mesma moldura; o conteúdo vem de dados/)
en/, es/                   as mesmas páginas em inglês e em espanhol
dados/*.json               conteúdo editável
midia/                     imagens e documentos enviados pelo painel
assets/css/site.css        visual
assets/js/site.js          montagem das páginas, menus, busca, filtros e gráficos
assets/js/traducoes-*.js   textos fixos do site em inglês e espanhol (gerados na montagem)
assets/fontes/             fonte Archivo (licença SIL Open Font License, ver OFL-Archivo.txt)
.pages.yml                 configuração do painel Pages CMS
404.html                   página de endereço não encontrado
.github/workflows/         ações: publicar o site e trazer arquivos do site antigo
```

## Publicação, buscadores e redes sociais

A cada alteração, a ação **Publicar o site** abre cada página num navegador sem tela e grava o
conteúdo pronto dentro do HTML (`.github/scripts/prerenderizar.py`), para que buscadores e quem
estiver sem JavaScript vejam o texto completo. Quem visita continua vendo a página montada na hora,
com os dados mais recentes. A ação também completa as páginas com os endereços absolutos que o
Google e as redes sociais usam (endereço canônico, versões em inglês e espanhol, imagem de
compartilhamento), acrescenta à página inicial os dados estruturados do programa (schema.org) e
gera o `sitemap.xml` e o `robots.txt`. O endereço vem do próprio GitHub Pages, então tudo se
ajusta sozinho quando o domínio mudar. Para acompanhar o site no Google, cadastre-o no
Google Search Console e envie o endereço do `sitemap.xml`.

## Acessibilidade em Libras

As páginas em português mostram o botão do VLibras, o tradutor para Libras do governo federal.
Ele pode ser desligado no painel, em **Informações gerais › Mostrar o VLibras**.

## Inglês e espanhol

O site tem três versões: português (endereços normais), inglês (`/en/…`) e espanhol (`/es/…`).
O seletor de idioma fica no alto de todas as páginas.
Menus, botões e avisos já vêm traduzidos. Os textos editados no painel têm, em cada item,
os blocos **Em inglês** e **Em espanhol**. Em branco, a versão estrangeira mostra o texto em português.

## Trazer arquivos do site antigo

Dois documentos (o planejamento estratégico e o formulário de autoavaliação) ainda apontam para o WordPress antigo (ppgstrictoneuro.uff.br/wp-content). As fotos já estão em `midia/pessoas/`.
Antes de apontar o domínio para este site, abra a aba **Actions**, escolha **Trazer arquivos do site antigo** e clique em **Run workflow**.
A ação copia esses arquivos para `midia/site-antigo/` e atualiza os endereços em `dados/`.

## Ver no computador

As páginas leem os arquivos de `dados/` pela rede, então não funcionam com duplo clique.
Na pasta do site, rode `python3 -m http.server 8000` e abra <http://localhost:8000>.
