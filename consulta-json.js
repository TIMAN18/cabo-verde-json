/*
 * Cliente do ficheiro JSON aninhado (sem PHP).
 * Faz UM pedido GET a cabo_verde.json e depois navega na árvore em memória:
 *   { meta: {...}, ilhas: [ { id, nome, concelhos: [ { ..., freguesias: [ { ..., zonas: [ { ..., lugares: [...] } ] } ] } ] } ] }
 */
(function () {
  'use strict';

  var CHAVES = ['concelhos', 'freguesias', 'zonas', 'lugares'];   // chave dos filhos de cada nível

  var inputUrl = document.getElementById('url');
  var log = document.getElementById('log');
  var saida = document.getElementById('saida');
  var selects = Array.prototype.slice.call(document.querySelectorAll('#niveis select'));
  var listas = [];     // listas[i] = nós que o select i está a mostrar
  var pedido = 0;      // ignora respostas antigas

  function registar(texto, ok) {
    var li = document.createElement('li');
    li.className = ok ? 'ok' : 'ko';
    li.textContent = texto;
    log.insertBefore(li, log.firstChild);
    while (log.children.length > 8) { log.removeChild(log.lastChild); }
  }

  function mostrar(no) {
    var linhas = JSON.stringify(no, null, 2).split('\n');
    saida.textContent = linhas.length > 40
      ? linhas.slice(0, 40).join('\n') + '\n… (+' + (linhas.length - 40) + ' linhas)'
      : linhas.join('\n');
  }

  function repor(sel, texto, desativar) {
    sel.innerHTML = '';
    var o = document.createElement('option');
    o.value = ''; o.textContent = texto;
    sel.appendChild(o);
    sel.disabled = desativar;
  }
  function limparAPartir(i) {
    for (var j = i; j < selects.length; j++) {
      listas[j] = [];
      repor(selects[j], selects[j].getAttribute('data-vazio'), true);
    }
  }

  function encher(i, nos) {
    var sel = selects[i];
    listas[i] = nos;
    if (!nos.length) { repor(sel, '(sem registos)', true); return; }
    var ordenados = i === 0 ? nos : nos.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt'); });
    repor(sel, sel.getAttribute('data-vazio'), false);
    ordenados.forEach(function (no) {
      var o = document.createElement('option');
      o.value = no.id; o.textContent = no.nome;
      sel.appendChild(o);
    });
  }

  selects.forEach(function (sel, i) {
    sel.addEventListener('change', function () {
      limparAPartir(i + 1);
      if (!sel.value) { return; }
      var no = listas[i].filter(function (n) { return n.id === sel.value; })[0];
      if (!no) { return; }
      var filhos = i < CHAVES.length ? no[CHAVES[i]] : null;
      registar('(memória) ' + sel.getAttribute('data-nivel') + ' ' + no.id + ' → sem novo pedido ao servidor', true);
      mostrar(no);
      if (filhos) { encher(i + 1, filhos); }
    });
  });

  function carregar() {
    var url = inputUrl.value.trim() || 'data/cabo_verde.json';
    var meu = ++pedido, t0 = Date.now();
    limparAPartir(0);
    repor(selects[0], 'A carregar…', true);
    saida.textContent = 'A aguardar resposta…';

    fetch(url).then(function (resp) {
      if (!resp.ok) { throw { estado: resp.status + ' ' + (resp.statusText || '') }; }
      return resp.text();
    }).then(function (texto) {
      var dados = JSON.parse(texto);
      if (!dados || !Array.isArray(dados.ilhas)) { throw { estado: 'formato inesperado (falta «ilhas»)' }; }
      if (meu !== pedido) { return; }
      registar('GET ' + url + '  →  200 OK · ' + (Date.now() - t0) + ' ms · ' + (texto.length / 1024).toFixed(0) + ' KB', true);
      saida.textContent = JSON.stringify(dados.meta || {}, null, 2) + '\n\nEscolhe uma ilha para ver os dados.';
      encher(0, dados.ilhas);
    }).catch(function (e) {
      if (meu !== pedido) { return; }
      registar('GET ' + url + '  →  ' + ((e && e.estado) || 'falhou (endereço errado, offline ou sem CORS?)'), false);
      repor(selects[0], 'Erro ao carregar', true);
      saida.textContent = 'Não foi possível ler o ficheiro.';
    });
  }

  document.getElementById('carregar').addEventListener('click', carregar);
  carregar();
})();
