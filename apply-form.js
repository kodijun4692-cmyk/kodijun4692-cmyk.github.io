/**
 * 드림 홈페이지 상담 신청서 (첫 화면 하단 · 상담 안내)
 *
 * 접수는 계산기 신청서(/calc/apply)와 같은 Google Apps Script 웹앱으로 보냅니다.
 * 시트 '신청접수' 열: A 접수시각 · B 계산기종류 · C 이름 · D 연락처 · E 상담내용
 *                    · F 계산결과 · G 접수번호 · H 처리상태 · I 담당
 * 문의 종류는 B열에 '세무 상담 · 홈페이지' 처럼 들어가고,
 * 이메일로 적은 연락처는 D열에 그대로 들어갑니다.
 */
(function () {
  'use strict';

  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbzIHHKEeQ4ggiGjLHcnDuzCrMxxxvX7e996xOqalvKPX7LkTvR6AuMO_wKf9dO3MhzARA/exec';

  var form = document.getElementById('applyForm');
  if (!form) return;

  var nameEl = document.getElementById('afName');
  var contactEl = document.getElementById('afContact');
  var msgEl = document.getElementById('afMsg');
  var hpEl = document.getElementById('afHp');
  var consentEl = document.getElementById('afConsent');
  var consentWrap = document.getElementById('afConsentWrap');
  var msgBox = document.getElementById('afMsgBox');
  var sendBtn = document.getElementById('afSend');
  var doneBox = document.getElementById('afDone');
  var noEl = document.getElementById('afNo');
  var sending = false;

  function digits(v) {
    return String(v || '').replace(/[^0-9]/g, '');
  }
  function pickedKind() {
    var el = form.querySelector('input[name="kind"]:checked');
    return el ? el.value : '';
  }
  function showError(text) {
    msgBox.textContent = text;
    msgBox.className = 'af-msg show';
    /* 안내는 버튼 바로 위에 있다. 화면 밖이면 보이는 자리로 당겨 온다. */
    try { msgBox.scrollIntoView({ block: 'nearest' }); } catch (e) {}
  }
  function fail(text, el) {
    showError(text);
    if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  }
  function clearError() {
    msgBox.textContent = '';
    msgBox.className = 'af-msg';
    consentWrap.classList.remove('err');
  }
  function okContact(v) {
    v = String(v || '').trim();
    if (v.indexOf('@') >= 0) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    }
    return digits(v).length >= 9;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function makeNo() {
    var d = new Date();
    var ymd = String(d.getFullYear()).slice(2) + pad2(d.getMonth() + 1) + pad2(d.getDate());
    var rnd = String(Math.floor(Math.random() * 9000) + 1000);
    return '드림-' + ymd + '-' + rnd;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    clearError();

    var name = nameEl.value.trim();
    var contact = contactEl.value.trim();
    var kind = pickedKind();
    var msg = msgEl.value.trim();

    if (!name) { fail('성함이나 상호를 적어 주세요.', nameEl); return; }
    if (!contact) { fail('연락처를 적어 주세요.', contactEl); return; }
    if (!okContact(contact)) {
      fail('연락처를 정확히 적어 주세요. 전화번호나 이메일 주소를 적어 주시면 됩니다.', contactEl);
      return;
    }
    if (!kind) { fail('문의 종류를 골라 주세요.', null); return; }
    if (!msg) { fail('문의 내용을 적어 주세요.', msgEl); return; }
    /* 허니팟: 사람에게는 보이지 않는 칸. 채워졌으면 조용히 끝낸다. */
    if (hpEl.value) return;
    if (!consentEl.checked) {
      consentWrap.classList.add('err');
      fail('개인정보 수집·이용에 동의해 주세요.', consentEl);
      return;
    }

    /* 유입 채널(인스타그램·네이버 블로그·카카오채널·유튜브 등)은 시트 열을 늘리지 않고
       상담 내용 맨 끝 줄에 '[유입: 인스타그램]' 꼴로 붙인다. (calc/src-track.js 가 기억해 둔 값) */
    var srcTag = '';
    try { srcTag = (window.DreamSrc && typeof window.DreamSrc.tag === 'function') ? window.DreamSrc.tag() : ''; } catch (err) {}

    var payload = {
      no: makeNo(),
      name: name,
      tel: contact,
      msg: msg + (srcTag ? '\n' + srcTag : ''),
      calc: kind + ' · 홈페이지',
      result: '',
      hp: ''
    };

    sending = true;
    sendBtn.disabled = true;
    sendBtn.textContent = '보내는 중…';

    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
    var opts = {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    };
    if (ctrl) opts.signal = ctrl.signal;

    fetch(ENDPOINT, opts).then(function () {
      if (timer) clearTimeout(timer);
      sending = false;
      form.hidden = true;
      noEl.textContent = payload.no;
      doneBox.hidden = false;
      try { doneBox.scrollIntoView({ block: 'center' }); } catch (err) {}
      try { gtag('event', 'apply_submit', { calc: payload.calc }); } catch (err) {}
    }, function () {
      if (timer) clearTimeout(timer);
      sending = false;
      sendBtn.disabled = false;
      sendBtn.textContent = '상담 신청 보내기';
      showError('전송하지 못했습니다. 잠시 후 다시 시도하시거나 02-6956-8141로 연락 주세요.');
    });
  });
})();
