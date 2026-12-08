(function () {
  'use strict';

  var TEL = 'tel:02-6956-8141';
  var KAKAO = 'https://pf.kakao.com/_QVxnxmn/chat';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function buildBar() {
    if (document.querySelector('.ui-bar')) return;

    var top = el('button', 'ui-top', 'TOP');
    top.type = 'button';
    top.setAttribute('aria-label', '맨 위로');
    top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    var bar = el('div', 'ui-bar');
    bar.setAttribute('aria-label', '상담 바로가기');
    var tel = el('a', 'ui-bar-tel', '02-6956-8141');
    tel.href = TEL;
    var kakao = el('a', 'ui-bar-kakao', '카카오톡 상담');
    kakao.href = KAKAO;
    kakao.target = '_blank';
    kakao.rel = 'noopener';
    bar.appendChild(tel);
    bar.appendChild(kakao);

    document.body.appendChild(bar);
    document.body.appendChild(top);

    var on = false;
    function sync() {
      var show = window.scrollY > 320;
      if (show === on) return;
      on = show;
      bar.classList.toggle('is-on', show);
      top.classList.toggle('is-on', show);
    }
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  }

  function buildMenu() {
    var nav = document.querySelector('.nav');
    if (!nav || document.querySelector('.ui-menu-btn')) return;

    var btn = el('button', 'ui-menu-btn');
    btn.type = 'button';
    btn.setAttribute('aria-label', '메뉴 열기');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'ui-menu');
    btn.innerHTML = '<span></span><span></span><span></span>';
    var act = document.querySelector('.hd-act');
    (act || document.querySelector('.hd-in')).appendChild(btn);

    var panel = el('div', 'ui-menu');
    panel.id = 'ui-menu';
    panel.hidden = true;

    var topBar = el('div', 'ui-menu-top');
    var brand = el('span', 'ui-menu-brand', '드림종합법률세무사무소');
    var close = el('button', 'ui-menu-close');
    close.type = 'button';
    close.setAttribute('aria-label', '메뉴 닫기');
    close.innerHTML = '<span></span><span></span>';
    topBar.appendChild(brand);
    topBar.appendChild(close);

    var inner = el('nav', 'ui-menu-nav');
    inner.setAttribute('aria-label', '주요 메뉴');
    var links = nav.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) {
      var a = links[i].cloneNode(true);
      if (links[i].getAttribute('aria-current')) {
        a.setAttribute('aria-current', 'page');
      }
      inner.appendChild(a);
    }

    var contact = el('div', 'ui-menu-contact');
    var row1 = el('a', 'ui-menu-row');
    row1.href = TEL;
    row1.innerHTML = '<span>전화 상담</span><span class="ui-menu-num">02-6956-8141</span>';
    var row2 = el('a', 'ui-menu-row ka');
    row2.href = KAKAO;
    row2.target = '_blank';
    row2.rel = 'noopener';
    row2.innerHTML = '<span>카카오톡 상담</span><span class="ui-menu-go" aria-hidden="true">↗</span>';
    var row3 = el('a', 'ui-menu-row');
    row3.href = 'contact.html#apply';
    row3.innerHTML = '<span>상담 신청서</span><span class="ui-menu-go" aria-hidden="true">→</span>';
    contact.appendChild(row1);
    contact.appendChild(row2);
    contact.appendChild(row3);

    panel.appendChild(topBar);
    panel.appendChild(inner);
    panel.appendChild(contact);
    document.body.appendChild(panel);

    var open = false;
    var savedY = 0;
    function setOpen(next) {
      if (next === open) return;
      // 메뉴를 열면 html에 overflow:hidden이 걸려 스크롤 위치가 0으로 밀리므로,
      // 열기 전 위치를 기억했다가 닫을 때 되돌린다.
      if (next) savedY = window.pageYOffset || document.documentElement.scrollTop || 0;
      open = next;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      document.documentElement.classList.toggle('ui-menu-open', open);
      if (open) {
        panel.classList.add('is-on');
      } else {
        panel.classList.remove('is-on');
        if (savedY) window.scrollTo(0, savedY);
      }
    }
    btn.addEventListener('click', function () { setOpen(!open); });
    close.addEventListener('click', function () { setOpen(false); });
    panel.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && open) setOpen(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 640 && open) setOpen(false);
    });
  }

  function start() {
    buildBar();
    buildMenu();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
