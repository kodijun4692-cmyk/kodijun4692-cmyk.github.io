/* 계산 서버 호출 도우미 — 드림 간편계산기
 *
 * 계산식은 이 파일에 없습니다. 화면은 입력값만 보내고 결과 숫자를 받아 그립니다.
 * 서버: Cloudflare Worker 'dreamtax-calc-api'
 *   - https://dreamtaxlaw.com/calc/api/calc   (계산기 페이지)
 *   - https://calc.dreamtaxlaw.com/api/calc    (계산기 전용 주소)
 */
var CalcAPI = (function () {
  'use strict';

  var host = String(location.hostname || '').toLowerCase();
  var PATH = (host === 'calc.dreamtaxlaw.com') ? '/api/calc' : '/calc/api/calc';

  function request(type, params) {
    return fetch(PATH, {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: type, params: params || {} })
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (json) {
      if (!json || json.ok !== true) throw new Error('API');
      return json.data;
    });
  }

  var errorShown = false;
  function showError() {
    if (errorShown) return;
    errorShown = true;
    var box = document.createElement('div');
    box.setAttribute('role', 'status');
    box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;' +
      'background:#B3261E;color:#fff;font:600 14px/1.45 system-ui,-apple-system,"Malgun Gothic",sans-serif;' +
      'padding:12px 14px;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.25);text-align:center';
    box.textContent = '계산 서버에 연결하지 못했습니다. 잠시 뒤 다시 입력해 주세요.';
    document.body.appendChild(box);
    setTimeout(function () { box.parentNode && box.parentNode.removeChild(box); errorShown = false; }, 6000);
  }

  /* getParams: 지금 화면 상태로 요청 본문을 만드는 함수 (보내는 시점의 값 사용)
     draw: 결과 data 로 화면을 그리는 함수

     - delay 를 주면 그만큼 입력이 멈추기를 기다린다(글자 입력용).
     - delay 없이 부르면 바로 보내되, 앞 요청이 아직 오가는 중이면 마지막 값만 남겨 두었다가
       끝나는 대로 보낸다(슬라이더를 끄는 동안에도 숫자가 따라오게).
     - 늦게 도착한 이전 응답은 버리고, 실패하면 한 번만 다시 시도한다. */
  function bind(type, draw) {
    var timer = null, ticket = 0, retried = false, inFlight = false, waiting = null;

    function run(getParams) {
      var mine = ++ticket;
      inFlight = true;
      request(type, getParams()).then(function (data) {
        inFlight = false;
        if (mine === ticket) {
          retried = false;
          draw(data);
        }
        flush();
      }, function () {
        inFlight = false;
        if (mine !== ticket) { flush(); return; }
        if (!retried) {
          retried = true;
          setTimeout(function () {
            if (mine === ticket) { inFlight = true; run(getParams); }
          }, 700);
        } else {
          showError();
          flush();
        }
      });
    }

    function flush() {
      if (!waiting) return;
      var g = waiting;
      waiting = null;
      run(g);
    }

    return {
      request: function (getParams, delay) {
        if (delay) {
          if (timer) clearTimeout(timer);
          timer = setTimeout(function () { timer = null; run(getParams); }, delay);
          return;
        }
        if (timer) { clearTimeout(timer); timer = null; }
        if (inFlight) { waiting = getParams; return; }
        run(getParams);
      }
    };
  }

  return { path: PATH, request: request, bind: bind };
})();
