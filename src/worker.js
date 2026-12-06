/**
 * dreamtax-calc — 워커 하나로 두 사이트를 서빙합니다.
 *
 *   dreamtaxlaw.com / dreamtaxlaw.co.kr  → 드림 소개(/) + 계산기(/calc/)
 *   ascentplan.co.kr                     → 어센트플랜 주식회사 소개(ascentplan/)
 *
 * wrangler.jsonc 의 assets.run_worker_first 에 적은 경로("/"·"/index.html"·
 * "/style.css"·"/assets/*"·"/privacy")만 이 워커가 먼저 받아 호스트를 보고
 * 갈라 줍니다. 그 밖의 경로는 지금처럼 정적 자산이 그대로 서빙하므로
 * _redirects 의 301 규칙도 종전대로 동작합니다.
 */

const ASCENT_HOSTS = ['ascentplan.co.kr'];
const CALC_HOSTS = ['calc.dreamtaxlaw.com'];

function isCalcHost(host) {
  return CALC_HOSTS.indexOf(host) !== -1;
}

function isAscentHost(host) {
  return ASCENT_HOSTS.indexOf(host) !== -1 || host.endsWith('.ascentplan.co.kr');
}

/** 어센트플랜 도메인에서 어센트플랜 페이지 파일로 바꿔 줄 경로. 아니면 null. */
function ascentAssetPath(pathname) {
  if (pathname === '/' || pathname === '/index.html') return '/ascentplan/index.html';
  if (pathname === '/style.css') return '/ascentplan/style.css';
  if (pathname.startsWith('/assets/')) return '/ascentplan' + pathname;
  if (pathname === '/privacy' || pathname === '/privacy.html') return '/ascentplan/privacy.html';
  return null;
}

/** 조건부 요청(If-None-Match 등)이 살아 있게 헤더는 그대로 넘깁니다. */
function assetRequest(target, url, request) {
  const next = new URL(url.toString());
  next.pathname = target;
  return new Request(next.toString(), {
    method: request.method === 'HEAD' ? 'HEAD' : 'GET',
    headers: request.headers,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    // 계산기 전용 주소(calc.dreamtaxlaw.com): 어떤 경로로 들어와도 /calc/ 아래 계산기를 보여 줍니다.
    if (isCalcHost(host)) {
      const p = url.pathname;
      if (p === '/' || p === '/index.html' || p === '/calc' || p === '/calc/') {
        return env.ASSETS.fetch(assetRequest('/calc/index.html', url, request));
      }
      if (p.startsWith('/calc/')) return env.ASSETS.fetch(request);
      if (p === '/privacy' || p === '/privacy.html') {
        return env.ASSETS.fetch(assetRequest('/calc/privacy.html', url, request));
      }
      if (p === '/style.css') return env.ASSETS.fetch(request);
      return env.ASSETS.fetch(assetRequest('/calc' + p, url, request));
    }

    if (isAscentHost(host)) {
      const target = ascentAssetPath(url.pathname);
      if (target) return env.ASSETS.fetch(assetRequest(target, url, request));
      // 어센트플랜 도메인의 나머지 경로(계산기 등)는 지금처럼 그대로 넘깁니다.
      return env.ASSETS.fetch(request);
    }

    // 드림 도메인에서 이 워커가 먼저 받는 경로는 _redirects 가 적용되지 않으므로
    // 종전 규칙을 여기서 그대로 지켜 줍니다.
    if (url.pathname === '/index.html') {
      return Response.redirect(new URL('/calc/', url).toString(), 301);
    }
    if (url.pathname === '/privacy' || url.pathname === '/privacy.html') {
      return Response.redirect(new URL('/calc/privacy', url).toString(), 301);
    }

    return env.ASSETS.fetch(request);
  },
};
