/* =========================================================
   Agendamento — modal em 5 etapas + mensagem para WhatsApp
   Sem backend: nada é armazenado; os dados vivem só na memória da aba.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Configuração (editar aqui) ---------- */
  var CONFIG = {
    whatsapp: '5571996479525',            // +55 71 99647-9525 (DDD 71 + 9º dígito)
    modalidades: [                         // CONFIRMAR com a Ana quais formatos ela atende
      { id: 'online', titulo: 'Consulta online', desc: 'Por videochamada, de onde você estiver.',
        ico: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>' },
      { id: 'presencial', titulo: 'Consulta presencial', desc: 'Atendimento no consultório.',
        ico: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>' },
      { id: 'orientacao', titulo: 'Ainda não sei', desc: 'Quero que a Ana me oriente sobre o melhor formato.',
        ico: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7"/><path d="M12 17h.01"/>' }
    ],
    horarios: [
      { grupo: 'Manhã', itens: ['08:00', '09:00', '10:00', '11:00'] },
      { grupo: 'Tarde', itens: ['13:00', '14:00', '15:00', '16:00', '17:00'] },
      { grupo: 'Noite', itens: ['18:00', '19:00'] }
    ],
    diasBloqueados: [],                    // ex.: [0] bloqueia domingos (0 = dom ... 6 = sáb)
    mesesAFrente: 6
  };

  var TITULOS = {
    1: 'Como você prefere ser atendida?',
    2: 'Qual data e horário são melhores?',
    3: 'Como podemos falar com você?',
    4: 'Confira a sua solicitação',
    5: 'Pronto para enviar'
  };
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  var SEMANA_CURTA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  var dlg = document.querySelector('[data-bk]');
  if (!dlg) return;
  var $ = function (s, ctx) { return (ctx || dlg).querySelector(s); };
  var $$ = function (s, ctx) { return Array.prototype.slice.call((ctx || dlg).querySelectorAll(s)); };

  var state = { step: 1, modalidade: null, data: null, horario: null, nome: '', telefone: '' };
  var today = startOfDay(new Date());
  var view = { y: today.getFullYear(), m: today.getMonth() };
  var lastTrigger = null;

  var els = {
    title: $('[data-bk-title]'),
    live: $('[data-bk-live]'),
    back: $('[data-bk-back]'),
    next: $('[data-bk-next]'),
    send: $('[data-bk-send]'),
    steps: $$('[data-step]'),
    prog: $$('[data-pstep]'),
    nome: $('#bk-nome'),
    tel: $('#bk-tel'),
    grid: $('[data-cal-grid]'),
    month: $('[data-cal-month]'),
    prev: $('[data-cal-prev]'),
    nextM: $('[data-cal-next]'),
    review: $('[data-review]'),
    msg: $('[data-bk-msg]')
  };

  /* ---------- Utilidades ---------- */
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function sameDay(a, b) { return a && b && a.getTime() === b.getTime(); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmtData(d) { return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' (' + SEMANA[d.getDay()] + ')'; }
  function modalidadeTitulo() {
    var m = CONFIG.modalidades.filter(function (x) { return x.id === state.modalidade; })[0];
    return m ? m.titulo : '';
  }
  function setErr(key, msg) {
    var el = $('[data-err="' + key + '"]');
    if (el) el.textContent = msg || '';
  }
  function announce(t) { els.live.textContent = ''; setTimeout(function () { els.live.textContent = t; }, 30); }

  /* ---------- Etapa 1: modalidades ---------- */
  var optsBox = $('[data-modalities]');
  optsBox.innerHTML = CONFIG.modalidades.map(function (m) {
    return '<label class="opt"><input type="radio" name="modalidade" value="' + m.id + '">' +
      '<span class="opt__ico"><svg viewBox="0 0 24 24" aria-hidden="true">' + m.ico + '</svg></span>' +
      '<span><span class="opt__t">' + m.titulo + '</span><span class="opt__d">' + m.desc + '</span></span>' +
      '<span class="opt__check" aria-hidden="true"></span></label>';
  }).join('');
  optsBox.addEventListener('change', function (e) {
    if (e.target.name === 'modalidade') { state.modalidade = e.target.value; setErr('modalidade'); }
  });

  /* ---------- Etapa 2: calendário ---------- */
  function maxMonth() {
    var d = new Date(today.getFullYear(), today.getMonth() + CONFIG.mesesAFrente, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  }
  function isDisabled(d) {
    return d < today || CONFIG.diasBloqueados.indexOf(d.getDay()) !== -1;
  }
  function renderCal(focusDate) {
    var first = new Date(view.y, view.m, 1);
    var days = new Date(view.y, view.m + 1, 0).getDate();
    els.month.textContent = MESES[view.m] + ' ' + view.y;
    els.prev.disabled = view.y === today.getFullYear() && view.m === today.getMonth();
    var mx = maxMonth();
    els.nextM.disabled = view.y === mx.y && view.m === mx.m;

    var html = SEMANA_CURTA.map(function (w, i) { return '<span class="cal__wd" role="columnheader" aria-label="' + SEMANA[i] + '">' + w + '</span>'; }).join('');
    for (var p = 0; p < first.getDay(); p++) html += '<span class="cal__pad" aria-hidden="true"></span>';

    // dia focável: selecionado neste mês > hoje > primeiro dia habilitado
    var focusable = null;
    for (var i = 1; i <= days; i++) {
      var d = new Date(view.y, view.m, i);
      if (isDisabled(d)) continue;
      if (state.data && sameDay(d, state.data)) { focusable = i; break; }
      if (focusable === null) focusable = i;
    }
    if (focusDate && focusDate.getMonth() === view.m && !isDisabled(focusDate)) focusable = focusDate.getDate();

    for (var j = 1; j <= days; j++) {
      var dd = new Date(view.y, view.m, j);
      var dis = isDisabled(dd);
      var sel = state.data && sameDay(dd, state.data);
      var label = j + ' de ' + MESES[view.m] + ', ' + SEMANA[dd.getDay()] + (sameDay(dd, today) ? ', hoje' : '') + (dis ? ', indisponível' : '');
      html += '<button type="button" class="cal__day' + (sameDay(dd, today) ? ' is-today' : '') + '" role="gridcell" data-day="' + j + '"' +
        ' aria-label="' + label + '" aria-selected="' + (sel ? 'true' : 'false') + '"' +
        (dis ? ' disabled' : '') + ' tabindex="' + (j === focusable ? '0' : '-1') + '">' + j + '</button>';
    }
    els.grid.innerHTML = html;
    if (focusDate) {
      var b = els.grid.querySelector('[data-day="' + focusDate.getDate() + '"]');
      if (b && !b.disabled) b.focus();
    }
  }
  function goMonth(delta, focusDate) {
    var d = new Date(view.y, view.m + delta, 1);
    var mx = maxMonth();
    if (d < new Date(today.getFullYear(), today.getMonth(), 1)) return false;
    if (d > new Date(mx.y, mx.m, 1)) return false;
    view.y = d.getFullYear(); view.m = d.getMonth();
    renderCal(focusDate);
    return true;
  }
  els.prev.addEventListener('click', function () { goMonth(-1); });
  els.nextM.addEventListener('click', function () { goMonth(1); });
  els.grid.addEventListener('click', function (e) {
    var b = e.target.closest('.cal__day');
    if (!b || b.disabled) return;
    state.data = new Date(view.y, view.m, +b.dataset.day);
    setErr('data');
    renderCal(state.data);
    announce('Data selecionada: ' + fmtData(state.data));
  });
  els.grid.addEventListener('keydown', function (e) {
    var b = e.target.closest('.cal__day');
    if (!b) return;
    var cur = new Date(view.y, view.m, +b.dataset.day);
    var map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    var target = null;
    if (map[e.key] !== undefined) target = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + map[e.key]);
    else if (e.key === 'Home') target = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() - cur.getDay());
    else if (e.key === 'End') target = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + (6 - cur.getDay()));
    else if (e.key === 'PageUp') target = new Date(cur.getFullYear(), cur.getMonth() - 1, Math.min(cur.getDate(), 28));
    else if (e.key === 'PageDown') target = new Date(cur.getFullYear(), cur.getMonth() + 1, Math.min(cur.getDate(), 28));
    else return;
    e.preventDefault();
    if (target < today) return;
    var mx = maxMonth();
    if (target > new Date(mx.y, mx.m + 1, 0)) return;
    if (target.getMonth() !== view.m || target.getFullYear() !== view.y) {
      view.y = target.getFullYear(); view.m = target.getMonth();
    }
    renderCal(target);
    if (isDisabled(target)) {
      var bt = els.grid.querySelector('[data-day="' + target.getDate() + '"]');
      if (bt) { bt.removeAttribute('disabled'); bt.focus(); bt.setAttribute('disabled', ''); }
    }
  });

  // horários
  var timesBox = $('[data-times]');
  timesBox.innerHTML = CONFIG.horarios.map(function (g) {
    return '<div class="times__group" role="group" aria-label="' + g.grupo + '"><span class="times__g">' + g.grupo + '</span><div class="times__row">' +
      g.itens.map(function (h) { return '<button type="button" class="chip" aria-pressed="false" data-time="' + h + '">' + h + '</button>'; }).join('') +
      '</div></div>';
  }).join('');
  timesBox.addEventListener('click', function (e) {
    var c = e.target.closest('[data-time]');
    if (!c) return;
    state.horario = c.dataset.time;
    $$('[data-time]', timesBox).forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
    setErr('horario');
  });

  /* ---------- Etapa 3: dados ---------- */
  function maskTel(v) {
    var d = v.replace(/\D/g, '');
    if (d.indexOf('55') === 0 && d.length > 11) d = d.slice(2);
    d = d.slice(0, 11);
    if (d.length === 0) return '';
    if (d.length <= 2) return '(' + d;
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }
  els.tel.addEventListener('input', function () {
    var before = els.tel.value;
    els.tel.value = maskTel(before);
    state.telefone = els.tel.value;
    if (els.tel.getAttribute('aria-invalid') === 'true') validateTel();
  });
  els.nome.addEventListener('input', function () {
    state.nome = els.nome.value;
    if (els.nome.getAttribute('aria-invalid') === 'true') validateNome();
  });
  function validateNome() {
    var v = els.nome.value.trim().replace(/\s+/g, ' ');
    var ok = v.length >= 3 && /\s/.test(v) && /^[A-Za-zÀ-ÿ' .-]+$/.test(v);
    var msg = !v ? 'Informe seu nome completo.' : !ok ? 'Digite nome e sobrenome, apenas com letras.' : '';
    els.nome.setAttribute('aria-invalid', msg ? 'true' : 'false');
    setErr('nome', msg);
    if (!msg) state.nome = v;
    return !msg;
  }
  function validateTel() {
    var d = els.tel.value.replace(/\D/g, '');
    var msg = '';
    if (!d) msg = 'Informe seu telefone com DDD.';
    else if (d.length < 10) msg = 'Número incompleto. Use DDD + número.';
    else if (d.length === 11 && d[2] !== '9') msg = 'Celular com 11 dígitos deve começar com 9 após o DDD.';
    else if (+d.slice(0, 2) < 11) msg = 'DDD inválido.';
    els.tel.setAttribute('aria-invalid', msg ? 'true' : 'false');
    setErr('telefone', msg);
    return !msg;
  }
  els.nome.addEventListener('blur', function () { if (els.nome.value) validateNome(); });
  els.tel.addEventListener('blur', function () { if (els.tel.value) validateTel(); });
  [els.nome, els.tel].forEach(function (inp) {
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); next(); } });
  });

  /* ---------- Etapa 4: revisão ---------- */
  function renderReview() {
    var rows = [
      ['Nome', state.nome, 3, 'bk-nome'],
      ['Telefone', state.telefone, 3, 'bk-tel'],
      ['Atendimento', modalidadeTitulo(), 1],
      ['Data desejada', fmtData(state.data), 2],
      ['Horário', state.horario + ' (preferência)', 2]
    ];
    els.review.innerHTML = rows.map(function (r) {
      return '<div><dt>' + r[0] + '</dt><dd>' + escapeHtml(r[1]) + '</dd><button type="button" data-goto="' + r[2] + '"' + (r[3] ? ' data-focus="' + r[3] + '"' : '') + ' aria-label="Editar ' + r[0].toLowerCase() + '">Editar</button></div>';
    }).join('');
  }
  els.review.addEventListener('click', function (e) {
    var b = e.target.closest('[data-goto]');
    if (!b) return;
    goTo(+b.dataset.goto, b.dataset.focus);
  });
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- Etapa 5: mensagem ---------- */
  function buildMessage() {
    return [
      'Olá, Ana! Tudo bem?',
      'Gostaria de agendar uma consulta nutricional.',
      '',
      'Nome: ' + state.nome,
      'Telefone: ' + state.telefone,
      'Modalidade: ' + modalidadeTitulo(),
      'Data desejada: ' + fmtData(state.data),
      'Horário de preferência: ' + state.horario,
      '',
      'Gostaria de confirmar a disponibilidade para esse atendimento.',
      'Obrigado(a)!'
    ].join('\n');
  }
  function waUrl(msg) { return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(msg); }
  window.__anaBooking = { buildMessage: buildMessage, waUrl: waUrl, state: state };

  /* ---------- Navegação entre etapas ---------- */
  function validate(step) {
    if (step === 1) {
      if (!state.modalidade) { setErr('modalidade', 'Escolha uma opção para continuar.'); var r = $('input[name="modalidade"]'); if (r) r.focus(); return false; }
    }
    if (step === 2) {
      var ok = true;
      if (!state.data) { setErr('data', 'Selecione uma data no calendário.'); ok = false; }
      if (!state.horario) { setErr('horario', 'Escolha um horário de preferência.'); ok = false; }
      if (!ok) { var f = !state.data ? els.grid.querySelector('[tabindex="0"]') : timesBox.querySelector('.chip'); if (f) f.focus(); }
      return ok;
    }
    if (step === 3) {
      var a = validateNome(), b = validateTel();
      if (!a) els.nome.focus(); else if (!b) els.tel.focus();
      return a && b;
    }
    return true;
  }
  function goTo(n, focusId) {
    var back = n < state.step;
    state.step = n;
    els.steps.forEach(function (s) {
      var on = +s.dataset.step === n;
      s.hidden = !on;
      s.classList.toggle('is-back', on && back);
    });
    els.prog.forEach(function (p) {
      var k = +p.dataset.pstep;
      p.classList.toggle('is-done', k < n);
      p.classList.toggle('is-current', k === n);
      if (k === n) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current');
    });
    els.title.textContent = TITULOS[n];
    els.back.disabled = n === 1;
    els.next.hidden = n === 5;
    els.send.hidden = n !== 5;
    els.next.firstChild.nodeValue = n === 4 ? 'Confirmar dados ' : 'Continuar ';

    if (n === 2) {
      if (state.data) { view.y = state.data.getFullYear(); view.m = state.data.getMonth(); }
      renderCal();
    }
    if (n === 4) renderReview();
    if (n === 5) {
      var msg = buildMessage();
      els.msg.textContent = msg;
      els.send.href = waUrl(msg);
    }
    $('.bk__body').scrollTop = 0;
    announce('Etapa ' + n + ' de 5: ' + TITULOS[n]);

    // foco
    setTimeout(function () {
      var target = focusId ? document.getElementById(focusId) : null;
      if (!target) {
        if (n === 1) target = $('input[name="modalidade"]:checked') || $('input[name="modalidade"]');
        if (n === 2) target = els.grid.querySelector('[aria-selected="true"]') || els.grid.querySelector('[tabindex="0"]');
        if (n === 3) target = els.nome;
        if (n === 4) target = els.title;
        if (n === 5) target = els.send;
      }
      if (target) { if (target === els.title) els.title.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
    }, 60);
  }
  function next() {
    if (!validate(state.step)) return;
    if (state.step < 5) goTo(state.step + 1);
  }
  els.next.addEventListener('click', next);
  els.back.addEventListener('click', function () { if (state.step > 1) goTo(state.step - 1); });
  els.send.addEventListener('click', function () {
    // o link abre em nova aba (target=_blank); garante a URL atualizada
    els.send.href = waUrl(buildMessage());
  });

  /* ---------- Abrir / fechar ---------- */
  function open(trigger) {
    lastTrigger = trigger || document.activeElement;
    document.documentElement.classList.add('bk-open');
    if (window.__lenis) window.__lenis.stop();
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    goTo(state.step > 4 ? 4 : state.step);
  }
  function close() {
    if (!dlg.open) return;
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    dlg.classList.add('is-closing');
    setTimeout(function () {
      dlg.classList.remove('is-closing');
      if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
    }, reduce ? 0 : 200);
  }
  dlg.addEventListener('close', function () {
    document.documentElement.classList.remove('bk-open');
    if (window.__lenis) window.__lenis.start();
    var t = lastTrigger;
    setTimeout(function () { if (t && t.focus && t.isConnected) t.focus({ preventScroll: true }); }, 0);
  });
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); }); // ESC com animação
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); }); // clique fora
  $('[data-bk-close]').addEventListener('click', close);
  $('[data-bk-form]').addEventListener('submit', function (e) { e.preventDefault(); next(); });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-book]');
    if (!t) return;
    e.preventDefault();
    document.dispatchEvent(new CustomEvent('book:open'));
    open(t);
  });
  if (location.hash === '#agendar') setTimeout(function () { open(); }, 300);
})();
