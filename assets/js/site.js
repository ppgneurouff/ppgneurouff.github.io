/* ==========================================================================
   PPG em Neurologia e Neurociências – UFF
   O conteúdo do site fica nos arquivos dados/*.json (editados pelo painel
   Pages CMS). Este script lê esses arquivos e monta cada página.
   ========================================================================== */
(() => {
  'use strict';

  const D = document;
  const PREVIA = Boolean(window.__PREVIA__);
  const RAIZ = D.documentElement.getAttribute('data-raiz') || './';
  const MOVIMENTO_REDUZIDO = window.matchMedia('(prefers-reduced-motion: reduce)');
  const TEMA_ESCURO = window.matchMedia('(prefers-color-scheme: dark)');

  /* ------------------------------------------------------------------------
     Utilidades
     ------------------------------------------------------------------------ */
  const $ = (seletor, el = D) => el.querySelector(seletor);
  const $$ = (seletor, el = D) => Array.from(el.querySelectorAll(seletor));
  const CRU = Symbol('cru');
  const cru = (s) => ({ [CRU]: true, s: String(s ?? '') });
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const emTexto = (v) => (v == null || v === false) ? '' : Array.isArray(v) ? v.map(emTexto).join('') : (v && v[CRU]) ? v.s : esc(v);
  const html = (partes, ...valores) => cru(partes.reduce((acc, p, i) => acc + p + (i < valores.length ? emTexto(valores[i]) : ''), ''));
  const normal = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const slug = (s) => normal(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const lista = (obj, chave) => (obj && Array.isArray(obj[chave])) ? obj[chave].filter((x) => x && typeof x === 'object') : [];
  const texto = (v) => (v == null ? '' : String(v)).trim();
  const comoLista = (v) => Array.isArray(v) ? v.filter((x) => x != null && x !== '') : (texto(v) ? [v] : []);
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const capital = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const juntar = (itens) => {
    const v = itens.filter(Boolean);
    if (v.length < 2) return v.join('');
    return `${v.slice(0, -1).join(', ')} ${{ pt: 'e', en: 'and', es: 'y' }[IDIOMA]} ${v[v.length - 1]}`;
  };

  /* ------------------------------------------------------------------------
     Idiomas: português (endereços sem prefixo), inglês (/en/) e espanhol (/es/).
     Os textos fixos vêm do dicionário em assets/js/traducoes-*.js. Os textos do
     painel vêm dos campos "en" e "es" de cada item, com o português de reserva.
     ------------------------------------------------------------------------ */
  const IDIOMAS = ['pt', 'en', 'es'];
  const LANG = { pt: 'pt-BR', en: 'en', es: 'es' };
  let IDIOMA = IDIOMAS.includes(D.documentElement.dataset.idioma) ? D.documentElement.dataset.idioma : 'pt';
  const dicionario = () => (IDIOMA !== 'pt' && window.TRADUCOES && window.TRADUCOES[IDIOMA]) || {};
  /* Texto fixo da interface. As chaves são as frases em português. */
  function tr(s, vars) {
    let r = dicionario()[s] || s;
    if (vars) r = r.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    return r;
  }
  const N_ = (s) => s; // marca frases traduzidas depois, na hora de mostrar
  /* Valores fixos dos dados: categoria, nível, tipo, situação, função. */
  const trv = (v) => dicionario()[texto(v)] || v;
  const temTexto = (v) => Array.isArray(v) ? v.some((x) => texto(x)) : Boolean(texto(v));
  /* Campo do painel no idioma da página (obj.en.campo), com o português de reserva. */
  function L(obj, campo) {
    if (!obj) return '';
    const local = IDIOMA !== 'pt' && obj[IDIOMA] && typeof obj[IDIOMA] === 'object' ? obj[IDIOMA][campo] : undefined;
    return temTexto(local) ? local : obj[campo];
  }
  const emPortugues = (obj, campo) => IDIOMA !== 'pt' && Boolean(obj) && !obj._local && temTexto(obj[campo]) && L(obj, campo) === obj[campo];
  /* Atributo lang para o que ficou em português numa página em inglês ou espanhol. */
  const lg = (obj, campo) => emPortugues(obj, campo) ? cru(' lang="pt-BR"') : '';
  const sempreEmPt = () => IDIOMA !== 'pt' ? cru(' lang="pt-BR"') : '';
  const Lt = (obj, campo) => emPortugues(obj, campo) ? html`<span lang="pt-BR">${obj[campo]}</span>` : L(obj, campo);
  const emPt = (v) => !texto(v) ? '' : IDIOMA !== 'pt' ? html`<span lang="pt-BR">${v}</span>` : v;
  /* Valor fixo traduzido; se não houver tradução, fica marcado como português. */
  const trvT = (v) => (IDIOMA !== 'pt' && !dicionario()[texto(v)]) ? emPt(v) : trv(v);

  const ICONES = {
    busca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/></svg>',
    copiar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1Z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5.3 3.5a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8ZM3.7 9h3.2v11.5H3.7V9Zm5.2 0H12v1.6c.5-.9 1.6-1.9 3.4-1.9 3.6 0 4.3 2.3 4.3 5.4v6.4h-3.2v-5.7c0-1.4 0-3.1-1.9-3.1s-2.2 1.5-2.2 3v5.8H8.9V9Z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.6 2.6 0 0 0 2.4 7.2 27 27 0 0 0 2 12a27 27 0 0 0 .4 4.8 2.6 2.6 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8c.3-1.6.4-3.2.4-4.8s-.1-3.2-.4-4.8ZM10 15.1V8.9l5.2 3.1-5.2 3.1Z"/></svg>',
  };
  const SINAL = '<svg class="marca-sinal" viewBox="0 0 40 40" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 15 9 5M11 10 5 8M11 20 3 24M13 24l-3 11M15 14l3-9"/><circle cx="14" cy="19" r="5" fill="currentColor" stroke="none"/><path d="M19 20c6 1 9 0 13 0"/><path class="pico" d="M32 20l4-5M32 20l5 1M32 20l3 5"/></svg>';
  const REDES = [
    ['instagram', 'Instagram'],
    ['facebook', 'Facebook'],
    ['linkedin', 'LinkedIn'],
    ['youtube', 'YouTube'],
  ];

  /* ------------------------------------------------------------------------
     Páginas do site (o nome é a pasta de cada página)
     ------------------------------------------------------------------------ */
  const PAGINAS = {
    'inicio': { t: N_('Início') },
    'o-programa': { t: N_('O programa'), g: N_('Programa'), d: N_('Apresentação, missão, objetivos, estrutura e parcerias') },
    'historia': { t: N_('História'), g: N_('Programa'), d: N_('Do mestrado de 1989 aos dias de hoje') },
    'linhas-de-pesquisa': { t: N_('Linhas de pesquisa'), g: N_('Programa'), d: N_('As três linhas e seus docentes') },
    'impacto': { t: N_('Impacto na sociedade'), g: N_('Programa'), d: N_('Pesquisa que chega aos pacientes, ao SUS e às escolas') },
    'autoavaliacao': { t: N_('Autoavaliação e planejamento'), g: N_('Programa'), d: N_('Como o programa se avalia e as metas para 2025–2028') },
    'noticias': { t: N_('Notícias'), g: N_('Programa'), d: N_('Avisos e novidades do programa') },
    'galeria': { t: N_('Galeria'), g: N_('Programa'), d: N_('Fotos de eventos e atividades') },
    'editais': { t: N_('Seleção'), d: N_('Edital, materiais, datas e passo a passo da inscrição') },
    'coordenacao': { t: N_('Coordenação e secretaria'), g: N_('Pessoas'), d: N_('Quem coordena o programa e como falar com a secretaria') },
    'docentes': { t: N_('Docentes'), g: N_('Pessoas'), d: N_('Orientadores, e-mails e currículos Lattes') },
    'discentes': { t: N_('Discentes'), g: N_('Pessoas'), d: N_('Alunos de mestrado e doutorado') },
    'egressos': { t: N_('Egressos'), g: N_('Pessoas'), d: N_('Mestres e doutores titulados pelo programa') },
    'pos-doutorandos': { t: N_('Pós-doutorado'), g: N_('Pessoas'), d: N_('Pesquisadores em estágio pós-doutoral') },
    'disciplinas': { t: N_('Disciplinas'), g: N_('Ensino'), d: N_('Carga horária, créditos, nível e tipo') },
    'cronograma': { t: N_('Cronograma'), g: N_('Ensino'), d: N_('Aulas, prazos, reuniões e seleção') },
    'direitos-e-deveres': { t: N_('Direitos e deveres'), g: N_('Ensino'), d: N_('Cartilhas de discentes e docentes') },
    'documentos': { t: N_('Normas e formulários'), d: N_('Regimentos, planejamento, autoavaliação e modelos') },
    'contato': { t: N_('Contato'), d: N_('E-mail, endereço e mapa') },
    'pagina': { t: N_('Página') },
    'nao-encontrada': { t: N_('Página não encontrada') },
  };

  /* ------------------------------------------------------------------------
     Endereços
     ------------------------------------------------------------------------ */
  function linkPagina(p, busca = '', ancora = '', idioma = IDIOMA) {
    const pre = idioma === 'pt' ? '' : idioma + '/';
    if (PREVIA) {
      let h = '#/' + pre + (p === 'inicio' ? '' : p) + busca;
      if (ancora) h += (busca ? '&' : '?') + 'ir=' + encodeURIComponent(ancora.replace(/^#/, ''));
      return h;
    }
    return RAIZ + pre + (p === 'inicio' ? '' : p + '/') + busca + ancora;
  }
  function link(p, consulta, ancora) {
    const pares = consulta ? Object.entries(consulta).filter(([, v]) => v !== '' && v != null) : [];
    const busca = pares.length ? '?' + new URLSearchParams(pares).toString() : '';
    return linkPagina(p, busca, ancora ? '#' + ancora : '');
  }
  /* Resolve links e caminhos de mídia escritos no painel:
     "https://…" fica igual; "/midia/foto.jpg" vira caminho relativo ao site;
     "/docentes/" ou "docentes" vira link para a página interna. */
  function url(u) {
    u = texto(u);
    if (!u) return '';
    if (/^(https?:|mailto:|tel:|data:|#)/i.test(u)) return u;
    if (/^\/\//.test(u)) return 'https:' + u;
    if (/^www\./i.test(u)) return 'https://' + u;
    const caminho = u.replace(/^\.?\/+/, '');
    if (caminho === '') return linkPagina('inicio');
    const m = /^([a-z0-9-]+)\/?(\?[^#]*)?(#.*)?$/i.exec(caminho);
    if (m && PAGINAS[m[1]]) return linkPagina(m[1], m[2] || '', m[3] || '');
    return RAIZ + caminho;
  }
  const externo = (u) => /^https?:\/\//i.test(texto(u)) && !texto(u).startsWith(location.origin);
  const alvoExterno = (u) => externo(u) ? cru(' target="_blank" rel="noopener"') : '';

  /* ------------------------------------------------------------------------
     Datas
     ------------------------------------------------------------------------ */
  const MESES = {
    pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  };
  const MESES_C = {
    pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  };
  const DIAS = {
    pt: ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  };
  const DIAS_SEMANAIS = {
    pt: ['aos domingos', 'às segundas-feiras', 'às terças-feiras', 'às quartas-feiras', 'às quintas-feiras', 'às sextas-feiras', 'aos sábados'],
    en: ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'],
    es: ['los domingos', 'los lunes', 'los martes', 'los miércoles', 'los jueves', 'los viernes', 'los sábados'],
  };
  function data(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto(s));
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d) ? null : d;
  }
  function hoje() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  const fData = (d, comAno = true) => {
    const dia = d.getDate(), mes = MESES[IDIOMA][d.getMonth()], ano = d.getFullYear();
    if (IDIOMA === 'en') return `${mes} ${dia}${comAno ? ', ' + ano : ''}`;
    if (IDIOMA === 'es') return `${dia} de ${mes}${comAno ? ' de ' + ano : ''}`;
    return `${dia}${dia === 1 ? 'º' : ''} de ${mes}${comAno ? ' de ' + ano : ''}`;
  };
  const fCurta = (d) => IDIOMA === 'en' ? `${MESES_C.en[d.getMonth()]} ${d.getDate()}` : `${d.getDate()} ${MESES_C[IDIOMA][d.getMonth()]}`;
  const fMes = (mes, ano) => IDIOMA === 'en' ? `${MESES.en[mes]} ${ano}` : `${capital(MESES[IDIOMA][mes])} de ${ano}`;
  const somarDias = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
  const compacta = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

  function eventosDe(crono) {
    return lista(crono, 'eventos').map((e, i) => {
      const ini = data(e.inicio);
      let fim = data(e.fim);
      if (!ini || !fim || fim <= ini) fim = null;
      return { ...e, i, ini, fim, aDefinir: Boolean(e.a_definir) || !ini, semanal: Boolean(e.semanal) && Boolean(fim) };
    });
  }
  const termino = (e) => e.fim || e.ini;
  function quando(e) {
    if (e.aDefinir) return tr('Data a definir');
    if (e.fim) {
      const mesmoAno = e.ini.getFullYear() === e.fim.getFullYear();
      const periodo = tr('de {inicio} a {fim}', { inicio: fData(e.ini, !mesmoAno), fim: fData(e.fim) });
      return e.semanal ? `${capital(DIAS_SEMANAIS[IDIOMA][e.ini.getDay()])}, ${periodo}` : capital(periodo);
    }
    return `${capital(DIAS[IDIOMA][e.ini.getDay()])}, ${fData(e.ini)}`;
  }
  const classeTipo = (tipo) => {
    const t = slug(tipo);
    return t === 'selecao' ? 'etiqueta-selecao' : t === 'prazo' ? 'etiqueta-prazo' : (t === 'evento' || t === 'defesa') ? 'etiqueta-evento' : '';
  };
  /* Cores das áreas de impacto e da situação das metas (as mesmas etiquetas do cronograma). */
  const CLASSE_DIMENSAO = {
    'diagnostico-e-tratamento': 'etiqueta-selecao',
    'saude-publica-e-sus': 'etiqueta-evento',
    'inovacao-e-tecnologia': 'etiqueta-prazo',
    'educacao-e-divulgacao': 'etiqueta-embreve',
  };
  const classeDimensao = (d) => CLASSE_DIMENSAO[slug(d)] || '';
  const classeSituacao = (s) => ({ concluida: 'etiqueta-evento', concluido: 'etiqueta-evento', 'em-andamento': 'etiqueta-selecao' }[slug(s)] || '');
  /* ORCID: aceita só o código (0000-0002-1825-0097) ou o endereço completo. */
  function orcidUrl(v) {
    const s = texto(v);
    if (!s) return '';
    const m = /(\d{4}-\d{4}-\d{4}-\d{3}[\dX])/i.exec(s);
    if (m) return 'https://orcid.org/' + m[1].toUpperCase();
    return /^https?:\/\//i.test(s) ? s : '';
  }

  /* ------------------------------------------------------------------------
     Markdown (o painel salva textos longos em Markdown)
     ------------------------------------------------------------------------ */
  function aHtml(u, conteudo) {
    return `<a href="${esc(url(u))}"${externo(u) ? ' target="_blank" rel="noopener"' : ''}>${conteudo}</a>`;
  }
  function enfase(s) {
    return s
      .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>')
      .replace(/__(?=\S)([\s\S]*?\S)__/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*(?=\S)([^*]*?\S)\*(?!\*)/g, '$1<em>$2</em>')
      .replace(/(^|[^_\w])_(?=\S)([^_]*?\S)_(?![_\w])/g, '$1<em>$2</em>')
      .replace(/~~(?=\S)([^~]*?\S)~~/g, '<del>$1</del>');
  }
  function emLinha(t) {
    const guarda = [];
    const reserva = (h) => `\u0000${guarda.push(h) - 1}\u0000`;
    let s = String(t);
    s = s.replace(/`([^`]+)`/g, (m, c) => reserva(`<code>${esc(c)}</code>`));
    s = s.replace(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g, (m, alt, u) => reserva(`<img src="${esc(url(u))}" alt="${esc(alt)}" loading="lazy">`));
    s = s.replace(/\[([^\]]+)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g, (m, rotulo, u) => reserva(aHtml(u, enfase(esc(rotulo)))));
    s = s.replace(/<(https?:\/\/[^>\s]+)>/g, (m, u) => reserva(aHtml(u, esc(u))));
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]*[^\s<).,;:!?])/g, (m, antes, u) => antes + reserva(aHtml(u, esc(u))));
    s = s.replace(/(^|[\s(:])([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g, (m, antes, e) => antes + reserva(`<a href="mailto:${esc(e)}">${esc(e)}</a>`));
    s = enfase(esc(s));
    return s.replace(/\u0000(\d+)\u0000/g, (m, i) => guarda[+i]);
  }
  const LINHA_LISTA = /^\s*([-*+]|\d+[.)])\s+/;
  const INICIO_BLOCO = /^(#{1,4})\s|^\s*>|^\s*([-*+]|\d+[.)])\s+|^\s*(-{3,}|\*{3,}|_{3,})\s*$/;
  function md(fonte) {
    const t = texto(fonte).replace(/\r\n?/g, '\n');
    if (!t) return cru('');
    if (/^<(p|div|h[1-6]|ul|ol|table|blockquote|figure|section)\b/i.test(t)) return cru(sanear(t));
    const linhas = t.split('\n');
    const saida = [];
    let i = 0;
    while (i < linhas.length) {
      const l = linhas[i];
      let m;
      if (/^\s*$/.test(l)) { i++; continue; }
      if ((m = /^(#{1,4})\s+(.*?)\s*#*\s*$/.exec(l))) {
        const n = Math.min(m[1].length + 1, 4);
        saida.push(`<h${n}>${emLinha(m[2])}</h${n}>`); i++; continue;
      }
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)) { saida.push('<hr>'); i++; continue; }
      if (/^\s*>/.test(l)) {
        const bloco = [];
        while (i < linhas.length && /^\s*>/.test(linhas[i])) { bloco.push(linhas[i].replace(/^\s*>\s?/, '')); i++; }
        saida.push(`<blockquote>${md(bloco.join('\n')).s}</blockquote>`); continue;
      }
      if (LINHA_LISTA.test(l)) {
        const ordenada = /^\s*\d+[.)]\s+/.test(l);
        const itens = [];
        while (i < linhas.length && LINHA_LISTA.test(linhas[i])) {
          let item = linhas[i].replace(LINHA_LISTA, '');
          i++;
          while (i < linhas.length && /^\s{2,}\S/.test(linhas[i]) && !LINHA_LISTA.test(linhas[i])) { item += ' ' + linhas[i].trim(); i++; }
          itens.push(`<li>${emLinha(item)}</li>`);
        }
        saida.push(ordenada ? `<ol>${itens.join('')}</ol>` : `<ul>${itens.join('')}</ul>`); continue;
      }
      if (/^\s*\|.*\|\s*$/.test(l) && i + 1 < linhas.length && /^\s*\|?\s*:?-{3,}/.test(linhas[i + 1])) {
        const celulas = (s) => s.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        const cab = celulas(l);
        i += 2;
        const corpo = [];
        while (i < linhas.length && /^\s*\|.*\|\s*$/.test(linhas[i])) { corpo.push(celulas(linhas[i])); i++; }
        saida.push(`<div class="tabela-rolagem"><table><thead><tr>${cab.map((c) => `<th>${emLinha(c)}</th>`).join('')}</tr></thead><tbody>${corpo.map((r) => `<tr>${r.map((c) => `<td>${emLinha(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
        continue;
      }
      const par = [];
      while (i < linhas.length && !/^\s*$/.test(linhas[i]) && !(par.length && INICIO_BLOCO.test(linhas[i]))) { par.push(linhas[i]); i++; }
      let p = '';
      par.forEach((linha, k) => {
        const quebra = /( {2,}|\\)$/.test(linha);
        p += emLinha(linha.replace(/( {2,}|\\)$/, ''));
        if (k < par.length - 1) p += quebra ? '<br>' : ' ';
      });
      saida.push(`<p>${p}</p>`);
    }
    return cru(saida.join(''));
  }
  const PERMITIDAS = new Set(['P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'A', 'UL', 'OL', 'LI', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'IMG', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'HR', 'CODE', 'PRE', 'FIGURE', 'FIGCAPTION', 'SPAN', 'SUP', 'SUB', 'DEL', 'S', 'DIV']);
  const PERIGOSAS = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'LINK', 'META', 'SVG', 'MATH']);
  function sanear(fonteHtml) {
    const doc = new DOMParser().parseFromString(`<div>${fonteHtml}</div>`, 'text/html');
    const caixa = doc.body.firstElementChild;
    const limpar = (no) => {
      for (const filho of Array.from(no.childNodes)) {
        if (filho.nodeType === 1) {
          const tag = filho.tagName;
          if (PERIGOSAS.has(tag)) { filho.remove(); continue; }
          limpar(filho);
          if (!PERMITIDAS.has(tag)) { filho.replaceWith(...filho.childNodes); continue; }
          for (const at of Array.from(filho.attributes)) {
            const n = at.name.toLowerCase();
            const ok = (tag === 'A' && (n === 'href' || n === 'title')) ||
              (tag === 'IMG' && ['src', 'alt', 'title', 'width', 'height'].includes(n)) ||
              ((tag === 'TD' || tag === 'TH') && (n === 'colspan' || n === 'rowspan'));
            if (!ok) filho.removeAttribute(at.name);
          }
          if (tag === 'A') {
            const h = filho.getAttribute('href') || '';
            if (/^\s*(javascript|data|vbscript):/i.test(h)) filho.removeAttribute('href');
            else if (h) {
              filho.setAttribute('href', url(h));
              if (externo(h)) { filho.setAttribute('target', '_blank'); filho.setAttribute('rel', 'noopener'); }
            }
          }
          if (tag === 'IMG') {
            const src = filho.getAttribute('src') || '';
            if (/^\s*(javascript|vbscript):/i.test(src) || (/^\s*data:/i.test(src) && !/^\s*data:image\//i.test(src))) filho.remove();
            else { filho.setAttribute('src', url(src)); filho.setAttribute('loading', 'lazy'); }
          }
        } else if (filho.nodeType !== 3) {
          filho.remove();
        }
      }
    };
    limpar(caixa);
    return caixa.innerHTML;
  }

  /* ------------------------------------------------------------------------
     Dados
     ------------------------------------------------------------------------ */
  const ARQUIVOS = ['geral', 'programa', 'historia', 'linhas', 'coordenacao', 'docentes', 'discentes', 'egressos', 'posdoc', 'disciplinas', 'cronograma', 'selecao', 'documentos', 'direitos', 'avaliacao', 'impacto', 'noticias', 'galeria', 'paginas'];
  const memoria = new Map();
  class ErroDados extends Error {}
  function dados(nome) {
    if (PREVIA && window.__DADOS__) return Promise.resolve(window.__DADOS__[nome] || {});
    if (!memoria.has(nome)) {
      const pedido = fetch(`${RAIZ}dados/${nome}.json`, { cache: 'no-cache' })
        .then((r) => {
          if (!r.ok) throw new ErroDados(tr('O arquivo dados/{nome}.json não foi encontrado (erro {status}).', { nome, status: r.status }));
          return r.text();
        })
        .then((t) => {
          try { return JSON.parse(t); } catch (e) {
            throw new ErroDados(tr('O arquivo dados/{nome}.json tem um erro de formatação ({erro}). Se ele foi editado diretamente no GitHub, confira vírgulas, aspas e chaves.', { nome, erro: e.message }));
          }
        });
      pedido.catch(() => memoria.delete(nome));
      memoria.set(nome, pedido);
    }
    return memoria.get(nome);
  }
  const varios = (...nomes) => Promise.all(nomes.map(dados));
  const mapaLinhas = (linhas) => {
    const m = {};
    lista(linhas, 'linhas').forEach((l, k) => {
      const id = texto(l.id) || slug(l.nome_curto || l.nome);
      m[id] = { ...l, id, numero: l.numero || k + 1, curto: texto(L(l, 'nome_curto')) || texto(L(l, 'nome')) };
    });
    return m;
  };
  const ordenarNomes = (a, b) => normal(a.nome).localeCompare(normal(b.nome), 'pt-BR');
  const idPessoa = (prefixo, nome) => `${prefixo}-${slug(nome)}`;
  const slugNoticia = (n) => slug(n.titulo) || String(n.data || '');

  /* ------------------------------------------------------------------------
     Componentes
     ------------------------------------------------------------------------ */
  function cabecalho(titulo, lide, grupo, nota) {
    return html`<header class="pagina-cabeca"><div class="envelope">
      <nav class="trilha" aria-label="${tr('Você está em')}"><ol>
        <li><a href="${link('inicio')}">${tr('Início')}</a></li>
        ${grupo ? html`<li>${grupo}</li>` : ''}
        <li aria-current="page">${titulo}</li>
      </ol></nav>
      <h1 tabindex="-1">${titulo}</h1>
      ${lide ? html`<p class="lide">${lide}</p>` : ''}
      ${nota && IDIOMA !== 'pt' ? html`<p class="nota-idioma">${tr(nota)}</p>` : ''}
    </div></header>`;
  }
  function aviso(a) {
    if (!a || !a.mostrar || !texto(a.texto)) return '';
    const situacao = texto(a.situacao) || 'Informativo';
    return html`<p class="aviso aviso-${slug(situacao).replace(/-/g, '')}">
      <span class="aviso-sinal" aria-hidden="true"></span>
      <span class="aviso-corpo"><span class="so-leitor">${trv(situacao)}: </span><span${lg(a, 'texto')}>${L(a, 'texto')}</span>${texto(a.link) ? html` <a href="${url(a.link)}"${alvoExterno(a.link)}${lg(a, 'link_texto')}>${texto(L(a, 'link_texto')) || tr('Saiba mais')}</a>` : ''}</span>
    </p>`;
  }
  function blocoData(e) {
    if (e.aDefinir) return html`<div class="agenda-data"><span class="agenda-dia">–</span><span class="agenda-mes">${tr('a definir')}</span></div>`;
    return html`<div class="agenda-data">
      <span class="agenda-dia">${e.ini.getDate()}</span>
      <span class="agenda-mes">${MESES_C[IDIOMA][e.ini.getMonth()]} ${e.ini.getFullYear()}</span>
      ${e.fim ? html`<span class="agenda-ate">${e.semanal ? tr('semanal até {data}', { data: fCurta(e.fim) }) : tr('até {data}', { data: fCurta(e.fim) })}</span>` : ''}
    </div>`;
  }
  function infoEvento(e) {
    return html`<p class="agenda-info">
      ${texto(e.tipo) ? html`<span class="etiqueta ${classeTipo(e.tipo)}">${trv(e.tipo)}</span>` : ''}${quando(e)}${texto(e.detalhe) ? html`. ${trvT(e.detalhe)}` : ''}${texto(e.local) ? html`. ${emPt(e.local)}` : ''}
    </p>`;
  }
  function itemAgenda(e) {
    return html`<li>${blocoData(e)}<div>
      <p class="agenda-titulo"${sempreEmPt()}>${texto(e.link) ? html`<a href="${url(e.link)}"${alvoExterno(e.link)}>${e.titulo}</a>` : e.titulo}</p>
      ${infoEvento(e)}
    </div></li>`;
  }
  function espectro(linhas, docentes) {
    const ls = Object.values(mapaLinhas(linhas)).sort((a, b) => a.numero - b.numero);
    if (!ls.length) return '';
    const contagem = (id) => lista(docentes, 'docentes').filter((d) => comoLista(d.linhas).includes(id)).length;
    const ORDEM = { Permanente: 0, Colaborador: 1, Externo: 2 };
    /* Até cinco rostos por linha: permanentes primeiro, só quem tem foto. */
    const rostos = (id) => lista(docentes, 'docentes')
      .filter((d) => comoLista(d.linhas).includes(id) && texto(d.foto))
      .sort((a, b) => ((ORDEM[a.categoria] ?? 3) - (ORDEM[b.categoria] ?? 3)) || texto(a.nome).localeCompare(texto(b.nome), 'pt-BR'))
      .slice(0, 5);
    return html`<div class="espectro" data-polo-final="${tr('Clínica')}">
      <div class="espectro-eixo" aria-hidden="true"></div>
      <p class="espectro-polos" aria-hidden="true"><span>${tr('Laboratório')}</span><span>${tr('Clínica')}</span></p>
      <ul class="espectro-lista">
        ${ls.map((l) => html`<li>
          <span class="espectro-num">${tr('Linha {n}', { n: l.numero })}</span>
          <h3><a href="${link('linhas-de-pesquisa', null, 'linha-' + l.id)}"${lg(l, 'nome_curto')}>${l.curto}</a></h3>
          ${texto(L(l, 'resumo')) ? html`<p${lg(l, 'resumo')}>${L(l, 'resumo')}</p>` : ''}
          <a class="espectro-docentes" href="${link('docentes', { linha: l.id })}">${rostos(l.id).length ? html`<span class="rostos" aria-hidden="true">${rostos(l.id).map((d) => retrato(d.nome, d.foto, 'rosto'))}</span>` : ''}<span>${plural(contagem(l.id), tr('docente'), tr('docentes'))}</span></a>
        </li>`)}
      </ul>
    </div>`;
  }
  function blocoRedes(g) {
    const r = (g && g.redes) || {};
    const itens = REDES.filter(([k]) => texto(r[k]));
    if (!itens.length) return '';
    const perfil = (u, rede) => {
      const partes = texto(u).replace(/[?#].*$/, '').replace(/\/+$/, '').split('/');
      let ultimo = partes[partes.length - 1] || '';
      try { ultimo = decodeURIComponent(ultimo); } catch (e) { /* mantém */ }
      if (rede === 'linkedin') return tr('Página do programa');
      if (rede === 'facebook') return ultimo;
      return ultimo.startsWith('@') ? ultimo : '@' + ultimo;
    };
    return html`<div class="redes">${itens.map(([k, nome]) => html`<a href="${r[k]}" target="_blank" rel="noopener">${cru(ICONES[k])}<span><span class="redes-nome">${nome}</span><span class="redes-perfil">${perfil(r[k], k)}</span></span></a>`)}</div>`;
  }
  function campoBusca(id, rotulo, valor, dica) {
    return html`<div class="campo-busca"><label for="${id}">${rotulo}</label>${cru(ICONES.busca)}<input id="${id}" type="search" autocomplete="off" value="${valor || ''}" placeholder="${dica || ''}"></div>`;
  }
  function segmentos(id, rotulo, opcoes, atual) {
    return html`<fieldset class="filtro-grupo"><legend>${rotulo}</legend><div class="segmentos" data-filtro="${id}">
      ${opcoes.map(([v, t]) => html`<button type="button" data-valor="${v}" aria-pressed="${String(v === atual)}">${t}</button>`)}
    </div></fieldset>`;
  }
  function tipoArquivo(u) {
    const s = texto(u).toLowerCase();
    if (/\.pdf($|[?#])/.test(s)) return 'PDF';
    if (/\.(docx?|odt|rtf)($|[?#])/.test(s) || /docs\.google\.com\/document/.test(s)) return 'DOC';
    if (/\.(xlsx?|ods|csv)($|[?#])/.test(s) || /docs\.google\.com\/spreadsheets/.test(s)) return 'XLS';
    if (/\.(pptx?|odp)($|[?#])/.test(s) || /docs\.google\.com\/presentation/.test(s)) return 'PPT';
    if (/drive\.google\.com/.test(s)) return 'Drive';
    if (/\.(jpe?g|png|webp|gif)($|[?#])/.test(s)) return 'IMG';
    return 'Link';
  }
  function itemArquivo(item) {
    const alvo = texto(item.arquivo) || texto(item.link);
    if (!alvo || !texto(item.titulo)) return '';
    return html`<li><a href="${url(alvo)}"${alvoExterno(alvo)}>
      <span class="arquivo-tipo" aria-hidden="true">${tipoArquivo(alvo)}</span>
      <span class="arquivo-t"${lg(item, 'titulo')}>${L(item, 'titulo')}</span>
      ${texto(L(item, 'descricao')) ? html`<span class="arquivo-d"${lg(item, 'descricao')}>${L(item, 'descricao')}</span>` : html`<span class="arquivo-d"></span>`}
    </a></li>`;
  }
  const vazio = (msg) => html`<p class="vazio">${msg}</p>`;
  const PARTICULAS = /^(d[aeo]s?|e|d’|d')$/i;
  function iniciais(nome) {
    const partes = texto(nome).split(/\s+/).filter((p) => p && !PARTICULAS.test(p));
    if (!partes.length) return '';
    return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
  }
  function retrato(nome, foto, classe) {
    const ini = iniciais(nome);
    if (!texto(foto)) return html`<span class="${classe} retrato-iniciais" aria-hidden="true">${ini}</span>`;
    return html`<img class="${classe}" src="${url(foto)}" alt="" loading="lazy" decoding="async" data-iniciais="${ini}">`;
  }
  /* Foto que não carrega (endereço antigo, arquivo apagado) vira as iniciais da pessoa. */
  function cuidarDeRetratos(raiz) {
    $$('img[data-iniciais]', raiz).forEach((img) => {
      const trocar = () => {
        const s = D.createElement('span');
        s.className = img.className + ' retrato-iniciais';
        s.setAttribute('aria-hidden', 'true');
        s.textContent = img.dataset.iniciais;
        img.replaceWith(s);
      };
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) trocar();
      else img.addEventListener('error', trocar, { once: true });
    });
  }

  /* Casos de impacto e egressos em destaque: usados na página inicial e nas próprias páginas. */
  const idCaso = (c) => 'caso-' + slug(c.titulo);
  function cartaoCaso(c, mesmaPagina) {
    return html`<li data-dimensao="${slug(c.dimensao)}">
      <a class="caso-cartao" href="${mesmaPagina ? '#' + idCaso(c) : link('impacto', null, idCaso(c))}">
        ${texto(c.dimensao) ? html`<span class="etiqueta ${classeDimensao(c.dimensao)}">${trv(c.dimensao)}</span>` : ''}
        <span class="caso-cartao-t"${lg(c, 'titulo')}>${L(c, 'titulo')}</span>
        ${texto(L(c, 'resumo')) ? html`<span class="caso-cartao-d"${lg(c, 'resumo')}>${L(c, 'resumo')}</span>` : ''}
      </a>
    </li>`;
  }
  function cartaoEgresso(d) {
    const meta = [texto(d.nivel) ? trv(d.nivel) : '', +d.ano ? String(d.ano) : ''].filter(texto).join(', ');
    return html`<li><article class="destaque-egresso">
      ${retrato(d.nome, d.foto, 'destaque-foto')}
      <div>
        <h3 class="destaque-nome">${d.nome}</h3>
        ${meta ? html`<p class="destaque-meta">${meta}</p>` : ''}
        ${texto(L(d, 'atuacao')) ? html`<p class="destaque-atuacao"${lg(d, 'atuacao')}>${L(d, 'atuacao')}</p>` : ''}
        ${texto(L(d, 'texto')) ? html`<p class="destaque-texto"${lg(d, 'texto')}>${L(d, 'texto')}</p>` : ''}
        ${texto(d.lattes) ? html`<p class="destaque-links"><a href="${url(d.lattes)}" target="_blank" rel="noopener">${tr('Currículo Lattes')}</a></p>` : ''}
      </div>
    </article></li>`;
  }

  /* ------------------------------------------------------------------------
     Página inicial
     ------------------------------------------------------------------------ */
  const ATALHOS = [
    ['editais', N_('Quero me inscrever'), N_('Edital, materiais e datas da seleção')],
    ['docentes', N_('Encontrar um orientador'), N_('Docentes por linha de pesquisa, com e-mail e Lattes')],
    ['cronograma', N_('Ver o cronograma'), N_('Aulas, prazos, reuniões e seleção do ano')],
    ['disciplinas', N_('Consultar disciplinas'), N_('Carga horária, créditos e nível de cada uma')],
    ['documentos', N_('Normas e formulários'), N_('Regimentos, planejamento e autoavaliação')],
    ['contato', N_('Falar com a secretaria'), N_('E-mail, endereço e mapa')],
  ];
  async function pInicio() {
    const [g, crono, noticias, linhas, docentes, impacto, egressos] = await varios('geral', 'cronograma', 'noticias', 'linhas', 'docentes', 'impacto', 'egressos');
    const casos = lista(impacto, 'casos').filter((c) => texto(c.titulo) && c.destaque).slice(0, 3);
    const destaques = lista(egressos, 'destaques').filter((d) => texto(d.nome)).slice(0, 3);
    /* As faixas de fundo cinza alternam com as brancas, qualquer que seja a combinação de seções. */
    const redesNevoa = destaques.length > 0 || casos.length === 0;
    const proximas = eventosDe(crono).filter((e) => !e.aDefinir && termino(e) >= hoje()).sort((a, b) => a.ini - b.ini).slice(0, 5);
    const ns = lista(noticias, 'noticias').filter((n) => texto(n.titulo)).sort((a, b) => texto(b.data).localeCompare(texto(a.data))).slice(0, 3);
    const acoesHeroi = html`${aviso(g.aviso)}
          <div class="heroi-acoes">
            <a class="botao" href="${link('editais')}">${tr('Ver seleção e edital')}</a>
            <a class="botao botao-contorno" href="${link('o-programa')}">${tr('Conhecer o programa')}</a>
          </div>`;
    return html`
    <section class="heroi" aria-labelledby="heroi-titulo">
      <div class="envelope heroi-grade${texto(g.imagem_destaque) ? ' com-foto' : ''}">
        <div class="heroi-texto">
          <h1 id="heroi-titulo" class="heroi-titulo" tabindex="-1"${lg(g, 'nome_curto')}>${texto(L(g, 'nome_curto')) || tr('Neurologia e Neurociências')}</h1>
          ${texto(L(g, 'chamada')) ? html`<p class="heroi-chamada"${lg(g, 'chamada')}>${L(g, 'chamada')}</p>` : ''}
          ${texto(g.imagem_destaque) ? acoesHeroi : ''}
        </div>
        ${texto(g.imagem_destaque)
          ? html`<figure class="heroi-foto"><img src="${url(g.imagem_destaque)}" alt="${texto(L(g, 'imagem_destaque_descricao'))}"></figure>`
          : html`<div class="heroi-lado">${acoesHeroi}</div>`}
      </div>
      <div class="neuronios" aria-hidden="true"><canvas></canvas></div>
    </section>

    <section class="secao" aria-labelledby="t-procura">
      <div class="envelope">
        <div class="secao-cabeca"><h2 id="t-procura">${tr('O que você procura?')}</h2></div>
        <nav class="indice" aria-labelledby="t-procura">
          ${ATALHOS.map(([p, t, d]) => html`<a href="${link(p)}"><span class="indice-t">${tr(t)}</span><span class="indice-d">${tr(d)}</span></a>`)}
        </nav>
      </div>
    </section>

    <section class="secao secao-nevoa" aria-label="${tr('Agenda e notícias')}">
      <div class="envelope duas-colunas${ns.length ? '' : ' uma'}">
        <div>
          <div class="secao-cabeca"><h2>${tr('Próximas datas')}</h2><a class="ver-tudo" href="${link('cronograma')}">${tr('Cronograma completo')}</a></div>
          ${proximas.length
            ? html`<ul class="agenda">${proximas.map(itemAgenda)}</ul>`
            : vazio(cru(tr('<strong>Não há datas futuras no cronograma.</strong> As próximas datas de aulas, prazos e seleção aparecem aqui assim que forem publicadas.')))}
        </div>
        ${ns.length ? html`<div>
          <div class="secao-cabeca"><h2>${tr('Notícias')}</h2><a class="ver-tudo" href="${link('noticias')}">${tr('Todas as notícias')}</a></div>
          <ul class="noticias-lista">${ns.map((n) => {
            const d = data(n.data);
            return html`<li>${d ? html`<time class="noticia-data" datetime="${n.data}">${fData(d)}</time>` : ''}
              <a class="noticia-titulo" href="${link('noticias', { n: slugNoticia(n) })}"${sempreEmPt()}>${n.titulo}</a>
              ${texto(n.resumo) ? html`<p class="noticia-resumo"${sempreEmPt()}>${n.resumo}</p>` : ''}</li>`;
          })}</ul>
        </div>` : ''}
      </div>
    </section>

    <section class="secao" aria-labelledby="t-linhas">
      <div class="envelope">
        <div class="secao-cabeca">
          <div><h2 id="t-linhas">${tr('Linhas de pesquisa')}</h2><p>${tr('Do estudo de mecanismos no laboratório ao cuidado de pacientes no hospital.')}</p></div>
          <a class="ver-tudo" href="${link('linhas-de-pesquisa')}">${tr('Conhecer as linhas')}</a>
        </div>
        ${espectro(linhas, docentes)}
      </div>
    </section>

    ${casos.length ? html`<section class="secao secao-nevoa" aria-labelledby="t-impacto">
      <div class="envelope">
        <div class="secao-cabeca">
          <div><h2 id="t-impacto">${tr('Pesquisa que chega à sociedade')}</h2><p>${tr('Projetos em que a pesquisa do programa chega a pacientes, serviços de saúde, escolas e ao público.')}</p></div>
          <a class="ver-tudo" href="${link('impacto')}">${tr('Todos os casos')}</a>
        </div>
        <ul class="casos">${casos.map((c) => cartaoCaso(c, false))}</ul>
      </div>
    </section>` : ''}

    ${destaques.length ? html`<section class="secao" aria-labelledby="t-egressos-inicio">
      <div class="envelope">
        <div class="secao-cabeca">
          <div><h2 id="t-egressos-inicio">${tr('Onde estão nossos egressos')}</h2><p>${tr('Mestres e doutores formados pelo programa e o que fazem hoje.')}</p></div>
          <a class="ver-tudo" href="${link('egressos')}">${tr('Todos os egressos')}</a>
        </div>
        <ul class="destaques">${destaques.map(cartaoEgresso)}</ul>
      </div>
    </section>` : ''}

    ${blocoRedes(g) ? html`<section class="secao${redesNevoa ? ' secao-nevoa' : ''}" aria-labelledby="t-redes">
      <div class="envelope">
        <div class="secao-cabeca"><div><h2 id="t-redes">${tr('Acompanhe o programa')}</h2><p>${tr('Editais, defesas, eventos e episódios do podcast também saem nas redes.')}</p></div></div>
        ${blocoRedes(g)}
      </div>
    </section>` : ''}`;
  }

  /* ------------------------------------------------------------------------
     O programa
     ------------------------------------------------------------------------ */
  async function pPrograma() {
    const [p, linhas, docentes, discentes, egressos] = await varios('programa', 'linhas', 'docentes', 'discentes', 'egressos');
    const anos = lista(egressos, 'egressos').map((e) => +e.ano).filter(Boolean);
    const fatos = [
      texto(p.ano_inicio) ? [tr('Início do mestrado'), p.ano_inicio] : null,
      [tr('Docentes'), lista(docentes, 'docentes').length],
      [tr('Linhas de pesquisa'), lista(linhas, 'linhas').length],
      [tr('Alunos matriculados'), lista(discentes, 'discentes').length],
      anos.length ? [tr('Títulos concedidos desde {ano}', { ano: Math.min(...anos) }), anos.length] : null,
    ].filter((f) => f && f[1]);
    const objetivos = comoLista(L(p, 'objetivos')).filter((o) => texto(o));
    const temMissao = texto(L(p, 'missao')) || texto(L(p, 'valores'));
    const secoes = [
      ['apresentacao', tr('Apresentação'), true],
      ['missao', tr('Missão e valores'), temMissao],
      ['objetivos', tr('Objetivos'), objetivos.length],
      ['estrutura', tr('Onde a pesquisa acontece'), lista(p, 'estrutura').length],
      ['divulgacao', tr('Ciência fora da universidade'), lista(p, 'divulgacao').length],
      ['parcerias', tr('Parcerias'), lista(p, 'parcerias').length],
      ['impacto-e-avaliacao', tr('Impacto e autoavaliação'), true],
    ].filter((x) => x[2]);
    return html`${cabecalho(tr('O programa'), Lt(p, 'lide'), tr('Programa'))}
    <div class="envelope pagina-corpo com-indice">
      <nav class="indice-lateral" aria-label="${tr('Nesta página')}"><p>${tr('Nesta página')}</p><ul>
        ${secoes.map(([id, t]) => html`<li><a href="#${id}">${t}</a></li>`)}
      </ul></nav>
      <div>
        <section class="bloco" id="apresentacao" aria-labelledby="t-apresentacao">
          <h2 id="t-apresentacao">${tr('Apresentação')}</h2>
          <div class="texto"${lg(p, 'apresentacao')}>${md(L(p, 'apresentacao'))}</div>
          ${fatos.length ? html`<dl class="fatos">${fatos.map(([t, v]) => html`<div><dt>${t}</dt><dd>${v}</dd></div>`)}</dl>` : ''}
        </section>
        ${temMissao ? html`<section class="bloco" id="missao" aria-labelledby="t-missao">
          <h2 id="t-missao">${tr('Missão e valores')}</h2>
          ${texto(L(p, 'missao')) ? html`<p class="declaracao"${lg(p, 'missao')}>${L(p, 'missao')}</p>` : ''}
          <div class="texto"${lg(p, 'valores')}>${md(L(p, 'valores'))}</div>
        </section>` : ''}
        ${objetivos.length ? html`<section class="bloco" id="objetivos" aria-labelledby="t-objetivos">
          <h2 id="t-objetivos">${tr('Objetivos')}</h2>
          <ul class="lista-marcada"${lg(p, 'objetivos')}>${objetivos.map((o) => html`<li>${o}</li>`)}</ul>
        </section>` : ''}
        ${lista(p, 'estrutura').length ? html`<section class="bloco" id="estrutura" aria-labelledby="t-estrutura">
          <h2 id="t-estrutura">${tr('Onde a pesquisa acontece')}</h2>
          <div class="itens-definidos">${lista(p, 'estrutura').map((e) => html`<div><h3${lg(e, 'titulo')}>${L(e, 'titulo')}</h3><div${lg(e, 'texto')}>${md(L(e, 'texto'))}</div></div>`)}</div>
        </section>` : ''}
        ${lista(p, 'divulgacao').length ? html`<section class="bloco" id="divulgacao" aria-labelledby="t-divulgacao">
          <h2 id="t-divulgacao">${tr('Ciência fora da universidade')}</h2>
          <div class="itens-definidos">${lista(p, 'divulgacao').map((e) => html`<div><h3${lg(e, 'titulo')}>${L(e, 'titulo')}</h3><div><div${lg(e, 'texto')}>${md(L(e, 'texto'))}</div>${texto(e.link) ? html`<p><a href="${url(e.link)}"${alvoExterno(e.link)}${lg(e, 'link_texto')}>${texto(L(e, 'link_texto')) || tr('Saiba mais')}</a></p>` : ''}</div></div>`)}</div>
        </section>` : ''}
        ${lista(p, 'parcerias').length ? html`<section class="bloco" id="parcerias" aria-labelledby="t-parcerias">
          <h2 id="t-parcerias">${tr('Parcerias')}</h2>
          ${texto(L(p, 'parcerias_texto')) ? html`<div class="texto"${lg(p, 'parcerias_texto')}>${md(L(p, 'parcerias_texto'))}</div>` : ''}
          <div class="parcerias">${lista(p, 'parcerias').map((gr) => html`<div><h3${lg(gr, 'grupo')}>${L(gr, 'grupo')}</h3><ul${lg(gr, 'instituicoes')}>${comoLista(L(gr, 'instituicoes')).filter((x) => texto(x)).map((x) => html`<li>${x}</li>`)}</ul></div>`)}</div>
        </section>` : ''}
        <section class="bloco" id="impacto-e-avaliacao" aria-labelledby="t-impacto-avaliacao">
          <h2 id="t-impacto-avaliacao">${tr('Impacto e autoavaliação')}</h2>
          <nav class="indice indice-dois" aria-labelledby="t-impacto-avaliacao">
            ${['impacto', 'autoavaliacao'].map((pg) => html`<a href="${link(pg)}"><span class="indice-t">${tr(PAGINAS[pg].t)}</span><span class="indice-d">${tr(PAGINAS[pg].d)}</span></a>`)}
          </nav>
        </section>
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------------------
     História
     ------------------------------------------------------------------------ */
  /* Linha do tempo como um axônio mielinizado: cada marco é um nó de Ranvier. */
  function linhaDoTempo(marcos) {
    const ms = marcos.filter((m) => +m.ano).sort((a, b) => +a.ano - +b.ano);
    if (ms.length < 2) return '';
    const W = 1000, H = 236, y0 = 104, esq = 64, dir = 948;
    const min = +ms[0].ano - 2, max = +ms[ms.length - 1].ano + 2;
    const xa = (a) => esq + (a - min) / (max - min) * (dir - esq);
    const xs = ms.map((m) => xa(+m.ano));
    const nos = ms.map((m, k) => ({ x: xs[k], m, k }));
    const pontos = [esq, ...xs, dir];
    for (let k = 0; k < pontos.length - 1; k++) {
      const a = pontos[k], b = pontos[k + 1];
      const partes = Math.max(1, Math.round((b - a) / 76));
      for (let q = 1; q < partes; q++) nos.push({ x: a + (b - a) * q / partes });
    }
    nos.sort((a, b) => a.x - b.x);
    const limites = [esq, ...nos.map((n) => n.x), dir];
    const vao = 5;
    let mielina = '';
    for (let k = 0; k < limites.length - 1; k++) {
      const a = limites[k] + (k === 0 ? 0 : vao);
      const b = limites[k + 1] - (k === limites.length - 2 ? 0 : vao);
      if (b - a > 8) mielina += `<rect class="mielina" x="${a.toFixed(1)}" y="${y0 - 11}" width="${(b - a).toFixed(1)}" height="22" rx="11"/>`;
    }
    const decadas = [];
    for (let a = Math.ceil(min / 10) * 10; a <= max; a += 10) decadas.push(a);
    const rotulo = ms.map((m) => `${m.ano}: ${texto(L(m, 'titulo'))}`).join('; ');
    let ordem = 0;
    const marcosSvg = nos.filter((n) => n.m).map((n) => {
      const cima = !(ordem++ % 2);
      return `<a href="#${idMarco(n.m)}" aria-label="${esc(n.m.ano)}: ${esc(texto(L(n.m, 'titulo')))}">
        <circle class="alvo-no" cx="${n.x.toFixed(1)}" cy="${y0}" r="18"/>
        <line class="haste" x1="${n.x.toFixed(1)}" x2="${n.x.toFixed(1)}" y1="${cima ? y0 - 14 : y0 + 14}" y2="${cima ? y0 - 34 : y0 + 34}"/>
        <circle class="no" cx="${n.x.toFixed(1)}" cy="${y0}" r="5"/>
        <text class="ano" x="${n.x.toFixed(1)}" y="${cima ? y0 - 42 : y0 + 52}" text-anchor="middle">${esc(n.m.ano)}</text></a>`;
    }).join('');
    const sx = esq - 30;
    const corpo = `<g aria-hidden="true">
      <path class="dendrito" d="M${sx} ${y0 - 6} l-6 -26 M${sx - 3} ${y0 - 19} l-12 -8 M${sx - 6} ${y0 - 2} l-22 -10 M${sx - 6} ${y0 + 3} l-20 14 M${sx - 16} ${y0 + 10} l-4 12 M${sx + 2} ${y0 + 8} l2 22"/>
      <circle class="soma" cx="${sx}" cy="${y0}" r="10"/>
      <path class="axonio" d="M${sx + 9} ${y0} H${dir}"/>
      <path class="axonio" d="M${dir} ${y0} h16 M${dir + 16} ${y0} l14 -16 M${dir + 16} ${y0} l14 16 M${dir + 16} ${y0} h20"/>
      <circle class="botao-sinaptico" cx="${dir + 31}" cy="${y0 - 17}" r="3.4"/><circle class="botao-sinaptico" cx="${dir + 31}" cy="${y0 + 17}" r="3.4"/><circle class="botao-sinaptico" cx="${dir + 37}" cy="${y0}" r="3.4"/>
    </g>`;
    const paradas = [sx, ...nos.map((n) => +n.x.toFixed(1)), dir + 37];
    return `<figure class="linha-tempo"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(tr('Linha do tempo do programa.'))} ${esc(rotulo)}" data-paradas="${paradas.join(',')}">
      <line class="regua" x1="${esq}" x2="${dir}" y1="${H - 30}" y2="${H - 30}"/>
      ${decadas.map((a) => `<line class="regua" x1="${xa(a).toFixed(1)}" x2="${xa(a).toFixed(1)}" y1="${H - 34}" y2="${H - 26}"/><text class="decada" x="${xa(a).toFixed(1)}" y="${H - 8}" text-anchor="middle">${a}</text>`).join('')}
      ${corpo}
      <g aria-hidden="true">${mielina}</g>
      <circle class="impulso" cx="${sx}" cy="${y0}" r="7" aria-hidden="true"/>
      ${marcosSvg}
    </svg></figure>`;
  }
  /* O impulso salta de nó em nó (condução saltatória) quando a linha do tempo aparece. */
  function conducaoSaltatoria(main) {
    const svg = $('.linha-tempo svg', main);
    if (!svg || MOVIMENTO_REDUZIDO.matches || !('IntersectionObserver' in window)) return;
    const impulso = $('.impulso', svg);
    const paradas = (svg.dataset.paradas || '').split(',').map(Number).filter((n) => !isNaN(n));
    let i = paradas.length;
    const pular = () => {
      if (i >= paradas.length) { impulso.classList.remove('visivel'); return; }
      impulso.setAttribute('cx', paradas[i]);
      impulso.classList.add('visivel');
      i++;
      setTimeout(pular, 120);
    };
    const comecar = () => { if (i >= paradas.length) { i = 0; pular(); } };
    const obs = new IntersectionObserver((entradas) => {
      if (entradas.some((en) => en.isIntersecting)) { obs.disconnect(); setTimeout(comecar, 350); }
    }, { threshold: 0.5 });
    obs.observe(svg);
    svg.addEventListener('pointerenter', comecar);
  }
  const idMarco = (m) => `marco-${slug(m.ano)}-${slug(m.titulo)}`;
  async function pHistoria() {
    const h = await dados('historia');
    const marcos = lista(h, 'marcos').filter((m) => texto(m.ano) || texto(m.titulo));
    const ordenados = marcos.slice().sort((a, b) => (+a.ano || 0) - (+b.ano || 0));
    const coords = lista(h, 'coordenacoes');
    return html`${cabecalho(tr('História'), Lt(h, 'lide'), tr('Programa'))}
    <div class="envelope pagina-corpo">
      ${texto(L(h, 'introducao')) ? html`<div class="texto"${lg(h, 'introducao')}>${md(L(h, 'introducao'))}</div>` : ''}
      ${cru(linhaDoTempo(ordenados))}
      <ol class="marcos">${ordenados.map((m) => html`<li id="${idMarco(m)}">
        <div class="marco-ano">${m.ano}</div>
        <div><h2 class="marco-titulo"${lg(m, 'titulo')}>${L(m, 'titulo')}</h2><div class="texto"${lg(m, 'texto')}>${md(L(m, 'texto'))}</div></div>
      </li>`)}</ol>
      ${coords.length ? html`<section class="separado" aria-labelledby="t-coords">
        <h2 id="t-coords">${tr('Coordenações')}</h2>
        <div class="tabela-rolagem"><table class="tabela tabela-cartoes">
          <thead><tr><th scope="col">${tr('Período')}</th><th scope="col">${tr('Coordenação')}</th></tr></thead>
          <tbody>${coords.map((c) => html`<tr><td data-rotulo="${tr('Período')}" style="white-space:nowrap">${c.periodo}</td><td data-rotulo="${tr('Coordenação')}"><span${lg(c, 'nomes')}>${L(c, 'nomes')}</span></td></tr>`)}</tbody>
        </table></div>
      </section>` : ''}
    </div>`;
  }

  /* ------------------------------------------------------------------------
     Linhas de pesquisa
     ------------------------------------------------------------------------ */
  async function pLinhas() {
    const [linhas, docentes] = await varios('linhas', 'docentes');
    const ls = Object.values(mapaLinhas(linhas)).sort((a, b) => a.numero - b.numero);
    const ds = lista(docentes, 'docentes').slice().sort(ordenarNomes);
    return html`${cabecalho(tr('Linhas de pesquisa'), Lt(linhas, 'introducao'), tr('Programa'))}
    <div class="envelope pagina-corpo">
      <h2 class="so-leitor">${tr('Visão geral das linhas')}</h2>
      ${espectro(linhas, docentes)}
      ${ls.map((l) => {
        const membros = ds.filter((d) => comoLista(d.linhas).includes(l.id));
        return html`<section class="separado" id="linha-${l.id}" aria-labelledby="t-linha-${l.id}">
          <p class="espectro-num">${tr('Linha {n}', { n: l.numero })}</p>
          <h2 id="t-linha-${l.id}"${lg(l, 'nome')}>${L(l, 'nome')}</h2>
          <div class="texto"${lg(l, 'descricao')}>${md(L(l, 'descricao'))}</div>
          ${membros.length ? html`<h3>${tr('Docentes da linha')}</h3>
          <ul class="nomes">${membros.map((d) => html`<li><a href="${link('docentes', null, idPessoa('d', d.nome))}">${d.nome}</a><small>${trv(d.categoria)}</small></li>`)}</ul>
          <p style="margin-top:14px"><a href="${link('docentes', { linha: l.id })}">${tr('Ver e-mails e currículos dos docentes desta linha')}</a></p>` : ''}
        </section>`;
      })}
    </div>`;
  }

  /* ------------------------------------------------------------------------
     Seleção
     ------------------------------------------------------------------------ */
  async function pEditais() {
    const [s, crono, g] = await varios('selecao', 'cronograma', 'geral');
    const editais = lista(s, 'editais').filter((e) => texto(e.titulo));
    const atual = editais[0];
    const datas = eventosDe(crono).filter((e) => slug(e.tipo) === 'selecao' && !e.aDefinir).sort((a, b) => a.ini - b.ini);
    const futuras = datas.filter((e) => termino(e) >= hoje());
    const mostrar = futuras.length ? futuras : datas.slice(-4);
    const materiais = lista(s, 'materiais').filter((m) => texto(m.titulo));
    const taxa = s.taxa || {};
    const inscricao = s.inscricao || {};
    const email = g.contato && texto(g.contato.email);
    const classeSit = (sit) => ({ 'inscricoes-abertas': 'etiqueta-aberto', 'em-breve': 'etiqueta-embreve', 'em-andamento': 'etiqueta-selecao' }[slug(sit)] || '');
    const itemEdital = (e, descricao) => ({ titulo: L(e, 'titulo'), descricao, link: e.link, _local: !emPortugues(e, 'titulo') });
    const itemTaxa = () => ({ titulo: texto(L(taxa, 'titulo')) || tr('Taxa de inscrição (GRU)'), descricao: L(taxa, 'texto'), link: taxa.link, _local: !emPortugues(taxa, 'texto') });
    return html`${cabecalho(tr('Seleção'), Lt(s, 'introducao'))}
    <div class="envelope pagina-corpo">
      <section class="bloco" aria-label="${tr('Edital atual')}">
      ${atual ? html`<div class="edital-atual">
        <div>
          ${texto(atual.situacao) ? html`<span class="etiqueta ${classeSit(atual.situacao)}">${trv(atual.situacao)}</span>` : ''}
          <h2${lg(atual, 'titulo')}>${L(atual, 'titulo')}</h2>
          ${texto(L(atual, 'resumo')) ? html`<p${lg(atual, 'resumo')}>${L(atual, 'resumo')}</p>` : ''}
        </div>
        ${texto(atual.link) || texto(inscricao.link) ? html`<div class="edital-acoes">
          ${texto(atual.link) ? html`<a class="botao botao-contorno" href="${url(atual.link)}"${alvoExterno(atual.link)}>${tr('Abrir o edital')}</a>` : ''}
          ${texto(inscricao.link) ? html`<a class="botao" href="${url(inscricao.link)}"${alvoExterno(inscricao.link)}${lg(inscricao, 'botao')}>${texto(L(inscricao, 'botao')) || tr('Acessar formulário')}</a>` : ''}
        </div>` : ''}
      </div>` : vazio(tr('Nenhum edital publicado no momento. Acompanhe esta página e as redes sociais do programa.'))}
      ${g.aviso && g.aviso.mostrar && texto(g.aviso.texto) ? html`<div style="margin-top:16px">${aviso({ ...g.aviso, link: '' })}</div>` : ''}
      </section>

      <section class="bloco" aria-labelledby="t-datas">
        <div class="secao-cabeca"><h2 id="t-datas">${tr('Datas da seleção')}</h2><a class="ver-tudo" href="${link('cronograma', { tipo: 'selecao' })}">${tr('Ver no cronograma')}</a></div>
        ${mostrar.length ? html`${futuras.length ? '' : html`<p class="contagem">${tr('As datas abaixo são do último processo seletivo cadastrado.')}</p>`}<ul class="agenda">${mostrar.map(itemAgenda)}</ul>` : vazio(tr('As datas da próxima seleção ainda não foram publicadas.'))}
      </section>

      ${(materiais.length || texto(taxa.link)) ? html`<section class="bloco" aria-labelledby="t-materiais">
        <h2 id="t-materiais">${tr('Edital e materiais')}</h2>
        <ul class="arquivos">
          ${atual && texto(atual.link) ? itemArquivo(itemEdital(atual, tr('Texto completo do edital'))) : ''}
          ${materiais.map(itemArquivo)}
          ${texto(taxa.link) ? itemArquivo(itemTaxa()) : ''}
        </ul>
      </section>` : ''}

      ${lista(s, 'passos').length ? html`<section class="bloco" aria-labelledby="t-passos">
        <h2 id="t-passos">${tr('Passo a passo da inscrição')}</h2>
        <ol class="passos">${lista(s, 'passos').map((p) => html`<li><h3${lg(p, 'titulo')}>${L(p, 'titulo')}</h3><div class="texto"${lg(p, 'texto')}>${md(L(p, 'texto'))}</div></li>`)}</ol>
      </section>` : ''}

      ${lista(s, 'perguntas').length ? html`<section class="bloco perguntas" aria-labelledby="t-perguntas">
        <h2 id="t-perguntas">${tr('Perguntas frequentes')}</h2>
        ${lista(s, 'perguntas').map((q) => html`<details><summary${lg(q, 'pergunta')}>${L(q, 'pergunta')}</summary><div class="texto"${lg(q, 'resposta')}>${md(L(q, 'resposta'))}</div></details>`)}
      </section>` : ''}

      ${editais.length > 1 ? html`<section class="bloco" aria-labelledby="t-anteriores">
        <h2 id="t-anteriores">${tr('Editais anteriores')}</h2>
        <ul class="arquivos">${editais.slice(1).map((e) => itemArquivo(itemEdital(e, trv(e.situacao))))}</ul>
      </section>` : ''}

      ${email ? html`<section class="bloco" aria-labelledby="t-duvidas">
        <h2 id="t-duvidas">${tr('Ainda com dúvidas?')}</h2>
        <p>${tr('Escreva para a secretaria:')} <a href="mailto:${email}">${email}</a>.</p>
      </section>` : ''}
    </div>`;
  }

  /* ------------------------------------------------------------------------
     Cronograma
     ------------------------------------------------------------------------ */
  async function pCronograma(q) {
    const crono = await dados('cronograma');
    const evs = eventosDe(crono);
    const tipos = Array.from(new Set(evs.map((e) => texto(e.tipo)).filter(Boolean)));
    const tipoInicial = q.get('tipo') || 'todos';
    const comData = evs.filter((e) => !e.aDefinir).sort((a, b) => (a.ini - b.ini) || (termino(a) - termino(b)));
    const semData = evs.filter((e) => e.aDefinir);
    const h = hoje();
    const meses = new Map();
    comData.forEach((e) => {
      const chave = `${e.ini.getFullYear()}-${e.ini.getMonth()}`;
      if (!meses.has(chave)) meses.set(chave, { ano: e.ini.getFullYear(), mes: e.ini.getMonth(), evs: [] });
      meses.get(chave).evs.push(e);
    });
    const primeiroFuturo = comData.find((e) => termino(e) >= h);
    const algumFuturo = Boolean(primeiroFuturo);
    const marcaHoje = html`<li class="hoje" id="hoje">${tr('Hoje, {data}', { data: fData(h, true) })}</li>`;
    const itemEvento = (e) => html`<li class="evento${termino(e) < h ? ' passado' : ''}" id="e-${e.i}" data-tipo="${slug(e.tipo)}" data-futuro="${String(termino(e) >= h || e.aDefinir)}">
      ${blocoData(e)}
      <div>
        <p class="agenda-titulo"${sempreEmPt()}>${texto(e.link) ? html`<a href="${url(e.link)}"${alvoExterno(e.link)}>${e.titulo}</a>` : e.titulo}</p>
        ${infoEvento(e)}
      </div>
      ${e.aDefinir ? html`<div></div>` : html`<div class="evento-acoes">
        <a href="${linkGoogle(e)}" target="_blank" rel="noopener">${tr('Google Agenda')}</a>
        <button type="button" data-ics="${e.i}">${tr('Baixar .ics')}</button>
      </div>`}
    </li>`;
    const lide = texto(L(crono, 'introducao')) ? Lt(crono, 'introducao') : tr('Datas de aulas, prazos, reuniões e seleção. Adicione uma data ao Google Agenda ou baixe todas para o seu celular.');
    return html`${cabecalho(texto(crono.titulo) ? Lt(crono, 'titulo') : tr('Cronograma'), lide, tr('Ensino'), N_('Os nomes das atividades aparecem em português.'))}
    <div class="envelope pagina-corpo">
      <div class="filtros">
        ${segmentos('tipo', tr('Mostrar'), [['todos', tr('Tudo')], ...tipos.map((t) => [slug(t), trv(t)])], tipoInicial)}
        <label class="alternador"><input type="checkbox" id="so-futuras"${algumFuturo && q.get('futuras') === '1' ? cru(' checked') : ''}> ${tr('Só datas futuras')}</label>
        <button type="button" class="botao botao-contorno botao-pequeno" data-ics="todos">${tr('Baixar a agenda (.ics)')}</button>
      </div>
      <p class="contagem"><span aria-live="polite"></span>${comData.some((e) => termino(e) < h) ? html`<a href="#hoje">${tr('Ir para hoje')}</a>` : ''}</p>
      <div class="meses">
        ${Array.from(meses.values()).map((m) => html`<section class="mes" data-mes>
          <h2>${fMes(m.mes, m.ano)}</h2>
          <ul class="eventos">${m.evs.map((e) => html`${e === primeiroFuturo ? marcaHoje : ''}${itemEvento(e)}`)}</ul>
        </section>`)}
        ${!algumFuturo && comData.length ? html`<ul class="eventos">${marcaHoje}</ul>${vazio(tr('Não há datas futuras no cronograma. As próximas datas aparecem aqui assim que forem publicadas.'))}` : ''}
        ${semData.length ? html`<section class="mes" data-mes><h2>${tr('Datas a definir')}</h2><ul class="eventos">${semData.map(itemEvento)}</ul></section>` : ''}
        ${!evs.length ? vazio(tr('O cronograma ainda não foi publicado.')) : ''}
      </div>
      ${texto(L(crono, 'observacao')) ? html`<div class="texto nota"${lg(crono, 'observacao')}>${md(L(crono, 'observacao'))}</div>` : ''}
    </div>`;
  }
  function textoIcs(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function dobrar(linha) {
    const cod = new TextEncoder();
    if (cod.encode(linha).length <= 75) return linha;
    const partes = [];
    let atual = '';
    let limite = 75;
    for (const ch of linha) {
      if (cod.encode(atual + ch).length > limite) { partes.push(atual); atual = ch; limite = 74; } else atual += ch;
    }
    partes.push(atual);
    return partes.join('\r\n ');
  }
  function gerarIcs(evs, nomeAgenda) {
    const agora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PPG Neurologia e Neurociencias UFF//Cronograma//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', dobrar('X-WR-CALNAME:' + textoIcs(nomeAgenda))];
    evs.filter((e) => !e.aDefinir).forEach((e) => {
      const fimExclusivo = somarDias(e.semanal ? e.ini : (e.fim || e.ini), 1);
      linhas.push('BEGIN:VEVENT', `UID:${compacta(e.ini)}-${slug(e.titulo).slice(0, 40)}-${e.i}@ppg-neuro-uff`, `DTSTAMP:${agora}`, `DTSTART;VALUE=DATE:${compacta(e.ini)}`, `DTEND;VALUE=DATE:${compacta(fimExclusivo)}`);
      if (e.semanal) linhas.push(`RRULE:FREQ=WEEKLY;UNTIL=${compacta(e.fim)}`);
      linhas.push(dobrar('SUMMARY:' + textoIcs(e.titulo)));
      const desc = [e.tipo, e.detalhe, e.local].map(texto).filter(Boolean).join('. ');
      if (desc) linhas.push(dobrar('DESCRIPTION:' + textoIcs(desc)));
      linhas.push('END:VEVENT');
    });
    linhas.push('END:VCALENDAR');
    return linhas.join('\r\n') + '\r\n';
  }
  function linkGoogle(e) {
    const fimExclusivo = somarDias(e.semanal ? e.ini : (e.fim || e.ini), 1);
    const p = new URLSearchParams({
      action: 'TEMPLATE',
      text: e.titulo,
      dates: `${compacta(e.ini)}/${compacta(fimExclusivo)}`,
      details: [e.tipo, e.detalhe, e.local].map(texto).filter(Boolean).join('. '),
    });
    if (e.semanal) p.set('recur', `RRULE:FREQ=WEEKLY;UNTIL=${compacta(e.fim)}`);
    return 'https://calendar.google.com/calendar/render?' + p.toString();
  }
  function baixar(nome, conteudo, tipo) {
    const blob = new Blob([conteudo], { type: tipo });
    const a = D.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    D.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async function depoisCronograma(main) {
    const crono = await dados('cronograma');
    const evs = eventosDe(crono);
    const contagem = $('.contagem > span', main);
    const segs = $('[data-filtro="tipo"]', main);
    const soFuturas = $('#so-futuras', main);
    const aplicar = () => {
      const tipo = $('button[aria-pressed="true"]', segs)?.dataset.valor || 'todos';
      let n = 0;
      $$('.evento', main).forEach((li) => {
        const ok = (tipo === 'todos' || li.dataset.tipo === tipo) && (!soFuturas.checked || li.dataset.futuro === 'true');
        li.hidden = !ok;
        if (ok) n++;
      });
      $$('[data-mes]', main).forEach((s) => { s.hidden = !$$('.evento', s).some((li) => !li.hidden); });
      contagem.textContent = n ? `${plural(n, tr('data'), tr('datas'))} ${tipo === 'todos' && !soFuturas.checked ? tr('no cronograma') : tr('com esses filtros')}.` : tr('Nenhuma data com esses filtros.');
      guardarConsulta({ tipo: tipo === 'todos' ? '' : tipo, futuras: soFuturas.checked ? '1' : '' });
    };
    ligarSegmentos(segs, aplicar);
    soFuturas.addEventListener('change', aplicar);
    main.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-ics]');
      if (!b) return;
      const nome = texto(crono.titulo) || 'Cronograma';
      if (b.dataset.ics === 'todos') {
        const tipo = $('button[aria-pressed="true"]', segs)?.dataset.valor || 'todos';
        const escolhidos = evs.filter((e) => tipo === 'todos' || slug(e.tipo) === tipo);
        baixar(`${slug(nome) || 'cronograma'}.ics`, gerarIcs(escolhidos, `PPG Neurologia e Neurociências UFF – ${nome}`), 'text/calendar;charset=utf-8');
        avisar(tr('Agenda baixada. Abra o arquivo para importar as datas.'));
      } else {
        const e = evs.find((x) => String(x.i) === b.dataset.ics);
        if (e) { baixar(`${slug(e.titulo) || 'data'}.ics`, gerarIcs([e], 'PPG Neurologia e Neurociências UFF'), 'text/calendar;charset=utf-8'); avisar(tr('Arquivo .ics baixado.')); }
      }
    });
    aplicar();
  }

  /* ------------------------------------------------------------------------
     Pessoas
     ------------------------------------------------------------------------ */
  async function pCoordenacao() {
    const [c, g, docentes] = await varios('coordenacao', 'geral', 'docentes');
    const fotoDocente = new Map(lista(docentes, 'docentes').map((d) => [normal(d.nome), texto(d.foto)]));
    const membros = lista(c, 'membros').filter((m) => texto(m.nome));
    const contato = g.contato || {};
    return html`${cabecalho(tr('Coordenação e secretaria'), Lt(c, 'lide'), tr('Pessoas'))}
    <div class="envelope pagina-corpo">
      ${texto(L(c, 'texto')) ? html`<div class="texto"${lg(c, 'texto')} style="margin-bottom:28px">${md(L(c, 'texto'))}</div>` : ''}
      ${membros.length ? html`<ul class="membros">${membros.map((m) => html`<li>
        ${retrato(m.nome, texto(m.foto) || fotoDocente.get(normal(m.nome)), 'membro-foto')}
        <span class="membro-funcao">${trvT(m.funcao)}${texto(m.periodo) ? html`, ${m.periodo}` : ''}</span>
        <span class="membro-nome">${m.nome}</span>
        <p class="pessoa-acoes">
          ${texto(m.lattes) ? html`<a href="${url(m.lattes)}" target="_blank" rel="noopener">${tr('Currículo Lattes')}</a>` : ''}
          ${texto(m.email) ? html`<a href="mailto:${m.email}">${m.email}</a>` : ''}
        </p>
      </li>`)}</ul>` : ''}
      <section class="separado" aria-labelledby="t-secretaria">
        <h2 id="t-secretaria">${tr('Secretaria')}</h2>
        ${texto(contato.email) ? html`<p class="email-grande"><a href="mailto:${contato.email}">${contato.email}</a> <button type="button" class="copiar" data-copiar="${contato.email}" aria-label="${tr('Copiar o e-mail da secretaria')}">${cru(ICONES.copiar)}${tr('Copiar')}</button></p>` : ''}
        ${texto(contato.endereco) ? html`<address class="endereco">${contato.endereco}</address>` : ''}
        ${texto(L(contato, 'horario')) ? html`<p>${tr('Atendimento:')} <span${lg(contato, 'horario')}>${L(contato, 'horario')}</span></p>` : ''}
        ${texto(contato.telefone) ? html`<p>${tr('Telefone:')} <a href="tel:${texto(contato.telefone).replace(/[^\d+]/g, '')}">${contato.telefone}</a></p>` : ''}
        <p><a href="${link('historia', null, 't-coords')}">${tr('Coordenações anteriores')}</a></p>
      </section>
    </div>`;
  }

  async function pDocentes(q) {
    const [docentes, linhas] = await varios('docentes', 'linhas');
    const ml = mapaLinhas(linhas);
    const ds = lista(docentes, 'docentes').filter((d) => texto(d.nome)).sort(ordenarNomes);
    const CATS = [['permanente', N_('Permanentes'), N_('permanente'), N_('permanentes')], ['colaborador', N_('Colaboradores'), N_('colaborador'), N_('colaboradores')], ['externo', N_('Externos'), N_('externo'), N_('externos')]];
    const conta = (c) => ds.filter((d) => slug(d.categoria) === c).length;
    const outras = ds.filter((d) => !CATS.some(([c]) => c === slug(d.categoria)));
    const resumo = juntar(CATS.map(([c, , um, varios]) => conta(c) ? `${conta(c)} ${tr(conta(c) === 1 ? um : varios)}` : ''));
    const lide = texto(L(docentes, 'introducao')) ? Lt(docentes, 'introducao') : tr('São {n} docentes{resumo}. Filtre por linha de pesquisa para encontrar quem trabalha com o tema do seu projeto.', { n: ds.length, resumo: resumo ? ': ' + resumo : '' });
    const item = (d) => {
      const ls = comoLista(d.linhas).map((l) => ml[l] && ml[l].curto).filter(Boolean);
      const orcid = orcidUrl(d.orcid);
      return html`<li data-cat="${slug(d.categoria)}" data-linhas="${comoLista(d.linhas).join(' ')}" data-orientandos="${d.orientandos === true ? 'sim' : 'nao'}" data-busca="${normal(d.nome + ' ' + ls.join(' ') + ' ' + texto(d.area))}">
        <article class="pessoa com-foto" id="${idPessoa('d', d.nome)}">
          ${retrato(d.nome, d.foto, 'pessoa-foto')}
          <h3 class="pessoa-nome">${d.nome}</h3>
          ${d.orientandos === true ? html`<p class="pessoa-selo"><span class="etiqueta etiqueta-aberto">${tr('Recebe orientandos')}</span></p>` : ''}
          ${(ls.length || texto(d.area)) ? html`<p class="pessoa-meta">${ls.length ? html`<span>${ls.join(', ')}</span>` : ''}${ls.length && texto(d.area) ? html`<br>` : ''}${texto(d.area) ? html`<span${sempreEmPt()}>${d.area}</span>` : ''}</p>` : ''}
          <p class="pessoa-acoes">
            ${texto(d.lattes) ? html`<a href="${url(d.lattes)}" target="_blank" rel="noopener">${tr('Currículo Lattes')}</a>` : ''}
            ${orcid ? html`<a href="${orcid}" target="_blank" rel="noopener">ORCID</a>` : ''}
            ${texto(d.scholar) ? html`<a href="${url(d.scholar)}" target="_blank" rel="noopener">${tr('Google Acadêmico')}</a>` : ''}
            ${texto(d.email) ? html`<a href="mailto:${d.email}">${d.email}</a><button type="button" class="copiar" data-copiar="${d.email}" aria-label="${tr('Copiar o e-mail de {nome}', { nome: d.nome })}">${cru(ICONES.copiar)}<span class="rotulo-copiar">${tr('Copiar')}</span></button>` : ''}
          </p>
        </article>
      </li>`;
    };
    const grupos = [...CATS.map(([c, t]) => [c, tr(t), ds.filter((d) => slug(d.categoria) === c)]), ['outros', tr('Outros'), outras]].filter((gr) => gr[2].length);
    const linhaInicial = ml[q.get('linha')] ? q.get('linha') : 'todas';
    const catInicial = CATS.some(([c]) => c === q.get('categoria')) ? q.get('categoria') : 'todas';
    const temOrientandos = ds.some((d) => d.orientandos === true);
    return html`${cabecalho(tr('Docentes'), lide, tr('Pessoas'))}
    <div class="envelope pagina-corpo">
      <div class="filtros">
        ${campoBusca('busca-docentes', tr('Buscar por nome'), q.get('q'), tr('Ex.: Camila'))}
        ${segmentos('linha', tr('Linha de pesquisa'), [['todas', tr('Todas')], ...Object.values(ml).sort((a, b) => a.numero - b.numero).map((l) => [l.id, l.curto])], linhaInicial)}
        ${segmentos('categoria', tr('Categoria'), [['todas', tr('Todas')], ...CATS.filter(([c]) => conta(c)).map(([c, t]) => [c, tr(t)])], catInicial)}
        ${temOrientandos ? segmentos('orientandos', tr('Orientação'), [['todos', tr('Todos')], ['sim', tr('Recebe orientandos')]], q.get('orientandos') === 'sim' ? 'sim' : 'todos') : ''}
      </div>
      <p class="contagem" aria-live="polite"></p>
      ${grupos.map(([c, t, itens]) => html`<section class="grupo-pessoas" data-grupo="${c}">
        <h2>${t} <span>${itens.length}</span></h2>
        <ul class="pessoas">${itens.map(item)}</ul>
      </section>`)}
      ${!ds.length ? vazio(tr('A lista de docentes ainda não foi publicada.')) : ''}
    </div>`;
  }
  async function depoisDocentes(main, q) {
    const busca = $('#busca-docentes', main);
    const sLinha = $('[data-filtro="linha"]', main);
    const sCat = $('[data-filtro="categoria"]', main);
    const sOri = $('[data-filtro="orientandos"]', main);
    const contagem = $('.contagem', main);
    const aplicar = () => {
      const termos = normal(busca.value).split(/\s+/).filter(Boolean);
      const linha = $('button[aria-pressed="true"]', sLinha)?.dataset.valor || 'todas';
      const cat = $('button[aria-pressed="true"]', sCat)?.dataset.valor || 'todas';
      const ori = sOri ? ($('button[aria-pressed="true"]', sOri)?.dataset.valor || 'todos') : 'todos';
      let n = 0;
      $$('.pessoas > li', main).forEach((li) => {
        const ok = termos.every((t) => li.dataset.busca.includes(t)) &&
          (linha === 'todas' || li.dataset.linhas.split(' ').includes(linha)) &&
          (cat === 'todas' || li.dataset.cat === cat) &&
          (ori === 'todos' || li.dataset.orientandos === 'sim');
        li.hidden = !ok;
        if (ok) n++;
      });
      $$('.grupo-pessoas', main).forEach((s) => { s.hidden = !$$('.pessoas > li', s).some((li) => !li.hidden); });
      const filtrado = termos.length || linha !== 'todas' || cat !== 'todas' || ori !== 'todos';
      contagem.textContent = filtrado ? (n ? `${plural(n, tr('docente encontrado'), tr('docentes encontrados'))}.` : tr('Nenhum docente com esses filtros. Tente outra linha ou apague a busca.')) : '';
      guardarConsulta({ q: busca.value.trim(), linha: linha === 'todas' ? '' : linha, categoria: cat === 'todas' ? '' : cat, orientandos: ori === 'sim' ? 'sim' : '' });
    };
    busca.addEventListener('input', aplicar);
    ligarSegmentos(sLinha, aplicar);
    ligarSegmentos(sCat, aplicar);
    ligarSegmentos(sOri, aplicar);
    aplicar();
  }

  async function pDiscentes(q) {
    const disc = await dados('discentes');
    const ds = lista(disc, 'discentes').filter((d) => texto(d.nome)).sort(ordenarNomes);
    const niveis = [['Doutorado', N_('Doutorado')], ['Mestrado', N_('Mestrado')]];
    const outros = ds.filter((d) => !niveis.some(([n]) => n === d.nivel));
    const grupos = [...niveis.map(([n, t]) => [n, tr(t), ds.filter((d) => d.nivel === n)]), ['Outros', tr('Outros'), outros]].filter((gr) => gr[2].length);
    const parte = ([n, , itens]) => n === 'Doutorado' ? tr('{n} no doutorado', { n: itens.length }) : n === 'Mestrado' ? tr('{n} no mestrado', { n: itens.length }) : tr('{n} em outros níveis', { n: itens.length });
    const total = ds.length === 1 ? tr('1 aluno matriculado') : tr('{n} alunos matriculados', { n: ds.length });
    const lide = texto(L(disc, 'introducao')) ? Lt(disc, 'introducao') : `${total}: ${juntar(grupos.map(parte))}.`;
    return html`${cabecalho(tr('Discentes'), lide, tr('Pessoas'))}
    <div class="envelope pagina-corpo">
      <div class="filtros">${campoBusca('busca-discentes', tr('Buscar por nome'), q.get('q'), tr('Digite parte do nome'))}</div>
      <p class="contagem" aria-live="polite"></p>
      ${grupos.map(([, t, itens]) => html`<section class="grupo-pessoas">
        <h2>${t} <span>${itens.length}</span></h2>
        <ul class="nomes">${itens.map((d) => html`<li data-busca="${normal(d.nome + ' ' + texto(d.orientador))}" id="${idPessoa('a', d.nome)}">
          ${texto(d.lattes) ? html`<a href="${url(d.lattes)}" target="_blank" rel="noopener">${d.nome}</a>` : d.nome}
          ${(texto(d.orientador) || texto(d.ingresso)) ? html`<small>${texto(d.orientador) ? tr('Orientação: {nome}', { nome: d.orientador }) : ''}${texto(d.orientador) && texto(d.ingresso) ? '. ' : ''}${texto(d.ingresso) ? tr('Ingresso em {ano}', { ano: d.ingresso }) : ''}</small>` : ''}
        </li>`)}</ul>
      </section>`)}
      ${!ds.length ? vazio(tr('A lista de discentes ainda não foi publicada.')) : ''}
    </div>`;
  }
  function filtroDeNomes(main, idBusca) {
    const busca = $('#' + idBusca, main);
    const contagem = $('.contagem', main);
    const aplicar = () => {
      const termos = normal(busca.value).split(/\s+/).filter(Boolean);
      let n = 0;
      $$('[data-busca]', main).forEach((li) => {
        const ok = termos.every((t) => li.dataset.busca.includes(t));
        li.hidden = !ok;
        if (ok) n++;
      });
      $$('.grupo-pessoas', main).forEach((s) => { s.hidden = !$$('[data-busca]', s).some((li) => !li.hidden); });
      contagem.textContent = termos.length ? (n ? `${plural(n, tr('nome encontrado'), tr('nomes encontrados'))}.` : tr('Nenhum nome encontrado.')) : '';
      guardarConsulta({ q: busca.value.trim() });
    };
    busca.addEventListener('input', aplicar);
    aplicar();
  }

  /* Setores de atuação dos egressos, na ordem em que aparecem no painel. */
  const SETORES = [N_('Ensino superior e pesquisa'), N_('Doutorado ou pós-doutorado'), N_('Saúde pública (SUS)'), N_('Saúde privada'), N_('Gestão e políticas públicas'), N_('Empresas e inovação'), N_('Outro')];
  /* Destino dos titulados nos últimos cinco anos com defesa registrada (o recorte que a CAPES usa). */
  function ondeEstao(es) {
    const anos = es.map((e) => +e.ano).filter(Boolean);
    if (!anos.length) return '';
    const fim = Math.max(...anos), ini = fim - 4;
    const janela = es.filter((e) => +e.ano >= ini && +e.ano <= fim);
    const com = janela.filter((e) => texto(e.setor));
    if (!com.length) return '';
    const contas = new Map();
    com.forEach((e) => contas.set(e.setor, (contas.get(e.setor) || 0) + 1));
    const posicao = (s) => { const i = SETORES.indexOf(s); return i < 0 ? 99 : i; };
    const ordem = Array.from(contas.entries()).sort((a, b) => (b[1] - a[1]) || (posicao(a[0]) - posicao(b[0])));
    const maior = ordem[0][1];
    return html`<section class="bloco" id="onde-estao" aria-labelledby="t-onde">
      <h2 id="t-onde">${tr('Onde estão os egressos')}</h2>
      <p class="nota-barras">${tr('Titulados de {inicio} a {fim} com atuação informada: {n} de {total}.', { inicio: ini, fim, n: com.length, total: janela.length })}</p>
      <ul class="barras">${ordem.map(([setor, n]) => html`<li>
        <span class="barra-rotulo">${trvT(setor)}</span>
        <span class="barra-trilho" aria-hidden="true"><span class="barra" style="width:${(n / maior * 100).toFixed(1)}%"></span></span>
        <span class="barra-valor">${n} <small>(${Math.round(n / com.length * 100)}%)</small></span>
      </li>`)}</ul>
    </section>`;
  }
  /* Convite para o egresso contar onde atua: formulário do painel ou, sem ele, e-mail para a secretaria. */
  function chamadaEgressos(eg, g) {
    const form = texto(eg.formulario);
    const email = texto(g && g.contato && g.contato.email);
    let alvo = '';
    if (form) alvo = url(form);
    else if (email) {
      const corpo = [tr('Nome:'), tr('Nível e ano da defesa:'), tr('Onde trabalho hoje (cargo e instituição):'), tr('Cidade e país:'), tr('Currículo Lattes:'), '', tr('Autorizo a publicação dessas informações no site do programa (sim ou não):')].join('\n');
      alvo = `mailto:${email}?subject=${encodeURIComponent(tr('Atualização de dados de egresso'))}&body=${encodeURIComponent(corpo)}`;
    }
    if (!alvo) return '';
    return html`<aside class="chamada" aria-labelledby="t-chamada-egressos">
      <div>
        <h2 id="t-chamada-egressos">${tr('Fez mestrado ou doutorado no programa?')}</h2>
        <p>${tr('Conte onde você trabalha hoje. Com essas informações, o programa acompanha o que a formação permitiu e mostra isso a futuros alunos e à CAPES.')}</p>
      </div>
      <a class="botao" href="${alvo}"${form ? alvoExterno(form) : ''}>${form ? tr('Atualizar meus dados') : tr('Enviar meus dados por e-mail')}</a>
    </aside>`;
  }
  async function pEgressos(q) {
    const [eg, g] = await varios('egressos', 'geral');
    const es = lista(eg, 'egressos').filter((e) => texto(e.nome));
    const destaques = lista(eg, 'destaques').filter((d) => texto(d.nome));
    const anos = Array.from(new Set(es.map((e) => +e.ano).filter(Boolean))).sort((a, b) => b - a);
    const ordenados = es.slice().sort((a, b) => ((+b.ano || 0) - (+a.ano || 0)) || ordenarNomes(a, b));
    const titulos = es.length === 1 ? tr('1 título de mestre ou doutor concedido') : tr('{n} títulos de mestre e doutor concedidos', { n: es.length });
    const lide = texto(L(eg, 'introducao')) ? Lt(eg, 'introducao') : (anos.length ? `${titulos} ${tr('de {inicio} a {fim}.', { inicio: anos[anos.length - 1], fim: anos[0] })} ${tr('Quem fez mestrado e doutorado no programa aparece uma vez em cada nível.')}` : '');
    const comTrabalho = es.some((e) => texto(e.trabalho) || (texto(e.link) && texto(e.lattes)));
    const comAtuacao = es.some((e) => texto(e.atuacao) || texto(e.setor));
    const setores = Array.from(new Set(es.map((e) => texto(e.setor)).filter(Boolean)))
      .sort((a, b) => ((SETORES.indexOf(a) + 1 || 99) - (SETORES.indexOf(b) + 1 || 99)));
    const nomeLink = (e) => texto(e.lattes) ? url(e.lattes) : (!comTrabalho && texto(e.link) ? url(e.link) : '');
    const celulaTrabalho = (e) => {
      if (!texto(e.trabalho) && !texto(e.link)) return '';
      if (!texto(e.link)) return html`<span${sempreEmPt()}>${e.trabalho}</span>`;
      return texto(e.trabalho) ? html`<a href="${url(e.link)}"${alvoExterno(e.link)}${sempreEmPt()}>${e.trabalho}</a>` : html`<a href="${url(e.link)}"${alvoExterno(e.link)}>${tr('Ver o trabalho')}</a>`;
    };
    const celulaAtuacao = (e) => html`${texto(e.atuacao) ? html`<span${sempreEmPt()}>${e.atuacao}</span>` : ''}${(texto(e.setor) || texto(e.local)) ? html`<small class="atuacao-detalhe">${texto(e.setor) ? trvT(e.setor) : ''}${texto(e.setor) && texto(e.local) ? ', ' : ''}${texto(e.local) ? html`<span${sempreEmPt()}>${e.local}</span>` : ''}</small>` : ''}`;
    return html`${cabecalho(tr('Egressos'), lide, tr('Pessoas'))}
    <div class="envelope pagina-corpo">
      ${destaques.length ? html`<section class="bloco" id="destaques" aria-labelledby="t-destaques">
        <h2 id="t-destaques">${tr('Egressos em destaque')}</h2>
        <ul class="destaques">${destaques.map(cartaoEgresso)}</ul>
      </section>` : ''}
      ${ondeEstao(es)}
      ${chamadaEgressos(eg, g)}
      ${anos.length > 1 ? html`<figure class="grafico" id="grafico-egressos">
        <div class="grafico-cabeca">
          <h2>${tr('Titulados por ano')}</h2>
          <ul class="legenda"><li><i style="background:var(--serie-1)"></i>${trv('Mestrado')}</li><li><i style="background:var(--serie-2)"></i>${trv('Doutorado')}</li></ul>
        </div>
        <div class="grafico-area"><div class="dica" hidden></div></div>
        <details class="grafico-tabela"><summary>${tr('Ver os números em tabela')}</summary>
          <table class="tabela"><thead><tr><th scope="col">${tr('Ano')}</th><th scope="col" class="num">${trv('Mestrado')}</th><th scope="col" class="num">${trv('Doutorado')}</th><th scope="col" class="num">${tr('Total')}</th></tr></thead>
          <tbody>${anos.slice().sort((a, b) => a - b).map((a) => {
            const m = es.filter((e) => +e.ano === a && e.nivel !== 'Doutorado').length;
            const d = es.filter((e) => +e.ano === a && e.nivel === 'Doutorado').length;
            return html`<tr><td>${a}</td><td class="num">${m}</td><td class="num">${d}</td><td class="num">${m + d}</td></tr>`;
          })}</tbody></table>
        </details>
      </figure>` : ''}
      <div class="filtros">
        ${campoBusca('busca-egressos', tr('Buscar por nome'), q.get('q'), tr('Digite parte do nome'))}
        ${segmentos('nivel', tr('Nível'), [['todos', tr('Todos')], ['mestrado', trv('Mestrado')], ['doutorado', trv('Doutorado')]], ['mestrado', 'doutorado'].includes(q.get('nivel')) ? q.get('nivel') : 'todos')}
        <div class="campo-select"><label for="ano-egressos">${tr('Ano')}</label><select id="ano-egressos"><option value="">${tr('Todos os anos')}</option>${anos.map((a) => html`<option value="${a}"${String(a) === q.get('ano') ? cru(' selected') : ''}>${a}</option>`)}</select></div>
        ${setores.length ? html`<div class="campo-select"><label for="setor-egressos">${tr('Onde atua')}</label><select id="setor-egressos"><option value="">${tr('Todos os setores')}</option>${setores.map((st) => html`<option value="${slug(st)}"${slug(st) === q.get('setor') ? cru(' selected') : ''}>${trv(st)}</option>`)}</select></div>` : ''}
      </div>
      <p class="contagem" aria-live="polite"></p>
      <div class="tabela-rolagem"><table class="tabela tabela-cartoes">
        <caption class="so-leitor">${tr('Lista de egressos')}</caption>
        <thead><tr><th scope="col">${tr('Nome')}</th><th scope="col">${tr('Nível')}</th><th scope="col" class="num">${tr('Ano')}</th>${comTrabalho ? html`<th scope="col">${tr('Trabalho')}</th>` : ''}${comAtuacao ? html`<th scope="col">${tr('Onde atua hoje')}</th>` : ''}</tr></thead>
        <tbody>${ordenados.map((e) => html`<tr data-busca="${normal(e.nome + ' ' + texto(e.trabalho) + ' ' + texto(e.orientador) + ' ' + texto(e.atuacao) + ' ' + texto(e.local))}" data-nivel="${slug(e.nivel)}" data-ano="${e.ano}" data-setor="${slug(e.setor)}">
          <td data-rotulo="${tr('Nome')}">${nomeLink(e) ? html`<a href="${nomeLink(e)}"${alvoExterno(nomeLink(e))}>${e.nome}</a>` : e.nome}</td>
          <td data-rotulo="${tr('Nível')}">${trv(e.nivel)}</td>
          <td data-rotulo="${tr('Ano')}" class="num">${e.ano}</td>
          ${comTrabalho ? html`<td data-rotulo="${tr('Trabalho')}">${celulaTrabalho(e)}</td>` : ''}
          ${comAtuacao ? html`<td data-rotulo="${tr('Onde atua hoje')}">${celulaAtuacao(e)}</td>` : ''}
        </tr>`)}</tbody>
      </table></div>
      ${!es.length ? vazio(tr('A lista de egressos ainda não foi publicada.')) : ''}
    </div>`;
  }
  async function depoisEgressos(main) {
    const eg = await dados('egressos');
    const es = lista(eg, 'egressos').filter((e) => texto(e.nome));
    const busca = $('#busca-egressos', main);
    const sNivel = $('[data-filtro="nivel"]', main);
    const ano = $('#ano-egressos', main);
    const setor = $('#setor-egressos', main);
    const contagem = $('.filtros + .contagem', main);
    const aplicar = () => {
      const termos = normal(busca.value).split(/\s+/).filter(Boolean);
      const nivel = $('button[aria-pressed="true"]', sNivel)?.dataset.valor || 'todos';
      const st = setor ? setor.value : '';
      let n = 0;
      $$('tbody tr[data-busca]', main).forEach((linha) => {
        const ok = termos.every((t) => linha.dataset.busca.includes(t)) && (nivel === 'todos' || linha.dataset.nivel === nivel) &&
          (!ano.value || linha.dataset.ano === ano.value) && (!st || linha.dataset.setor === st);
        linha.hidden = !ok;
        if (ok) n++;
      });
      contagem.textContent = `${plural(n, tr('registro'), tr('registros'))}${termos.length || nivel !== 'todos' || ano.value || st ? ' ' + tr('com esses filtros') : ''}.`;
      guardarConsulta({ q: busca.value.trim(), nivel: nivel === 'todos' ? '' : nivel, ano: ano.value, setor: st });
    };
    busca.addEventListener('input', aplicar);
    ligarSegmentos(sNivel, aplicar);
    ano.addEventListener('change', aplicar);
    if (setor) setor.addEventListener('change', aplicar);
    aplicar();
    const fig = $('#grafico-egressos', main);
    if (fig) graficoEgressos(fig, es);
  }
  /* Gráfico de colunas empilhadas: titulados por ano (mestrado e doutorado). */
  function graficoEgressos(fig, es) {
    const area = $('.grafico-area', fig);
    const dica = $('.dica', area);
    const contas = new Map();
    es.forEach((e) => {
      const a = +e.ano;
      if (!a) return;
      const c = contas.get(a) || { m: 0, d: 0 };
      if (e.nivel === 'Doutorado') c.d++; else c.m++;
      contas.set(a, c);
    });
    const anos = Array.from(contas.keys());
    const ini = Math.min(...anos), fim = Math.max(...anos);
    const serie = [];
    for (let a = ini; a <= fim; a++) serie.push({ ano: a, ...(contas.get(a) || { m: 0, d: 0 }) });
    const maior = Math.max(...serie.map((s) => s.m + s.d), 1);
    const passo = maior > 24 ? 10 : 5;
    const teto = Math.ceil(maior / passo) * passo;
    const desenhar = () => {
      const W = Math.max(280, area.clientWidth);
      const H = 260, mE = 30, mD = 6, mT = 22, mB = 28;
      const larguraPlot = W - mE - mD, alturaPlot = H - mT - mB;
      const faixa = larguraPlot / serie.length;
      const barra = Math.min(24, faixa * 0.56);
      const y = (v) => mT + alturaPlot - (v / teto) * alturaPlot;
      const curto = W < 520;
      let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(tr('Titulados por ano, de {inicio} a {fim}', { inicio: ini, fim }))}">`;
      for (let v = 0; v <= teto; v += passo) {
        s += `<line class="linha-grade" x1="${mE}" x2="${W - mD}" y1="${y(v)}" y2="${y(v)}"/><g class="eixo"><text x="${mE - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text></g>`;
      }
      serie.forEach((p, k) => {
        const cx = mE + faixa * k + faixa / 2;
        const x = cx - barra / 2;
        const total = p.m + p.d;
        const hM = (p.m / teto) * alturaPlot, hD = (p.d / teto) * alturaPlot;
        const base = y(0);
        const rotulo = esc(tr('{ano}: {total} {titulos}, {m} de mestrado e {d} de doutorado', { ano: p.ano, total, titulos: total === 1 ? tr('título') : tr('títulos'), m: p.m, d: p.d }));
        s += `<g class="coluna" tabindex="0" role="img" aria-label="${rotulo}" data-k="${k}"><rect class="alvo" x="${mE + faixa * k}" y="${mT}" width="${faixa}" height="${alturaPlot}" fill="transparent"/>`;
        const r = 4;
        const caminho = (x0, yTopo, larg, alt, arredondar) => {
          if (alt <= 0) return '';
          const rr = arredondar ? Math.min(r, alt, larg / 2) : 0;
          return `M${x0} ${yTopo + alt}V${yTopo + rr}${rr ? `Q${x0} ${yTopo} ${x0 + rr} ${yTopo}` : ''}H${x0 + larg - rr}${rr ? `Q${x0 + larg} ${yTopo} ${x0 + larg} ${yTopo + rr}` : ''}V${yTopo + alt}Z`;
        };
        const vao = p.m && p.d ? 2 : 0;
        if (p.m) s += `<path d="${caminho(x, base - hM, barra, hM, !p.d)}" fill="var(--serie-1)"/>`;
        if (p.d) s += `<path d="${caminho(x, base - hM - hD, barra, Math.max(0, hD - vao), true)}" fill="var(--serie-2)"/>`;
        if (total) s += `<text class="rotulo-total" x="${cx}" y="${base - hM - hD - 6}" text-anchor="middle">${total}</text>`;
        s += `<g class="eixo"><text x="${cx}" y="${H - 8}" text-anchor="middle">${curto ? '’' + String(p.ano).slice(2) : p.ano}</text></g></g>`;
      });
      s += `<line x1="${mE}" x2="${W - mD}" y1="${y(0)}" y2="${y(0)}" stroke="var(--grade-forte)"/></svg>`;
      $$('svg', area).forEach((n) => n.remove());
      area.insertAdjacentHTML('afterbegin', s);
      const mostrar = (g, ev) => {
        const p = serie[+g.dataset.k];
        dica.replaceChildren();
        const t = D.createElement('span'); t.className = 'dica-titulo'; t.textContent = String(p.ano); dica.appendChild(t);
        [['var(--serie-1)', p.m, trv('Mestrado')], ['var(--serie-2)', p.d, trv('Doutorado')]].forEach(([cor, v, nome]) => {
          const l = D.createElement('span'); l.className = 'dica-linha';
          const i = D.createElement('i'); i.style.background = cor;
          const b = D.createElement('b'); b.textContent = String(v);
          l.append(i, b, D.createTextNode(nome));
          dica.appendChild(l);
        });
        const tot = D.createElement('span'); tot.className = 'dica-linha'; tot.textContent = tr('Total: {n}', { n: p.m + p.d }); dica.appendChild(tot);
        dica.hidden = false;
        const caixa = area.getBoundingClientRect();
        const alvo = g.getBoundingClientRect();
        let esquerda = alvo.left - caixa.left + alvo.width / 2 + 12;
        if (esquerda + 170 > caixa.width) esquerda = alvo.left - caixa.left + alvo.width / 2 - 170 - 12;
        dica.style.left = Math.max(0, esquerda) + 'px';
        dica.style.top = (ev && ev.clientY ? Math.max(0, ev.clientY - caixa.top - 40) : 30) + 'px';
      };
      $$('.coluna', area).forEach((g) => {
        g.addEventListener('pointermove', (ev) => mostrar(g, ev));
        g.addEventListener('focus', () => mostrar(g));
        g.addEventListener('pointerleave', () => { dica.hidden = true; });
        g.addEventListener('blur', () => { dica.hidden = true; });
      });
    };
    desenhar();
    let largura = area.clientWidth;
    new ResizeObserver(() => { if (Math.abs(area.clientWidth - largura) > 8) { largura = area.clientWidth; desenhar(); } }).observe(area);
  }

  async function pPosdoc() {
    const pd = await dados('posdoc');
    const ps = lista(pd, 'posdoc').filter((p) => texto(p.nome)).sort(ordenarNomes);
    const lide = texto(L(pd, 'introducao')) ? Lt(pd, 'introducao') : tr('Pesquisadores em estágio pós-doutoral no programa e seus supervisores.');
    return html`${cabecalho(tr('Pós-doutorado'), lide, tr('Pessoas'))}
    <div class="envelope pagina-corpo">
      <h2 class="so-leitor">${tr('Pesquisadores')}</h2>
      ${ps.length ? html`<ul class="pessoas">${ps.map((p) => html`<li><article class="pessoa com-foto" id="${idPessoa('p', p.nome)}">
        ${retrato(p.nome, p.foto, 'pessoa-foto')}
        <h3 class="pessoa-nome">${p.nome}</h3>
        <p class="pessoa-meta">${texto(p.supervisor) ? tr('Supervisão: {nome}', { nome: p.supervisor }) : ''}${texto(p.periodo) ? html`<br>${p.periodo}` : ''}${texto(p.projeto) ? html`<br>${tr('Projeto:')} ${emPt(p.projeto)}` : ''}</p>
        <p class="pessoa-acoes">${texto(p.lattes) ? html`<a href="${url(p.lattes)}" target="_blank" rel="noopener">${tr('Currículo Lattes')}</a>` : ''}${texto(p.email) ? html`<a href="mailto:${p.email}">${p.email}</a>` : ''}</p>
      </article></li>`)}</ul>` : vazio(tr('Nenhum pesquisador em pós-doutorado cadastrado no momento.'))}
    </div>`;
  }

  /* ------------------------------------------------------------------------
     Ensino
     ------------------------------------------------------------------------ */
  async function pDisciplinas(q) {
    const disc = await dados('disciplinas');
    const ds = lista(disc, 'disciplinas').filter((d) => texto(d.nome));
    const peso = (t) => (slug(t) === 'obrigatoria' ? 0 : 1);
    const ordenadas = ds.slice().sort((a, b) => (peso(a.tipo) - peso(b.tipo)) || normal(a.nome).localeCompare(normal(b.nome), 'pt-BR'));
    const niveis = (d) => comoLista(d.nivel);
    const creditoHoras = ds.filter((d) => +d.creditos && +d.carga_horaria).every((d) => +d.carga_horaria === +d.creditos * 15);
    const lide = texto(L(disc, 'introducao')) ? Lt(disc, 'introducao') : tr('Disciplinas do programa, com carga horária, créditos e nível. A oferta de cada semestre aparece no cronograma.');
    return html`${cabecalho(tr('Disciplinas'), lide, tr('Ensino'), N_('Os nomes e as ementas das disciplinas estão em português.'))}
    <div class="envelope pagina-corpo">
      <div class="filtros">
        ${campoBusca('busca-disciplinas', tr('Buscar disciplina'), q.get('q'), tr('Ex.: epidemiologia'))}
        ${segmentos('nivel', tr('Nível'), [['todos', tr('Todos')], ['mestrado', trv('Mestrado')], ['doutorado', trv('Doutorado')]], ['mestrado', 'doutorado'].includes(q.get('nivel')) ? q.get('nivel') : 'todos')}
        ${segmentos('tipo', tr('Tipo'), [['todos', tr('Todas')], ['obrigatoria', tr('Obrigatórias')], ['optativa', tr('Optativas')]], ['obrigatoria', 'optativa'].includes(q.get('tipo')) ? q.get('tipo') : 'todos')}
      </div>
      <p class="contagem" aria-live="polite"></p>
      <div class="tabela-rolagem"><table class="tabela tabela-cartoes">
        <caption class="so-leitor">${tr('Disciplinas do programa')}</caption>
        <thead><tr><th scope="col">${tr('Disciplina')}</th><th scope="col">${tr('Nível')}</th><th scope="col">${tr('Tipo')}</th><th scope="col" class="num">${tr('Carga horária')}</th><th scope="col" class="num">${tr('Créditos')}</th></tr></thead>
        <tbody>${ordenadas.map((d) => html`<tr data-busca="${normal(d.nome + ' ' + texto(d.codigo) + ' ' + texto(d.ementa) + ' ' + texto(d.responsaveis))}" data-nivel="${niveis(d).map(slug).join(' ')}" data-tipo="${slug(d.tipo)}">
          <td data-rotulo="${tr('Disciplina')}"><span class="disc-nome"${sempreEmPt()}>${d.nome}</span>${texto(d.codigo) ? html` <small>(${d.codigo})</small>` : ''}
            ${texto(d.responsaveis) ? html`<br><small>${d.responsaveis}</small>` : ''}
            ${texto(d.ementa) ? html`<details class="disc-ementa"><summary>${tr('Ementa')}</summary><div class="texto"${sempreEmPt()}>${md(d.ementa)}</div></details>` : ''}</td>
          <td data-rotulo="${tr('Nível')}">${juntar(niveis(d).map(trv))}</td>
          <td data-rotulo="${tr('Tipo')}">${trvT(d.tipo)}</td>
          <td data-rotulo="${tr('Carga horária')}" class="num">${+d.carga_horaria ? `${d.carga_horaria} h` : '–'}</td>
          <td data-rotulo="${tr('Créditos')}" class="num">${+d.creditos || '–'}</td>
        </tr>`)}</tbody>
      </table></div>
      ${creditoHoras && ds.length ? html`<p class="nota">${tr('Cada crédito corresponde a 15 horas.')}</p>` : ''}
      ${!ds.length ? vazio(tr('A lista de disciplinas ainda não foi publicada.')) : ''}
    </div>`;
  }
  async function depoisDisciplinas(main) {
    const busca = $('#busca-disciplinas', main);
    const sNivel = $('[data-filtro="nivel"]', main);
    const sTipo = $('[data-filtro="tipo"]', main);
    const contagem = $('.contagem', main);
    const aplicar = () => {
      const termos = normal(busca.value).split(/\s+/).filter(Boolean);
      const nivel = $('button[aria-pressed="true"]', sNivel)?.dataset.valor || 'todos';
      const tipo = $('button[aria-pressed="true"]', sTipo)?.dataset.valor || 'todos';
      let n = 0;
      $$('tbody tr', main).forEach((tr) => {
        const ok = termos.every((t) => tr.dataset.busca.includes(t)) && (nivel === 'todos' || tr.dataset.nivel.split(' ').includes(nivel)) && (tipo === 'todos' || tr.dataset.tipo === tipo);
        tr.hidden = !ok;
        if (ok) n++;
      });
      contagem.textContent = `${plural(n, tr('disciplina'), tr('disciplinas'))}${termos.length || nivel !== 'todos' || tipo !== 'todos' ? ' ' + tr('com esses filtros') : ''}.`;
      guardarConsulta({ q: busca.value.trim(), nivel: nivel === 'todos' ? '' : nivel, tipo: tipo === 'todos' ? '' : tipo });
    };
    busca.addEventListener('input', aplicar);
    ligarSegmentos(sNivel, aplicar);
    ligarSegmentos(sTipo, aplicar);
    aplicar();
  }

  async function pDireitos(q) {
    const d = await dados('direitos');
    const abas = [['discentes', N_('Discentes'), lista(d, 'discentes')], ['docentes', N_('Docentes'), lista(d, 'docentes')]].filter((a) => a[2].length);
    const inicial = abas.some(([id]) => id === q.get('aba')) ? q.get('aba') : (abas[0] && abas[0][0]);
    return html`${cabecalho(tr('Direitos e deveres'), Lt(d, 'introducao'), tr('Ensino'), N_('O conteúdo desta página está disponível só em português.'))}
    <div class="envelope pagina-corpo">
      ${abas.length > 1 ? html`<div class="abas" role="tablist" aria-label="${tr('Cartilhas')}">${abas.map(([id, t]) => html`<button type="button" role="tab" id="aba-${id}" aria-controls="painel-${id}" aria-selected="${String(id === inicial)}" tabindex="${id === inicial ? '0' : '-1'}">${tr(t)}</button>`)}</div>` : ''}
      ${abas.map(([id, t, secoes]) => html`<section id="painel-${id}" role="tabpanel" aria-labelledby="aba-${id}"${id === inicial ? '' : cru(' hidden')}>
        <h2 class="so-leitor">${tr('Cartilha de direitos e deveres: {grupo}', { grupo: tr(t).toLowerCase() })}</h2>
        <ol class="secoes-numeradas"${sempreEmPt()}>${secoes.map((x) => html`<li><h3>${x.titulo}</h3><ul class="lista-marcada">${comoLista(x.itens).filter((i) => texto(i)).map((i) => html`<li>${cru(emLinha(i))}</li>`)}</ul></li>`)}</ol>
      </section>`)}
      ${texto(L(d, 'observacao')) ? html`<div class="texto nota"${lg(d, 'observacao')}>${md(L(d, 'observacao'))}</div>` : ''}
    </div>`;
  }
  function depoisDireitos(main) {
    const botoes = $$('[role="tab"]', main);
    const ativar = (b, foco) => {
      botoes.forEach((x) => {
        const sel = x === b;
        x.setAttribute('aria-selected', String(sel));
        x.tabIndex = sel ? 0 : -1;
        $('#' + x.getAttribute('aria-controls'), main).hidden = !sel;
      });
      if (foco) b.focus();
      guardarConsulta({ aba: b.id.replace('aba-', '') });
    };
    botoes.forEach((b, k) => {
      b.addEventListener('click', () => ativar(b));
      b.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
          ev.preventDefault();
          ativar(botoes[(k + (ev.key === 'ArrowRight' ? 1 : -1) + botoes.length) % botoes.length], true);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Documentos, notícias, galeria, contato e páginas extras
     ------------------------------------------------------------------------ */
  async function pDocumentos() {
    const [docs, s] = await varios('documentos', 'selecao');
    const grupos = lista(docs, 'grupos').filter((gr) => lista(gr, 'itens').length);
    const editais = lista(s, 'editais').filter((e) => texto(e.titulo) && texto(e.link));
    const selecao = [...editais.map((e) => ({ titulo: L(e, 'titulo'), descricao: trv(e.situacao), link: e.link, _local: !emPortugues(e, 'titulo') })), ...lista(s, 'materiais')];
    if (s.taxa && texto(s.taxa.link)) selecao.push({ titulo: texto(L(s.taxa, 'titulo')) || tr('Taxa de inscrição (GRU)'), descricao: L(s.taxa, 'texto'), link: s.taxa.link, _local: !emPortugues(s.taxa, 'texto') });
    return html`${cabecalho(tr('Normas e formulários'), Lt(docs, 'introducao'), '', N_('Os documentos estão em português.'))}
    <div class="envelope pagina-corpo">
      ${grupos.map((gr) => html`<section class="bloco" aria-labelledby="g-${slug(gr.titulo)}">
        <h2 id="g-${slug(gr.titulo)}"${lg(gr, 'titulo')}>${L(gr, 'titulo')}</h2>
        ${texto(L(gr, 'descricao')) ? html`<p class="contagem"${lg(gr, 'descricao')}>${L(gr, 'descricao')}</p>` : ''}
        <ul class="arquivos">${lista(gr, 'itens').map(itemArquivo)}</ul>
      </section>`)}
      ${selecao.length ? html`<section class="bloco" aria-labelledby="g-selecao">
        <h2 id="g-selecao">${tr('Seleção')}</h2>
        <p class="contagem">${cru(tr('Estes arquivos também estão na página <a href="{link}">Seleção</a>.', { link: esc(link('editais')) }))}</p>
        <ul class="arquivos">${selecao.map(itemArquivo)}</ul>
      </section>` : ''}
      <section class="bloco" aria-labelledby="g-direitos">
        <h2 id="g-direitos">${tr('Direitos e deveres')}</h2>
        <ul class="arquivos">${itemArquivo({ titulo: tr('Cartilhas de direitos e deveres de discentes e docentes'), descricao: tr('Resumo das regras do Regimento Interno'), link: '/direitos-e-deveres/', _local: true })}</ul>
      </section>
    </div>`;
  }

  /* ------------------------------------------------------------------------
     Impacto na sociedade
     ------------------------------------------------------------------------ */
  function artigoCaso(c) {
    const ev = lista(c, 'evidencias').filter((e) => texto(e.titulo) && texto(e.link));
    const andamento = slug(c.situacao) === 'em-andamento';
    const partes = [
      [tr('Por que importa'), 'porque'],
      [tr('O que o programa faz'), 'acao'],
      [andamento ? tr('Resultados esperados') : tr('Resultados'), 'efeitos'],
    ].filter(([, k]) => texto(L(c, k)));
    const meta = [
      texto(c.dimensao) ? html`<span class="etiqueta ${classeDimensao(c.dimensao)}">${trv(c.dimensao)}</span>` : '',
      texto(c.situacao) ? html`<span>${trv(c.situacao)}</span>` : '',
      texto(c.desde) ? html`<span>${tr('Desde {ano}', { ano: c.desde })}</span>` : '',
    ].filter(Boolean);
    return html`<article class="bloco caso" id="${idCaso(c)}" data-dimensao="${slug(c.dimensao)}" aria-labelledby="${idCaso(c)}-t">
      <header class="caso-cabeca">
        ${meta.length ? html`<p class="caso-meta">${meta}</p>` : ''}
        <h2 id="${idCaso(c)}-t"${lg(c, 'titulo')}>${L(c, 'titulo')}</h2>
        ${texto(L(c, 'resumo')) ? html`<p class="caso-resumo"${lg(c, 'resumo')}>${L(c, 'resumo')}</p>` : ''}
      </header>
      ${texto(c.imagem) ? html`<figure class="caso-imagem"><img src="${url(c.imagem)}" alt="${texto(L(c, 'imagem_descricao'))}" loading="lazy"></figure>` : ''}
      <div class="itens-definidos">
        ${partes.map(([t, k]) => html`<div><h3>${t}</h3><div${lg(c, k)}>${md(L(c, k))}</div></div>`)}
        ${texto(L(c, 'equipe')) ? html`<div><h3>${tr('Equipe')}</h3><p${lg(c, 'equipe')}>${L(c, 'equipe')}</p></div>` : ''}
        ${texto(L(c, 'parceiros')) ? html`<div><h3>${tr('Parceiros')}</h3><p${lg(c, 'parceiros')}>${L(c, 'parceiros')}</p></div>` : ''}
        ${ev.length ? html`<div><h3>${tr('Publicações e links')}</h3><ul class="links-evidencia">${ev.map((e) => html`<li><a href="${url(e.link)}"${alvoExterno(e.link)}${lg(e, 'titulo')}>${L(e, 'titulo')}</a></li>`)}</ul></div>` : ''}
      </div>
    </article>`;
  }
  async function pImpacto(q) {
    const im = await dados('impacto');
    const casos = lista(im, 'casos').filter((c) => texto(c.titulo));
    const produtos = lista(im, 'produtos').filter((p) => texto(p.titulo)).sort((a, b) => (+b.ano || 0) - (+a.ano || 0));
    const areas = [];
    casos.forEach((c) => { const d = texto(c.dimensao); if (d && !areas.includes(d)) areas.push(d); });
    const areaInicial = areas.some((d) => slug(d) === q.get('area')) ? q.get('area') : 'todas';
    return html`${cabecalho(tr('Impacto na sociedade'), Lt(im, 'lide'), tr('Programa'), N_('Os artigos e documentos citados estão no idioma original.'))}
    <div class="envelope pagina-corpo">
      ${texto(L(im, 'introducao')) ? html`<div class="texto texto-abertura"${lg(im, 'introducao')}>${md(L(im, 'introducao'))}</div>` : ''}
      ${casos.length ? html`
        ${areas.length > 1 ? html`<div class="filtros">${segmentos('area', tr('Área do impacto'), [['todas', tr('Todas')], ...areas.map((d) => [slug(d), trv(d)])], areaInicial)}</div>` : ''}
        <p class="contagem" aria-live="polite"></p>
        <ul class="casos" aria-label="${tr('Casos de impacto')}">${casos.map((c) => cartaoCaso(c, true))}</ul>
        <div class="casos-detalhe">${casos.map(artigoCaso)}</div>` : vazio(tr('Os casos de impacto do programa ainda não foram publicados.'))}
      ${produtos.length ? html`<section class="bloco separado" id="producao" aria-labelledby="t-producao">
        <h2 id="t-producao">${tr('Produção em destaque')}</h2>
        <ul class="producao">${produtos.map((p) => html`<li>
          <p class="producao-meta">${texto(p.tipo) ? html`<span class="etiqueta">${trv(p.tipo)}</span>` : ''}${+p.ano ? html`<span>${p.ano}</span>` : ''}${p.com_discentes === true ? html`<span class="etiqueta etiqueta-aberto">${tr('Com discentes ou egressos')}</span>` : ''}</p>
          <p class="producao-t">${texto(p.link) ? html`<a href="${url(p.link)}"${alvoExterno(p.link)}>${p.titulo}</a>` : p.titulo}</p>
          ${texto(p.autores) ? html`<p class="producao-autores">${p.autores}</p>` : ''}
          ${texto(L(p, 'comentario')) ? html`<p class="producao-comentario"${lg(p, 'comentario')}>${L(p, 'comentario')}</p>` : ''}
        </li>`)}</ul>
      </section>` : ''}
    </div>`;
  }
  function depoisImpacto(main) {
    const seg = $('[data-filtro="area"]', main);
    const contagem = $('.contagem', main);
    if (!seg) return;
    const aplicar = () => {
      const area = $('button[aria-pressed="true"]', seg)?.dataset.valor || 'todas';
      let n = 0;
      $$('.casos > li[data-dimensao], .caso[data-dimensao]', main).forEach((el) => {
        const ok = area === 'todas' || el.dataset.dimensao === area;
        el.hidden = !ok;
        if (ok && el.tagName === 'LI') n++;
      });
      contagem.textContent = area === 'todas' ? '' : `${plural(n, tr('caso nesta área'), tr('casos nesta área'))}.`;
      guardarConsulta({ area: area === 'todas' ? '' : area });
    };
    ligarSegmentos(seg, aplicar);
    aplicar();
  }

  /* ------------------------------------------------------------------------
     Autoavaliação e planejamento
     ------------------------------------------------------------------------ */
  async function pAutoavaliacao() {
    const a = await dados('avaliacao');
    const etapas = lista(a, 'etapas').filter((e) => texto(e.titulo));
    const comissao = lista(a, 'comissao').filter((m) => texto(m.nome));
    const ciclos = lista(a, 'ciclos').filter((c) => texto(c.periodo));
    const plan = (a && a.planejamento) || {};
    const docPlan = texto(plan.arquivo) || texto(plan.link);
    const metas = lista(a, 'metas').filter((m) => texto(m.ano));
    const refs = lista(a, 'referencias').filter((r) => texto(r.titulo) && texto(r.link));
    const todas = metas.flatMap((m) => lista(m, 'itens').filter((i) => texto(i.titulo)));
    const conta = (v) => todas.filter((i) => slug(i.situacao) === v).length;
    const comSituacao = todas.filter((i) => texto(i.situacao)).length;
    const anoAtual = new Date().getFullYear();
    const secoes = [
      ['como-funciona', tr('Como funciona'), texto(L(a, 'processo')) || etapas.length],
      ['participantes', tr('Quem participa'), texto(L(a, 'participantes')) || comissao.length],
      ['rodadas', tr('Resultados das rodadas'), ciclos.length],
      ['planejamento', tr('Planejamento estratégico'), metas.length || docPlan],
      ['documentos', tr('Documentos e referências'), refs.length],
    ].filter((x) => x[2]);
    const partes = [
      ['concluida', N_('concluída'), N_('concluídas'), 'etiqueta-evento'],
      ['em-andamento', N_('em andamento'), N_('em andamento'), 'etiqueta-selecao'],
      ['prevista', N_('prevista'), N_('previstas'), ''],
    ].map(([v, um, varios, cl]) => [v, conta(v), tr(conta(v) === 1 ? um : varios), cl]).filter((x) => x[1]);
    if (comSituacao && todas.length > comSituacao) partes.push(['sem', todas.length - comSituacao, tr('sem informação'), '']);
    return html`${cabecalho(tr('Autoavaliação e planejamento'), Lt(a, 'lide'), tr('Programa'), N_('Os documentos citados nesta página estão em português.'))}
    <div class="envelope pagina-corpo com-indice">
      <nav class="indice-lateral" aria-label="${tr('Nesta página')}"><p>${tr('Nesta página')}</p><ul>
        ${secoes.map(([id, t]) => html`<li><a href="#${id}">${t}</a></li>`)}
      </ul></nav>
      <div>
        ${(texto(L(a, 'processo')) || etapas.length) ? html`<section class="bloco" id="como-funciona" aria-labelledby="t-como-funciona">
          <h2 id="t-como-funciona">${tr('Como funciona')}</h2>
          ${texto(L(a, 'processo')) ? html`<div class="texto"${lg(a, 'processo')}>${md(L(a, 'processo'))}</div>` : ''}
          ${etapas.length ? html`<ol class="ciclo" aria-label="${tr('Etapas do ciclo de autoavaliação')}">${etapas.map((e) => html`<li>
            <h3${lg(e, 'titulo')}>${L(e, 'titulo')}</h3>
            ${texto(L(e, 'texto')) ? html`<p${lg(e, 'texto')}>${L(e, 'texto')}</p>` : ''}
          </li>`)}</ol>
          <p class="ciclo-volta">${tr('Depois da revisão, o ciclo recomeça na rodada seguinte.')}</p>` : ''}
        </section>` : ''}
        ${(texto(L(a, 'participantes')) || comissao.length) ? html`<section class="bloco" id="participantes" aria-labelledby="t-participantes">
          <h2 id="t-participantes">${tr('Quem participa')}</h2>
          ${texto(L(a, 'participantes')) ? html`<div class="texto"${lg(a, 'participantes')}>${md(L(a, 'participantes'))}</div>` : ''}
          ${comissao.length ? html`<h3 class="subtitulo">${tr('Comissão de autoavaliação')}</h3>
          <ul class="comissao">${comissao.map((m) => html`<li><span class="comissao-nome">${m.nome}</span>${texto(L(m, 'funcao')) ? html`<span class="comissao-funcao"${lg(m, 'funcao')}>${L(m, 'funcao')}</span>` : ''}</li>`)}</ul>` : ''}
        </section>` : ''}
        ${ciclos.length ? html`<section class="bloco" id="rodadas" aria-labelledby="t-rodadas">
          <h2 id="t-rodadas">${tr('Resultados das rodadas')}</h2>
          ${ciclos.map((c) => {
            const rel = texto(c.arquivo) || texto(c.relatorio);
            return html`<article class="rodada">
              <h3>${c.periodo}</h3>
              ${texto(L(c, 'participacao')) ? html`<p class="contagem"${lg(c, 'participacao')}>${L(c, 'participacao')}</p>` : ''}
              <div class="rodada-partes">
                ${texto(L(c, 'resultados')) ? html`<div><h4>${tr('Principais resultados')}</h4><div class="texto"${lg(c, 'resultados')}>${md(L(c, 'resultados'))}</div></div>` : ''}
                ${texto(L(c, 'acoes')) ? html`<div><h4>${tr('O que mudou a partir deles')}</h4><div class="texto"${lg(c, 'acoes')}>${md(L(c, 'acoes'))}</div></div>` : ''}
              </div>
              ${rel ? html`<p><a href="${url(rel)}"${alvoExterno(rel)}>${tr('Relatório completo')}</a></p>` : ''}
            </article>`;
          })}
        </section>` : ''}
        ${(metas.length || docPlan) ? html`<section class="bloco" id="planejamento" aria-labelledby="t-planejamento">
          <h2 id="t-planejamento"${lg(plan, 'titulo')}>${texto(L(plan, 'titulo')) || tr('Planejamento estratégico')}</h2>
          ${texto(L(plan, 'texto')) ? html`<div class="texto"${lg(plan, 'texto')}>${md(L(plan, 'texto'))}</div>` : ''}
          ${comSituacao ? html`<div class="progresso">
            <p class="progresso-resumo">${tr('Situação das {total} metas:', { total: todas.length })} ${juntar(partes.map(([, n, rotulo]) => `${n} ${rotulo}`))}.</p>
            <div class="progresso-barra" aria-hidden="true">${partes.map(([v, n]) => html`<span class="progresso-${v}" style="flex-grow:${n}"></span>`)}</div>
          </div>` : ''}
          ${docPlan ? html`<p><a class="botao botao-contorno" href="${url(docPlan)}"${alvoExterno(docPlan)}>${tr('Abrir o planejamento completo')}</a></p>` : ''}
          ${metas.length ? html`<div class="metas-anos">${metas.map((m) => {
            const itens = lista(m, 'itens').filter((i) => texto(i.titulo));
            const atual = +m.ano === anoAtual;
            return html`<div class="metas-ano${atual ? ' atual' : ''}">
              <div class="metas-ano-cabeca">
                <h3 class="metas-ano-n">${m.ano}</h3>
                ${atual ? html`<span class="etiqueta etiqueta-prazo">${tr('Ano em curso')}</span>` : ''}
                ${texto(L(m, 'tema')) ? html`<p class="metas-tema"${lg(m, 'tema')}>${L(m, 'tema')}</p>` : ''}
              </div>
              <ul class="metas">${itens.map((i) => html`<li>
                <h4${lg(i, 'titulo')}>${L(i, 'titulo')}</h4>
                ${texto(L(i, 'descricao')) ? html`<p${lg(i, 'descricao')}>${L(i, 'descricao')}</p>` : ''}
                ${(texto(i.situacao) || texto(i.evidencia)) ? html`<p class="meta-pe">${texto(i.situacao) ? html`<span class="etiqueta ${classeSituacao(i.situacao)}">${trv(i.situacao)}</span>` : ''}${texto(i.evidencia) ? html`<a href="${url(i.evidencia)}"${alvoExterno(i.evidencia)}${lg(i, 'evidencia_texto')}>${texto(L(i, 'evidencia_texto')) || tr('Ver comprovação')}</a>` : ''}</p>` : ''}
              </li>`)}</ul>
            </div>`;
          })}</div>` : ''}
        </section>` : ''}
        ${refs.length ? html`<section class="bloco" id="documentos" aria-labelledby="t-documentos-ref">
          <h2 id="t-documentos-ref">${tr('Documentos e referências')}</h2>
          <ul class="arquivos">${refs.map(itemArquivo)}</ul>
        </section>` : ''}
      </div>
    </div>`;
  }

  async function pNoticias(q) {
    const noticias = await dados('noticias');
    const ns = lista(noticias, 'noticias').filter((n) => texto(n.titulo)).sort((a, b) => texto(b.data).localeCompare(texto(a.data)));
    const escolhida = q.get('n') ? ns.find((n) => slugNoticia(n) === q.get('n')) : null;
    const so = N_('O conteúdo desta página está disponível só em português.');
    if (escolhida) {
      const d = data(escolhida.data);
      D.title = `${escolhida.titulo} | ${nomeSite()}`;
      return html`${cabecalho(emPt(escolhida.titulo), emPt(escolhida.resumo), tr('Notícias'), so)}
      <div class="envelope pagina-corpo">
        <a class="voltar" href="${link('noticias')}">${tr('Todas as notícias')}</a>
        ${d ? html`<p class="contagem"><time datetime="${escolhida.data}">${fData(d)}</time></p>` : ''}
        ${texto(escolhida.imagem) ? html`<figure class="noticia-capa"><img src="${url(escolhida.imagem)}" alt="${texto(escolhida.imagem_descricao)}"${sempreEmPt()}></figure>` : ''}
        <div class="texto"${sempreEmPt()}>${md(escolhida.corpo)}</div>
        ${texto(escolhida.link) ? html`<p><a class="botao botao-contorno" href="${url(escolhida.link)}"${alvoExterno(escolhida.link)}>${texto(escolhida.link_texto) ? emPt(escolhida.link_texto) : tr('Saiba mais')}</a></p>` : ''}
      </div>`;
    }
    const lide = texto(L(noticias, 'introducao')) ? Lt(noticias, 'introducao') : tr('Avisos, eventos e novidades do programa.');
    return html`${cabecalho(tr('Notícias'), lide, tr('Programa'), so)}
    <div class="envelope pagina-corpo">
      ${q.get('n') ? html`<p class="vazio">${tr('A notícia procurada não foi encontrada. Veja abaixo as notícias publicadas.')}</p>` : ''}
      ${ns.length ? html`<ul class="noticias-lista">${ns.map((n) => {
        const d = data(n.data);
        return html`<li>${d ? html`<time class="noticia-data" datetime="${n.data}">${fData(d)}</time>` : ''}
          <a class="noticia-titulo" href="${link('noticias', { n: slugNoticia(n) })}"${sempreEmPt()}>${n.titulo}</a>
          ${texto(n.resumo) ? html`<p class="noticia-resumo"${sempreEmPt()}>${n.resumo}</p>` : ''}</li>`;
      })}</ul>` : vazio(tr('Nenhuma notícia publicada ainda.'))}
    </div>`;
  }

  async function pGaleria() {
    const gal = await dados('galeria');
    const fotos = lista(gal, 'fotos').filter((f) => texto(f.imagem));
    const lide = texto(L(gal, 'introducao')) ? Lt(gal, 'introducao') : tr('Fotos de aulas, defesas, eventos e atividades do programa.');
    return html`${cabecalho(tr('Galeria'), lide, tr('Programa'), N_('As legendas das fotos estão em português.'))}
    <div class="envelope pagina-corpo">
      ${fotos.length ? html`<div class="galeria">${fotos.map((f, k) => html`<button type="button" data-foto="${k}" aria-label="${tr('Ampliar foto')}${texto(f.legenda) ? ': ' + f.legenda : ''}">
        <img src="${url(f.imagem)}" alt="${texto(f.descricao) || texto(f.legenda)}" loading="lazy">
        ${texto(f.legenda) ? html`<span${sempreEmPt()}>${f.legenda}${data(f.data) ? `, ${fData(data(f.data))}` : ''}</span>` : ''}
      </button>`)}</div>
      <dialog class="ampliada" aria-label="${tr('Foto ampliada')}"><figure><img alt=""><figcaption><span class="legenda-foto"${sempreEmPt()}></span><span class="controles">
        <button type="button" class="botao botao-contorno botao-pequeno" data-ir="-1">${tr('Anterior')}</button>
        <button type="button" class="botao botao-contorno botao-pequeno" data-ir="1">${tr('Próxima')}</button>
        <button type="button" class="botao botao-pequeno" data-fechar>${tr('Fechar')}</button>
      </span></figcaption></figure></dialog>` : vazio(tr('Nenhuma foto publicada ainda.'))}
    </div>`;
  }
  async function depoisGaleria(main) {
    const gal = await dados('galeria');
    const fotos = lista(gal, 'fotos').filter((f) => texto(f.imagem));
    const dlg = $('.ampliada', main);
    if (!dlg || !dlg.showModal) return;
    let atual = 0;
    const mostrar = (k) => {
      atual = (k + fotos.length) % fotos.length;
      const f = fotos[atual];
      $('img', dlg).src = url(f.imagem);
      $('img', dlg).alt = texto(f.descricao) || texto(f.legenda);
      $('.legenda-foto', dlg).textContent = [texto(f.legenda), data(f.data) ? fData(data(f.data)) : ''].filter(Boolean).join(', ');
    };
    main.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-foto]');
      if (b) { mostrar(+b.dataset.foto); dlg.showModal(); return; }
      const ir = ev.target.closest('[data-ir]');
      if (ir) { mostrar(atual + +ir.dataset.ir); return; }
      if (ev.target.closest('[data-fechar]') || ev.target === dlg) dlg.close();
    });
    dlg.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight') mostrar(atual + 1);
      if (ev.key === 'ArrowLeft') mostrar(atual - 1);
    });
  }

  async function pContato() {
    const g = await dados('geral');
    const c = g.contato || {};
    const lat = parseFloat(c.latitude), lng = parseFloat(c.longitude);
    const temMapa = isFinite(lat) && isFinite(lng);
    const mapa = temMapa ? `https://www.openstreetmap.org/export/embed.html?bbox=${(lng - 0.006).toFixed(5)}%2C${(lat - 0.0042).toFixed(5)}%2C${(lng + 0.006).toFixed(5)}%2C${(lat + 0.0042).toFixed(5)}&layer=mapnik&marker=${lat}%2C${lng}` : '';
    const redes = REDES.filter(([k]) => g.redes && texto(g.redes[k]));
    const lide = texto(L(c, 'introducao')) ? Lt(c, 'introducao') : tr('Fale com a secretaria do programa por e-mail. O atendimento presencial é na Faculdade de Medicina da UFF, em Niterói.');
    return html`${cabecalho(tr('Contato'), lide)}
    <div class="envelope pagina-corpo contato-grade">
      <div>
        ${texto(c.email) ? html`<div class="contato-bloco"><h2>${tr('E-mail da secretaria')}</h2>
          <p class="email-grande"><a href="mailto:${c.email}">${c.email}</a></p>
          <p><button type="button" class="copiar" data-copiar="${c.email}">${cru(ICONES.copiar)}${tr('Copiar o e-mail')}</button></p></div>` : ''}
        <div class="contato-bloco"><h2>${tr('Endereço')}</h2>
          ${texto(c.endereco) ? html`<address class="endereco">${c.endereco}</address>` : ''}
          ${temMapa ? html`<p class="links-linha"><a href="https://www.google.com/maps/search/?api=1&query=${lat}%2C${lng}" target="_blank" rel="noopener">${tr('Abrir no Google Maps')}</a><a href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}" target="_blank" rel="noopener">${tr('Abrir no OpenStreetMap')}</a></p>` : ''}
          ${texto(g.unidade_link) ? html`<p><a href="${url(g.unidade_link)}"${alvoExterno(g.unidade_link)}>${tr('Site da {unidade}', { unidade: texto(L(g, 'unidade')) || tr('unidade') })}</a></p>` : ''}
        </div>
        ${(texto(c.telefone) || texto(L(c, 'horario'))) ? html`<div class="contato-bloco"><h2>${tr('Atendimento')}</h2>
          ${texto(L(c, 'horario')) ? html`<p${lg(c, 'horario')}>${L(c, 'horario')}</p>` : ''}
          ${texto(c.telefone) ? html`<p>${tr('Telefone:')} <a href="tel:${texto(c.telefone).replace(/[^\d+]/g, '')}">${c.telefone}</a></p>` : ''}</div>` : ''}
        ${redes.length ? html`<div class="contato-bloco"><h2>${tr('Redes sociais')}</h2><ul class="lista-marcada">${redes.map(([k, nome]) => html`<li><a href="${g.redes[k]}" target="_blank" rel="noopener">${nome}</a></li>`)}</ul></div>` : ''}
      </div>
      <div>${temMapa ? html`<iframe class="mapa" title="${tr('Mapa com a localização da Faculdade de Medicina da UFF')}" src="${mapa}" loading="lazy" referrerpolicy="no-referrer"></iframe>` : ''}</div>
    </div>`;
  }

  async function pPagina(q) {
    const pg = await dados('paginas');
    const p = lista(pg, 'paginas').find((x) => slug(x.endereco || x.titulo) === slug(q.get('p') || ''));
    if (!p) return p404();
    D.title = `${p.titulo} | ${nomeSite()}`;
    return html`${cabecalho(emPt(p.titulo), emPt(p.resumo), texto(p.menu) && p.menu !== 'Nenhum' ? trv(p.menu) : '', N_('O conteúdo desta página está disponível só em português.'))}
    <div class="envelope pagina-corpo"><div class="texto"${sempreEmPt()}>${md(p.corpo)}</div></div>`;
  }

  function p404() {
    return html`${cabecalho(tr('Página não encontrada'), tr('O endereço pode ter mudado com o novo site. Use a busca ou escolha uma das páginas abaixo.'))}
    <div class="envelope pagina-corpo">
      <p><button type="button" class="botao" data-abrir-busca>${cru(ICONES.busca)}${tr('Buscar no site')}</button></p>
      <nav class="indice" aria-label="${tr('Páginas principais')}" style="margin-top:28px">
        ${ATALHOS.map(([p, t, d]) => html`<a href="${link(p)}"><span class="indice-t">${tr(t)}</span><span class="indice-d">${tr(d)}</span></a>`)}
      </nav>
    </div>`;
  }

  const RENDER = {
    'inicio': pInicio, 'o-programa': pPrograma, 'historia': pHistoria, 'linhas-de-pesquisa': pLinhas,
    'noticias': pNoticias, 'galeria': pGaleria, 'editais': pEditais, 'coordenacao': pCoordenacao,
    'impacto': pImpacto, 'autoavaliacao': pAutoavaliacao,
    'docentes': pDocentes, 'discentes': pDiscentes, 'egressos': pEgressos, 'pos-doutorandos': pPosdoc,
    'disciplinas': pDisciplinas, 'cronograma': pCronograma, 'direitos-e-deveres': pDireitos,
    'documentos': pDocumentos, 'contato': pContato, 'pagina': pPagina, 'nao-encontrada': p404,
  };
  const DEPOIS = {
    'inicio': (main) => { const c = $('.neuronios', main); if (c) redeNeuronal(c, $('.heroi', main)); },
    'cronograma': depoisCronograma,
    'docentes': depoisDocentes,
    'discentes': (main) => filtroDeNomes(main, 'busca-discentes'),
    'egressos': depoisEgressos,
    'disciplinas': depoisDisciplinas,
    'direitos-e-deveres': depoisDireitos,
    'galeria': depoisGaleria,
    'o-programa': (main) => espiaoIndice(main),
    'autoavaliacao': (main) => espiaoIndice(main),
    'impacto': depoisImpacto,
    'historia': conducaoSaltatoria,
  };

  /* ------------------------------------------------------------------------
     Rede de neurônios do herói: desenhada uma vez, como uma lâmina a nanquim.
     O ponteiro faz o neurônio disparar; o impulso percorre o axônio e pode
     excitar os vizinhos.
     ------------------------------------------------------------------------ */
  function aleatorio(semente) {
    let a = semente >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function redeNeuronal(caixa, regiao) {
    const canvas = $('canvas', caixa);
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const base = D.createElement('canvas');
    const bctx = base.getContext('2d');
    const REFRATARIO = 1500, VELOCIDADE = 0.3, ATRASO_SINAPSE = 80, CAUDA = 44;
    let L = 0, A = 0, dpr = 1, neuronios = [], pulsos = [], agenda = [], quadro = 0, cores = {}, escalaX = 0;
    const reduzido = () => MOVIMENTO_REDUZIDO.matches;
    const lerCores = () => {
      const cs = getComputedStyle(D.documentElement);
      cores = {
        tinta: cs.getPropertyValue('--tinta').trim() || '#13233a',
        tinta2: cs.getPropertyValue('--tinta-2').trim() || '#46566c',
        cresil: cs.getPropertyValue('--cresil').trim() || '#8b2f8e',
      };
    };
    const ramo = (destino, x, y, ang, comp, larg, prof, rnd, lim) => {
      const pts = [[x, y]];
      const passos = Math.max(2, Math.round(comp / 3.5));
      let parou = false;
      for (let k = 0; k < passos; k++) {
        ang += (rnd() - 0.5) * 0.42;
        const nx = x + Math.cos(ang) * 3.5, ny = y + Math.sin(ang) * 3.5;
        if (ny < lim.topo || ny > lim.base) { parou = true; break; }
        x = nx;
        y = ny;
        pts.push([x, y]);
      }
      if (pts.length > 1) destino.push({ pts, larg });
      if (prof > 0 && !parou) {
        const filhos = rnd() < 0.72 ? 2 : 1;
        for (let f = 0; f < filhos; f++) {
          const desvio = (filhos === 1 ? rnd() - 0.5 : (f === 0 ? -1 : 1)) * (0.35 + rnd() * 0.5);
          ramo(destino, x, y, ang + desvio, comp * (0.5 + rnd() * 0.3), Math.max(0.55, larg * 0.68), prof - 1, rnd, lim);
        }
      }
    };
    const criarNeuronio = (x, y, tipo, rnd) => {
      const nr = { x, y, tipo, dend: [], axonios: [], ultimo: -1e9 };
      const lim = { topo: 3, base: A - 24 };
      if (tipo === 'piramidal') {
        const alto = Math.max(26, (y - 8) * (0.55 + rnd() * 0.15));
        ramo(nr.dend, x, y - 7, -Math.PI / 2 + (rnd() - 0.5) * 0.25, alto, 1.7, 2, rnd, lim);
        const nb = 3 + Math.floor(rnd() * 2);
        for (let b = 0; b < nb; b++) {
          const ang = Math.PI / 2 + (b / (nb - 1) - 0.5) * 2.5 + (rnd() - 0.5) * 0.3;
          ramo(nr.dend, x + Math.cos(ang) * 5, y + 3, ang, 16 + rnd() * 18, 1.3, rnd() < 0.55 ? 2 : 1, rnd, lim);
        }
      } else {
        const nd = 5 + Math.floor(rnd() * 2);
        for (let d = 0; d < nd; d++) {
          const ang = (d / nd) * Math.PI * 2 + rnd() * 0.6;
          ramo(nr.dend, x + Math.cos(ang) * 4.5, y + Math.sin(ang) * 4.5, ang, 14 + rnd() * 16, 1.25, rnd() < 0.4 ? 2 : 1, rnd, lim);
        }
      }
      return nr;
    };
    const criarAxonio = (nr, alvoIndice, rnd) => {
      const alvo = neuronios[alvoIndice];
      const x0 = nr.x, y0 = nr.y + (nr.tipo === 'piramidal' ? 6 : 5);
      const tx = alvo.x + (rnd() - 0.5) * 18, ty = Math.min(A - 26, alvo.y + 8 + rnd() * 12);
      const fundo = Math.min(A - 22, Math.max(y0, ty) + 16 + rnd() * 22);
      const c1 = [x0 + (rnd() - 0.5) * 12, fundo];
      const c2 = [tx + (tx > x0 ? -1 : 1) * (24 + rnd() * 20), fundo];
      const pts = [];
      for (let k = 0; k <= 64; k++) {
        const t = k / 64, u = 1 - t;
        pts.push([
          u * u * u * x0 + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * tx,
          u * u * u * y0 + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * ty,
        ]);
      }
      const acum = [0];
      for (let k = 1; k < pts.length; k++) acum.push(acum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
      const terminais = [];
      for (let b = 0; b < 3; b++) {
        const ang = -Math.PI / 2 + (b - 1) * 0.75 + (rnd() - 0.5) * 0.3;
        const comp = 6 + rnd() * 5;
        terminais.push([tx, ty, tx + Math.cos(ang) * comp, ty + Math.sin(ang) * comp]);
      }
      return { pts, acum, comp: acum[acum.length - 1], terminais, alvo: alvoIndice, entregue: -1e9 };
    };
    const gerar = () => {
      const rnd = aleatorio(20261220);
      const margem = Math.min(48, Math.max(20, window.innerWidth * 0.04));
      escalaX = L > 1240 ? (L + 1240) / 2 - margem : L - margem;
      const n = Math.max(5, Math.round(L / 92));
      neuronios = [];
      for (let i = 0; i < n; i++) {
        const fatia = L / n;
        const x = (i + 0.5) * fatia + (rnd() - 0.5) * fatia * 0.55;
        const tipo = rnd() < 0.62 ? 'piramidal' : 'estrelado';
        const y = tipo === 'piramidal' ? A * (0.5 + rnd() * 0.16) : A * (0.3 + rnd() * 0.36);
        neuronios.push(criarNeuronio(x, y, tipo, rnd));
      }
      neuronios.forEach((nr, i) => {
        const vizinho = i + 1 < n ? i + 1 : i - 1;
        nr.axonios.push(criarAxonio(nr, vizinho, rnd));
        if (rnd() < 0.45) {
          const outro = rnd() < 0.6 ? i + 2 : i - 1;
          if (outro >= 0 && outro < n && outro !== vizinho) nr.axonios.push(criarAxonio(nr, outro, rnd));
        }
      });
    };
    const traco = (c, pts) => {
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]);
      c.stroke();
    };
    const soma = (c, nr, cor, aumento = 1) => {
      c.fillStyle = cor;
      c.beginPath();
      if (nr.tipo === 'piramidal') {
        const h = 7 * aumento, b = 6 * aumento;
        c.moveTo(nr.x, nr.y - h);
        c.quadraticCurveTo(nr.x + b * 0.35, nr.y - h * 0.2, nr.x + b, nr.y + b * 0.8);
        c.quadraticCurveTo(nr.x, nr.y + b * 1.25, nr.x - b, nr.y + b * 0.8);
        c.quadraticCurveTo(nr.x - b * 0.35, nr.y - h * 0.2, nr.x, nr.y - h);
      } else {
        c.ellipse(nr.x, nr.y, 4.8 * aumento, 4.2 * aumento, 0.4, 0, Math.PI * 2);
      }
      c.fill();
    };
    const terminais = (c, ax, cor, alfa) => {
      c.strokeStyle = cor;
      c.fillStyle = cor;
      c.globalAlpha = alfa;
      ax.terminais.forEach(([x1, y1, x2, y2]) => {
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        c.beginPath(); c.arc(x2, y2, 1.6, 0, Math.PI * 2); c.fill();
      });
    };
    const desenharBase = () => {
      base.width = canvas.width;
      base.height = canvas.height;
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.clearRect(0, 0, L, A);
      bctx.lineCap = 'round';
      bctx.lineJoin = 'round';
      neuronios.forEach((nr) => {
        bctx.strokeStyle = cores.tinta;
        bctx.lineWidth = 0.8;
        nr.axonios.forEach((ax) => { bctx.globalAlpha = 0.38; traco(bctx, ax.pts); terminais(bctx, ax, cores.tinta, 0.5); });
        bctx.globalAlpha = 0.7;
        bctx.strokeStyle = cores.tinta;
        nr.dend.forEach((d) => { bctx.lineWidth = d.larg; traco(bctx, d.pts); });
        bctx.globalAlpha = 0.9;
        soma(bctx, nr, cores.tinta);
      });
      // barra de escala, como numa foto de microscópio
      bctx.globalAlpha = 1;
      bctx.strokeStyle = cores.tinta2;
      bctx.fillStyle = cores.tinta2;
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.moveTo(escalaX - 56, A - 9);
      bctx.lineTo(escalaX, A - 9);
      bctx.stroke();
      bctx.font = '500 11px Archivo, system-ui, sans-serif';
      bctx.textAlign = 'right';
      bctx.fillText('50 µm', escalaX, A - 15);
    };
    const pontoNoAxonio = (ax, d) => {
      let k = 1;
      while (k < ax.acum.length - 1 && ax.acum[k] < d) k++;
      const a = ax.acum[k - 1], b = ax.acum[k];
      const f = b > a ? (d - a) / (b - a) : 0;
      return [ax.pts[k - 1][0] + (ax.pts[k][0] - ax.pts[k - 1][0]) * f, ax.pts[k - 1][1] + (ax.pts[k][1] - ax.pts[k - 1][1]) * f, k];
    };
    const disparar = (i, t, forca = 1) => {
      const nr = neuronios[i];
      if (!nr || t - nr.ultimo < REFRATARIO) return;
      nr.ultimo = t;
      nr.axonios.forEach((ax) => pulsos.push({ ax, t0: t + 70, forca }));
      animar();
    };
    const desenhar = (t) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      agenda = agenda.filter((ag) => { if (ag.em <= t) { disparar(ag.i, t, ag.forca); return false; } return true; });
      neuronios.forEach((nr) => {
        const brilho = Math.exp(-(t - nr.ultimo) / 520);
        if (brilho < 0.03) return;
        ctx.globalAlpha = Math.min(1, brilho * 1.15);
        ctx.strokeStyle = cores.cresil;
        nr.dend.forEach((d) => { ctx.lineWidth = d.larg + 0.5; traco(ctx, d.pts); });
        soma(ctx, nr, cores.cresil, 1 + 0.2 * brilho);
      });
      ctx.strokeStyle = cores.cresil;
      ctx.fillStyle = cores.cresil;
      pulsos.forEach((p) => {
        const andado = (t - p.t0) * VELOCIDADE;
        if (andado < 0) return;
        const ax = p.ax;
        const cabeca = Math.min(andado, ax.comp);
        const cauda = Math.max(0, cabeca - CAUDA);
        const pedacos = 4;
        for (let q = 0; q < pedacos; q++) {
          const d0 = cauda + (cabeca - cauda) * (q / pedacos), d1 = cauda + (cabeca - cauda) * ((q + 1) / pedacos);
          const [xa, ya, ka] = pontoNoAxonio(ax, d0);
          const [xb, yb, kb] = pontoNoAxonio(ax, d1);
          ctx.globalAlpha = (q + 1) / pedacos;
          ctx.lineWidth = 1.4 + q * 0.3;
          ctx.beginPath();
          ctx.moveTo(xa, ya);
          for (let k = ka; k < kb; k++) ctx.lineTo(ax.pts[k][0], ax.pts[k][1]);
          ctx.lineTo(xb, yb);
          ctx.stroke();
        }
        if (andado <= ax.comp) {
          const [xc, yc] = pontoNoAxonio(ax, cabeca);
          ctx.globalAlpha = 1;
          ctx.beginPath(); ctx.arc(xc, yc, 2.3, 0, Math.PI * 2); ctx.fill();
        } else if (!p.entregue) {
          p.entregue = true;
          ax.entregue = t;
          const chance = p.forca > 1 ? 0.95 : 0.62;
          if (Math.random() < chance) agenda.push({ i: ax.alvo, em: t + ATRASO_SINAPSE, forca: Math.max(1, p.forca * 0.6) });
        }
      });
      neuronios.forEach((nr) => nr.axonios.forEach((ax) => {
        const g = Math.exp(-(t - ax.entregue) / 420);
        if (g > 0.03) { ctx.lineWidth = 1.2; terminais(ctx, ax, cores.cresil, g); }
      }));
      ctx.globalAlpha = 1;
      pulsos = pulsos.filter((p) => (t - p.t0) * VELOCIDADE < p.ax.comp + CAUDA);
    };
    const passo = (t) => {
      quadro = 0;
      desenhar(t);
      const ativo = pulsos.length || agenda.length || neuronios.some((nr) => t - nr.ultimo < 1800) ||
        neuronios.some((nr) => nr.axonios.some((ax) => t - ax.entregue < 1500));
      if (ativo) quadro = requestAnimationFrame(passo);
    };
    const animar = () => { if (!quadro) quadro = requestAnimationFrame(passo); };
    const medir = () => {
      const r = caixa.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      L = Math.max(1, Math.round(r.width));
      A = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(L * dpr);
      canvas.height = Math.round(A * dpr);
      gerar();
      desenharBase();
      desenhar(performance.now());
    };
    const coordenadas = (ev) => { const r = canvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    regiao.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch' || reduzido()) return;
      const [x, y] = coordenadas(ev);
      if (y < -40 || y > A + 8) return;
      const t = performance.now();
      neuronios.forEach((nr, i) => { if (Math.hypot(nr.x - x, (nr.y - y) * 0.8) < 46) disparar(i, t); });
    });
    caixa.addEventListener('pointerdown', (ev) => {
      if (reduzido()) return;
      const [x, y] = coordenadas(ev);
      let melhor = -1, menor = 90;
      neuronios.forEach((nr, i) => { const d = Math.hypot(nr.x - x, nr.y - y); if (d < menor) { menor = d; melhor = i; } });
      if (melhor > -1) disparar(melhor, performance.now(), 2);
    });
    lerCores();
    medir();
    if (!reduzido()) {
      setTimeout(() => {
        let alvo = 0, menor = Infinity;
        neuronios.forEach((nr, i) => { const d = Math.abs(nr.x - L * 0.16); if (d < menor) { menor = d; alvo = i; } });
        disparar(alvo, performance.now(), 2);
      }, 900);
    }
    let larguraAnterior = L;
    new ResizeObserver(() => {
      const r = caixa.getBoundingClientRect();
      if (Math.abs(r.width - larguraAnterior) < 2 && Math.round(r.height) === A) return;
      larguraAnterior = r.width;
      pulsos = []; agenda = [];
      medir();
    }).observe(caixa);
    TEMA_ESCURO.addEventListener('change', () => { lerCores(); desenharBase(); desenhar(performance.now()); });
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(() => { desenharBase(); if (!quadro) desenhar(performance.now()); });
  }

  /* ------------------------------------------------------------------------
     Comportamentos compartilhados
     ------------------------------------------------------------------------ */
  function ligarSegmentos(grupo, aoMudar) {
    if (!grupo) return;
    grupo.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-valor]');
      if (!b) return;
      $$('button', grupo).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      aoMudar();
    });
  }
  /* Mantém os filtros no endereço, para que o link possa ser compartilhado. */
  function guardarConsulta(valores) {
    const { p, consulta } = rotaAtual();
    Object.entries(valores).forEach(([k, v]) => { if (v) consulta.set(k, v); else consulta.delete(k); });
    consulta.delete('ir');
    const qs = consulta.toString();
    try {
      if (PREVIA) history.replaceState(null, '', linkPagina(p, qs ? '?' + qs : ''));
      else history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    } catch (e) { /* alguns navegadores bloqueiam em arquivos locais */ }
    atualizarSeletor(p, consulta);
  }
  function espiaoIndice(main) {
    const links = $$('.indice-lateral a', main);
    if (!links.length || !('IntersectionObserver' in window)) return;
    const mapa = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((en) => {
        if (en.isIntersecting) {
          links.forEach((a) => a.classList.remove('atual'));
          const a = mapa.get(en.target.id);
          if (a) a.classList.add('atual');
        }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    mapa.forEach((a, id) => { const s = D.getElementById(id); if (s) obs.observe(s); });
  }
  let temporizadorAviso = 0;
  function avisar(msg) {
    const t = $('.toast');
    if (!t) return;
    t.textContent = msg;
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => { t.textContent = ''; }, 2600);
  }
  function copiar(valor) {
    const ok = () => avisar(tr('E-mail copiado.'));
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(valor).then(ok, () => copiarAntigo(valor) && ok());
    } else if (copiarAntigo(valor)) ok();
    else avisar(tr('Não foi possível copiar. Selecione o e-mail e copie manualmente.'));
  }
  function copiarAntigo(valor) {
    const ta = D.createElement('textarea');
    ta.value = valor;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    D.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = D.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  function nomeSite() {
    const marca = $('.marca-nome');
    return tr('PPG {nome} – UFF', { nome: marca ? marca.textContent.trim() : tr('Neurologia e Neurociências') });
  }

  /* ------------------------------------------------------------------------
     Troca de idioma
     ------------------------------------------------------------------------ */
  /* Leva os links de idioma para esta mesma página (com os filtros) nos outros idiomas. */
  function atualizarSeletor(p, consulta) {
    const qs = consulta ? consulta.toString() : '';
    $$('[data-idioma-link]').forEach((a) => {
      const id = a.dataset.idiomaLink;
      a.href = linkPagina(p === 'nao-encontrada' ? 'inicio' : p, qs ? '?' + qs : '', '', id);
      if (id === IDIOMA) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  /* Na prévia (arquivo único), a moldura muda de idioma sem recarregar a página. */
  function traduzirMoldura() {
    $$('[data-t]').forEach((el) => { el.textContent = tr(el.dataset.t); });
    $$('[data-t-aria]').forEach((el) => el.setAttribute('aria-label', tr(el.dataset.tAria)));
    $$('[data-t-ph]').forEach((el) => el.setAttribute('placeholder', tr(el.dataset.tPh)));
    $$('a[data-pagina]').forEach((a) => { a.href = linkPagina(a.dataset.pagina); });
  }
  function aplicarIdioma() {
    D.documentElement.lang = LANG[IDIOMA];
    D.documentElement.dataset.idioma = IDIOMA;
    traduzirMoldura();
    indiceBusca = null;
    completarMoldura();
  }

  /* ------------------------------------------------------------------------
     Menu principal
     ------------------------------------------------------------------------ */
  function iniciarMenu() {
    const menu = $('#menu');
    const botaoMenu = $('.botao-menu');
    const veu = D.createElement('div');
    veu.className = 'veu';
    veu.hidden = true;
    ($('.topo') || D.body).appendChild(veu);
    const fecharPaineis = (exceto) => {
      $$('.menu-item[aria-controls]').forEach((b) => {
        if (b === exceto) return;
        b.setAttribute('aria-expanded', 'false');
        const p = D.getElementById(b.getAttribute('aria-controls'));
        if (p) p.hidden = true;
      });
    };
    $$('.menu-item[aria-controls]').forEach((b) => {
      b.addEventListener('click', () => {
        const abrir = b.getAttribute('aria-expanded') !== 'true';
        fecharPaineis(b);
        b.setAttribute('aria-expanded', String(abrir));
        D.getElementById(b.getAttribute('aria-controls')).hidden = !abrir;
      });
      b.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          b.setAttribute('aria-expanded', 'true');
          const p = D.getElementById(b.getAttribute('aria-controls'));
          p.hidden = false;
          const primeiro = $('a', p);
          if (primeiro) primeiro.focus();
        }
      });
    });
    $$('.menu-painel').forEach((p) => {
      p.addEventListener('keydown', (ev) => {
        const links = $$('a', p);
        const i = links.indexOf(D.activeElement);
        if (ev.key === 'ArrowDown' && i > -1) { ev.preventDefault(); links[(i + 1) % links.length].focus(); }
        if (ev.key === 'ArrowUp' && i > -1) { ev.preventDefault(); links[(i - 1 + links.length) % links.length].focus(); }
      });
    });
    D.addEventListener('click', (ev) => {
      if (!ev.target.closest('.menu-lista > li')) fecharPaineis();
    });
    const abrirGaveta = () => {
      menu.classList.add('aberto');
      veu.hidden = false;
      botaoMenu.setAttribute('aria-expanded', 'true');
      ['#conteudo', '.rodape', '.faixa'].forEach((s) => { const el = $(s); if (el) el.inert = true; });
      D.body.style.overflow = 'hidden';
      const fechar = $('.menu-fechar', menu);
      if (fechar) fechar.focus();
    };
    const fecharGaveta = (devolverFoco) => {
      if (!menu.classList.contains('aberto')) return;
      menu.classList.remove('aberto');
      veu.hidden = true;
      botaoMenu.setAttribute('aria-expanded', 'false');
      ['#conteudo', '.rodape', '.faixa'].forEach((s) => { const el = $(s); if (el) el.inert = false; });
      D.body.style.overflow = '';
      if (devolverFoco) botaoMenu.focus();
    };
    if (botaoMenu) botaoMenu.addEventListener('click', abrirGaveta);
    const fechar = $('.menu-fechar', menu);
    if (fechar) fechar.addEventListener('click', () => fecharGaveta(true));
    veu.addEventListener('click', () => fecharGaveta(true));
    D.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      const aberto = $('.menu-item[aria-expanded="true"]');
      fecharPaineis();
      if (menu.classList.contains('aberto')) fecharGaveta(true);
      else if (aberto) aberto.focus();
    });
    menu.addEventListener('click', (ev) => { if (ev.target.closest('a[href]')) { fecharPaineis(); fecharGaveta(false); } });
    window.addEventListener('resize', () => { if (window.innerWidth > 1000) fecharGaveta(false); });
    return { fecharPaineis, fecharGaveta };
  }
  function marcarMenu(p) {
    $$('.menu a[href], .menu-item').forEach((a) => { a.removeAttribute('aria-current'); a.classList.remove('ativo'); });
    $$('.menu a[data-pagina]').forEach((a) => { if (a.dataset.pagina === p) a.setAttribute('aria-current', 'page'); });
    const grupo = PAGINAS[p] && PAGINAS[p].g;
    if (grupo) $$('.menu-item[data-grupo]').forEach((b) => { if (b.dataset.grupo === grupo) b.classList.add('ativo'); });
  }
  /* Ajustes que dependem dos dados: redes, contato, itens vazios e páginas extras. */
  async function completarMoldura() {
    try {
      const [g, noticias, galeria, paginas, impacto] = await varios('geral', 'noticias', 'galeria', 'paginas', 'impacto');
      const marcarPt = (el, obj, campo) => { if (emPortugues(obj, campo)) el.setAttribute('lang', 'pt-BR'); else el.removeAttribute('lang'); };
      const redes = g.redes || {};
      $$('[data-rede]').forEach((a) => {
        const u = texto(redes[a.dataset.rede]);
        if (u) { a.href = u; a.hidden = false; } else a.hidden = true;
      });
      const c = g.contato || {};
      $$('[data-campo="email"]').forEach((a) => { if (texto(c.email)) { a.href = 'mailto:' + c.email; a.textContent = c.email; } });
      $$('[data-campo="endereco"]').forEach((el) => { if (texto(c.endereco)) el.textContent = c.endereco; });
      $$('.marca-nome, .rodape-nome').forEach((el) => {
        const nome = texto(L(g, 'nome_curto'));
        if (nome) { el.textContent = nome; marcarPt(el, g, 'nome_curto'); }
      });
      const logo = texto(g.logo);
      const usarSinal = (el) => { const t = D.createElement('template'); t.innerHTML = SINAL; el.replaceWith(t.content.firstChild); };
      $$('.marca .marca-logo, .marca .marca-sinal').forEach((el) => {
        if (!logo) { if (el.tagName === 'IMG') usarSinal(el); return; }
        let img = el;
        if (el.tagName !== 'IMG') {
          img = D.createElement('img');
          img.className = 'marca-logo';
          img.alt = '';
          el.replaceWith(img);
        }
        if (img.getAttribute('src') !== url(logo)) img.src = url(logo);
        img.addEventListener('error', () => usarSinal(img), { once: true });
      });
      $$('.rodape-logo').forEach((img) => {
        if (!logo) { img.hidden = true; return; }
        if (img.getAttribute('src') !== url(logo)) img.src = url(logo);
        img.addEventListener('error', () => { img.hidden = true; }, { once: true });
      });
      [['instituicao', 'instituicao', g.instituicao_link], ['unidade', 'unidade', g.unidade_link]].forEach(([k, campo, lnk]) => {
        $$(`[data-link="${k}"]`).forEach((a) => {
          if (texto(L(g, campo)) && a.dataset.texto !== 'fixo') { a.textContent = L(g, campo); marcarPt(a, g, campo); }
          if (texto(lnk)) a.href = url(lnk); else a.removeAttribute('href');
        });
      });
      const uteis = lista(g, 'links_uteis').filter((l) => texto(l.titulo) && texto(l.link));
      $$('[data-links-uteis]').forEach((ul) => {
        ul.replaceChildren(...uteis.map((l) => {
          const li = D.createElement('li');
          const a = D.createElement('a');
          a.href = url(l.link);
          if (externo(l.link)) { a.target = '_blank'; a.rel = 'noopener'; }
          a.textContent = L(l, 'titulo');
          marcarPt(a, l, 'titulo');
          li.appendChild(a);
          return li;
        }));
      });
      const vazio = { noticias: !lista(noticias, 'noticias').length, galeria: !lista(galeria, 'fotos').length, impacto: !lista(impacto, 'casos').length };
      $$('[data-requer]').forEach((el) => { el.hidden = Boolean(vazio[el.dataset.requer]); });
      $$('[data-extra]').forEach((el) => el.remove());
      lista(paginas, 'paginas').forEach((p) => {
        const grupo = slug(p.menu);
        const destino = $(`#menu-${grupo} ul`);
        if (!destino || !texto(p.titulo)) return;
        const li = D.createElement('li');
        li.dataset.extra = '';
        const a = D.createElement('a');
        a.href = link('pagina', { p: slug(p.endereco || p.titulo) });
        if (IDIOMA !== 'pt') a.setAttribute('lang', 'pt-BR');
        const t = D.createElement('span'); t.className = 't'; t.textContent = p.titulo;
        a.appendChild(t);
        if (texto(p.resumo)) { const d = D.createElement('span'); d.className = 'd'; d.textContent = p.resumo; a.appendChild(d); }
        li.appendChild(a);
        destino.appendChild(li);
      });
    } catch (e) {
      console.warn(e);
    }
  }

  /* ------------------------------------------------------------------------
     Busca em todo o site
     ------------------------------------------------------------------------ */
  let indiceBusca = null;
  async function montarIndice() {
    const [g, programa, historia, linhas, coord, docentes, discentes, egressos, posdoc, disciplinas, crono, selecao, documentos, noticias, paginas, impacto, avaliacao] =
      await varios('geral', 'programa', 'historia', 'linhas', 'coordenacao', 'docentes', 'discentes', 'egressos', 'posdoc', 'disciplinas', 'cronograma', 'selecao', 'documentos', 'noticias', 'paginas', 'impacto', 'avaliacao');
    const itens = [];
    /* O grupo fica em português (ordem dos grupos) e é traduzido na hora de mostrar.
       A chave de busca junta o texto do idioma da página e o original em português. */
    const add = (grupo, t, s, href, extra = '') => { if (texto(t) && href) itens.push({ grupo, t: texto(t), s: texto(s), href, chave: normal(`${t} ${s} ${extra}`) }); };
    Object.entries(PAGINAS).forEach(([p, info]) => { if (info.d) add('Páginas', tr(info.t), tr(info.d), link(p), `${info.t} ${info.d}`); });
    add('Páginas', tr('Missão e valores'), tr('O programa'), link('o-programa', null, 'missao'), `${texto(L(programa, 'missao'))} ${tr('Objetivos')} missão objetivos`);
    add('Páginas', tr('Planejamento estratégico'), tr('Autoavaliação e planejamento'), link('autoavaliacao', null, 'planejamento'), 'planejamento metas plano estrategico 2025 2028 swot');
    lista(impacto, 'casos').forEach((c) => add('Impacto na sociedade', L(c, 'titulo'), c.dimensao ? trv(c.dimensao) : '', link('impacto', null, idCaso(c)), `${texto(c.titulo)} ${texto(L(c, 'resumo'))} ${texto(c.equipe)} ${texto(c.parceiros)}`));
    lista(avaliacao, 'metas').forEach((m) => lista(m, 'itens').forEach((i) => add('Autoavaliação e planejamento', L(i, 'titulo'), tr('Meta de {ano}', { ano: m.ano }), link('autoavaliacao', null, 'planejamento'), `${texto(i.titulo)} ${texto(L(i, 'descricao'))}`)));
    lista(paginas, 'paginas').forEach((p) => add('Páginas', p.titulo, p.resumo, link('pagina', { p: slug(p.endereco || p.titulo) })));
    const ml = mapaLinhas(linhas);
    Object.values(ml).forEach((l) => add('Linhas de pesquisa', L(l, 'nome'), tr('Linha {n}', { n: l.numero }), link('linhas-de-pesquisa', null, 'linha-' + l.id), `${texto(L(l, 'resumo'))} ${texto(L(l, 'descricao'))} ${texto(l.nome)}`));
    lista(docentes, 'docentes').forEach((d) => add('Docentes', d.nome, [trv(d.categoria), comoLista(d.linhas).map((l) => ml[l] && ml[l].curto).filter(Boolean).join(', ')].filter(texto).join(', '), link('docentes', null, idPessoa('d', d.nome)), `${texto(d.email)} ${texto(d.area)}`));
    lista(coord, 'membros').forEach((m) => add('Coordenação', m.nome, trv(m.funcao), link('coordenacao')));
    lista(disciplinas, 'disciplinas').forEach((d) => add('Disciplinas', d.nome, [juntar(comoLista(d.nivel).map(trv)), trv(d.tipo), +d.carga_horaria ? `${d.carga_horaria} h` : ''].filter(texto).join(', '), link('disciplinas', { q: d.nome }), `${texto(d.codigo)} ${texto(d.ementa)}`));
    eventosDe(crono).forEach((e) => add('Cronograma', e.titulo, quando(e), link('cronograma', null, 'e-' + e.i), `${texto(e.tipo)} ${trv(e.tipo)} ${texto(e.detalhe)}`));
    lista(selecao, 'editais').forEach((e) => add('Seleção', L(e, 'titulo'), trv(e.situacao), link('editais'), `${texto(e.titulo)} edital inscrição seleção`));
    lista(selecao, 'materiais').forEach((m) => add('Documentos', L(m, 'titulo'), tr('Seleção'), url(m.link), `${texto(m.titulo)} seleção edital modelo`));
    if (selecao.taxa && texto(selecao.taxa.link)) add('Documentos', texto(L(selecao.taxa, 'titulo')) || tr('Taxa de inscrição (GRU)'), tr('Seleção'), url(selecao.taxa.link), 'gru pagamento taxa');
    lista(documentos, 'grupos').forEach((gr) => lista(gr, 'itens').forEach((i) => add('Documentos', L(i, 'titulo'), L(gr, 'titulo'), url(i.arquivo || i.link), `${texto(i.titulo)} ${texto(L(i, 'descricao'))}`)));
    lista(noticias, 'noticias').forEach((n) => add('Notícias', n.titulo, data(n.data) ? fData(data(n.data)) : '', link('noticias', { n: slugNoticia(n) }), texto(n.resumo)));
    lista(historia, 'marcos').forEach((m) => add('História', `${m.ano}: ${texto(L(m, 'titulo'))}`, tr('História do programa'), link('historia'), `${texto(L(m, 'texto'))} ${texto(m.titulo)}`));
    lista(posdoc, 'posdoc').forEach((p) => add('Pós-doutorado', p.nome, texto(p.supervisor) ? tr('Supervisão: {nome}', { nome: p.supervisor }) : '', link('pos-doutorandos', null, idPessoa('p', p.nome))));
    lista(discentes, 'discentes').forEach((d) => add('Discentes', d.nome, trv(d.nivel), link('discentes', { q: d.nome })));
    lista(egressos, 'egressos').forEach((e) => add('Egressos', e.nome, [trv(e.nivel), e.ano].filter(Boolean).join(', '), link('egressos', { q: e.nome }), `${texto(e.trabalho)} ${texto(e.atuacao)} ${texto(e.local)}`));
    lista(egressos, 'destaques').forEach((d) => add('Egressos', d.nome, texto(L(d, 'atuacao')) || tr('Egressos em destaque'), link('egressos', null, 'destaques'), texto(d.atuacao)));
    if (g.contato && texto(g.contato.email)) add('Páginas', tr('E-mail da secretaria'), g.contato.email, link('contato'), 'contato email telefone endereço');
    return itens;
  }
  const ORDEM_GRUPOS = [N_('Páginas'), N_('Seleção'), N_('Docentes'), N_('Linhas de pesquisa'), N_('Impacto na sociedade'), N_('Disciplinas'), N_('Cronograma'), N_('Documentos'), N_('Autoavaliação e planejamento'), N_('Coordenação'), N_('Notícias'), N_('História'), N_('Pós-doutorado'), N_('Discentes'), N_('Egressos')];
  function marcar(t, termos) {
    let s = esc(t);
    const n = normal(t);
    const faixas = [];
    termos.forEach((termo) => { let i = n.indexOf(termo); while (i > -1) { faixas.push([i, i + termo.length]); i = n.indexOf(termo, i + termo.length); } });
    if (!faixas.length || n.length !== t.length) return s;
    faixas.sort((a, b) => a[0] - b[0]);
    let out = '', pos = 0;
    faixas.forEach(([a, b]) => { if (a < pos) return; out += esc(t.slice(pos, a)) + '<mark>' + esc(t.slice(a, b)) + '</mark>'; pos = b; });
    return out + esc(t.slice(pos));
  }
  function iniciarBusca() {
    const dlg = $('#busca');
    if (!dlg) return;
    const campo = $('#busca-campo', dlg);
    const res = $('.busca-resultados', dlg);
    let selecionado = -1;
    const mostrar = () => {
      const termos = normal(campo.value).split(/\s+/).filter(Boolean);
      selecionado = -1;
      if (!termos.length) {
        res.innerHTML = `<p class="busca-dica">${esc(tr('Busque por docentes, disciplinas, datas do cronograma, documentos, egressos e páginas.'))}</p>`;
        return;
      }
      if (!indiceBusca) { res.innerHTML = `<p class="busca-dica">${esc(tr('Carregando…'))}</p>`; return; }
      const achados = indiceBusca.filter((i) => termos.every((t) => i.chave.includes(t))).map((i) => {
        const nt = normal(i.t);
        const pontos = (nt.startsWith(termos[0]) ? 3 : 0) + (termos.every((t) => nt.includes(t)) ? 2 : 0);
        return { ...i, pontos };
      });
      if (!achados.length) {
        res.innerHTML = `<p class="busca-dica">${tr('Nada encontrado para “{termo}”. Tente outra palavra ou escreva para a secretaria.', { termo: esc(campo.value.trim()) })}</p>`;
        return;
      }
      const grupos = new Map();
      achados.sort((a, b) => b.pontos - a.pontos).forEach((i) => {
        if (!grupos.has(i.grupo)) grupos.set(i.grupo, []);
        if (grupos.get(i.grupo).length < 8) grupos.get(i.grupo).push(i);
      });
      const ordem = Array.from(grupos.keys()).sort((a, b) => ORDEM_GRUPOS.indexOf(a) - ORDEM_GRUPOS.indexOf(b));
      res.innerHTML = ordem.map((gr) => `<p class="busca-grupo" id="bg-${slug(gr)}">${esc(tr(gr))}</p><ul role="listbox" aria-labelledby="bg-${slug(gr)}">${grupos.get(gr).map((i) => `<li><a role="option" aria-selected="false" href="${esc(i.href)}"${externo(i.href) ? ' target="_blank" rel="noopener"' : ''}>${marcar(i.t, termos)}${i.s ? `<span class="s">${esc(i.s)}</span>` : ''}</a></li>`).join('')}</ul>`).join('');
    };
    const abrir = async () => {
      if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
      campo.focus();
      campo.select();
      mostrar();
      if (!indiceBusca) {
        try { indiceBusca = await montarIndice(); } catch (e) { res.innerHTML = `<p class="busca-dica">${esc(e.message || tr('Não foi possível carregar a busca.'))}</p>`; return; }
        mostrar();
      }
    };
    const fechar = () => { if (dlg.open) dlg.close(); };
    $$('[data-abrir-busca]').forEach((b) => b.addEventListener('click', abrir));
    D.addEventListener('click', (ev) => { if (ev.target.closest('#conteudo [data-abrir-busca]')) abrir(); });
    $('.busca-fechar', dlg).addEventListener('click', fechar);
    dlg.addEventListener('click', (ev) => { if (ev.target === dlg) fechar(); });
    campo.addEventListener('input', mostrar);
    campo.addEventListener('keydown', (ev) => {
      const links = $$('a[role="option"]', res);
      if (!links.length) return;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        selecionado = ev.key === 'ArrowDown' ? Math.min(links.length - 1, selecionado + 1) : Math.max(0, selecionado - 1);
        links.forEach((a, k) => a.setAttribute('aria-selected', String(k === selecionado)));
        links[selecionado].scrollIntoView({ block: 'nearest' });
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        (links[Math.max(0, selecionado)]).click();
      }
    });
    res.addEventListener('click', (ev) => { if (ev.target.closest('a')) setTimeout(fechar, 0); });
    D.addEventListener('keydown', (ev) => {
      const digitando = ev.target.closest && ev.target.closest('input, textarea, select, [contenteditable="true"]');
      if ((ev.key === 'k' || ev.key === 'K') && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); abrir(); }
      else if (ev.key === '/' && !digitando && !dlg.open) { ev.preventDefault(); abrir(); }
    });
  }

  /* ------------------------------------------------------------------------
     Montagem da página
     ------------------------------------------------------------------------ */
  function rotaAtual() {
    if (PREVIA) {
      let h = location.hash.replace(/^#\/?/, '');
      let idioma = 'pt';
      const m = /^(en|es)(?:\/|$)(.*)$/.exec(h);
      if (m) { idioma = m[1]; h = m[2]; }
      const [p, qs] = h.split('?');
      return { p: PAGINAS[p] ? p : (p ? 'nao-encontrada' : 'inicio'), consulta: new URLSearchParams(qs || ''), idioma };
    }
    const p = D.body.getAttribute('data-pagina') || 'inicio';
    return { p: PAGINAS[p] ? p : 'nao-encontrada', consulta: new URLSearchParams(location.search), idioma: IDIOMA };
  }
  let montagem = 0;
  async function montar(primeiraVez) {
    const minha = ++montagem;
    const { p, consulta, idioma } = rotaAtual();
    if (idioma !== IDIOMA) { IDIOMA = idioma; aplicarIdioma(); }
    const main = $('#conteudo');
    /* Na publicação, cada página recebe o conteúdo já pronto (data-pronto), para buscadores e
       para quem está sem JavaScript. Ele fica à vista até a versão com os dados atuais aparecer. */
    const pronto = main.hasAttribute('data-pronto');
    main.removeAttribute('data-pronto');
    const espera = setTimeout(() => { if (minha === montagem && !pronto) main.innerHTML = `<div class="envelope carregando-msg">${esc(tr('Carregando…'))}</div>`; }, 450);
    main.setAttribute('aria-busy', 'true');
    try {
      const conteudo = await RENDER[p](consulta);
      if (minha !== montagem) return;
      clearTimeout(espera);
      main.innerHTML = emTexto(conteudo);
      if (PREVIA) D.title = p === 'inicio' ? tr('PPG em Neurologia e Neurociências – UFF') : `${tr(PAGINAS[p].t)} | ${nomeSite()}`;
      marcarMenu(p);
      atualizarSeletor(p, consulta);
      cuidarDeRetratos(main);
      if (DEPOIS[p]) await DEPOIS[p](main, consulta);
      const alvo = consulta.get('ir') || (!PREVIA && location.hash ? decodeURIComponent(location.hash.slice(1)) : '');
      const el = alvo ? D.getElementById(alvo) : null;
      if (el) {
        el.scrollIntoView({ block: 'start' });
        const realce = el.closest('li') || el;
        realce.classList.add('realce');
      } else if (!primeiraVez) {
        window.scrollTo(0, 0);
        const h1 = $('h1', main);
        if (h1) h1.focus({ preventScroll: true });
      }
    } catch (e) {
      clearTimeout(espera);
      console.error(e);
      const msg = e instanceof ErroDados ? e.message : tr('Ocorreu um erro ao montar esta página.');
      const local = location.protocol === 'file:' && !PREVIA;
      main.innerHTML = `<div class="envelope"><div class="erro" role="alert"><h2>${esc(tr('Não foi possível mostrar esta página'))}</h2><p>${esc(msg)}</p>${local ? `<p>${tr('Os arquivos do site precisam ser abertos por um endereço da web (por exemplo, o do GitHub Pages). Para ver no computador, use o arquivo <strong>previa.html</strong>.')}</p>` : ''}<p>${esc(tr('Se o problema continuar, escreva para a secretaria do programa.'))}</p></div></div>`;
    } finally {
      main.removeAttribute('aria-busy');
    }
  }

  /* VLibras, o tradutor de português para Libras do governo federal. Só nas páginas em
     português (é o idioma que ele traduz) e depois que a página já foi montada. */
  function iniciarVLibras(g) {
    if (PREVIA || IDIOMA !== 'pt' || !g || g.vlibras === false || D.querySelector('[vw]')) return;
    const caixa = D.createElement('div');
    caixa.setAttribute('vw', '');
    caixa.className = 'enabled';
    caixa.innerHTML = '<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
    D.body.appendChild(caixa);
    const s = D.createElement('script');
    s.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
    s.async = true;
    s.onload = () => {
      try {
        const antes = window.onload;
        new window.VLibras.Widget('https://vlibras.gov.br/app');
        /* O widget se monta no evento "load" da janela. Se ele já aconteceu, é repetido. */
        if (D.readyState === 'complete') {
          if (typeof window.onload === 'function' && window.onload !== antes) window.onload();
          else window.dispatchEvent(new Event('load'));
        }
      } catch (e) { console.warn('VLibras:', e); }
    };
    s.onerror = () => caixa.remove();
    D.body.appendChild(s);
  }

  function iniciar() {
    iniciarMenu();
    iniciarBusca();
    completarMoldura();
    D.addEventListener('click', (ev) => {
      const b = ev.target.closest('.copiar[data-copiar]');
      if (b) copiar(b.dataset.copiar);
    });
    if (PREVIA) {
      D.addEventListener('click', (ev) => {
        const a = ev.target.closest('a[href^="#"]');
        if (!a || a.getAttribute('href').startsWith('#/')) return;
        const id = decodeURIComponent(a.getAttribute('href').slice(1));
        const el = id && D.getElementById(id);
        ev.preventDefault();
        if (el) {
          el.scrollIntoView({ block: 'start' });
          if (el.tabIndex < 0 && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA|H1)$/.test(el.tagName)) el.setAttribute('tabindex', '-1');
          el.focus({ preventScroll: true });
        }
      });
      window.addEventListener('hashchange', () => montar(false));
    }
    montar(true).then(() => dados('geral')).then(iniciarVLibras).catch(() => {});
  }

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
