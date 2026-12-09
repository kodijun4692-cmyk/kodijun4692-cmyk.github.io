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

  /* getParams: 지금 화면 상태로 요청 본문을 만드는 함수 (호출 시점 값 사용)
     draw: 결과 data 로 화면을 그리는 함수
     늦게 도착한 이전 응답은 버리고, 실패하면 한 번만 다시 시도한다. */
  function bind(type, draw) {
    var timer = null, ticket = 0, retried = false;

    function send(getParams) {
      var mine = ++ticket;
      request(type, getParams()).then(function (data) {
        if (mine !== ticket) return;
        retried = false;
        draw(data);
      }, function () {
        if (mine !== ticket) return;
        if (!retried) {
          retried = true;
          setTimeout(function () { if (mine === ticket) send(getParams); }, 700);
        } else {
          showError();
        }
      });
    }

    return {
      /* delay(ms) 뒤에 한 번만 보낸다. delay 0/생략이면 바로. */
      request: function (getParams, delay) {
        if (timer) { clearTimeout(timer); timer = null; }
        if (delay) {
          timer = setTimeout(function () { timer = null; send(getParams); }, delay);
        } else {
          send(getParams);
        }
      }
    };
  }

  return { path: PATH, request: request, bind: bind };
})();
