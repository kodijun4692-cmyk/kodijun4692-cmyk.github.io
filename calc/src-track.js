/* 유입 채널 기록 — 드림 간편계산기 · 상담 신청서 · 홈페이지 신청서 공용
 *
 * 방문자가 처음 들어온 채널을 기억해 두었다가, 상담 신청을 보낼 때
 * 상담 내용(E열) 맨 끝 줄에 '[유입: 인스타그램]' 꼴로 붙인다.
 * (시트에 새 열을 만들지 않고, Apps Script 재배포 없이 기록하기 위한 방식)
 *
 * 채널 판별 순서
 *   1) 주소의 ?src= 또는 ?utm_source=   (예: ?src=instagram, ?utm_source=kakao_channel)
 *   2) 다른 사이트에서 온 경우 document.referrer 의 호스트
 *   3) 둘 다 없으면 '직접/미확인'
 *
 * 처음 들어온 채널은 sessionStorage['dream_src_v1'] = {label, raw, landPath, ts, via} 로 저장한다.
 * 같은 탭 안에서 계산기 → 신청서로 옮겨 다녀도 그대로 남고,
 * 새 탭으로 열린 경우에 한해 localStorage 를 거쳐 TTL(2시간) 안에서만 인정한다.
 * 다른 채널에서 새로 들어오면(?src=/?utm_source= 또는 외부 referrer) 새 값으로 덮어쓴다.
 */
(function (global) {
  'use strict';

  var KEY = 'dream_src_v1';
  var TTL = 2 * 60 * 60 * 1000;   /* localStorage 에 남긴 값을 인정하는 시간 (2시간) */
  var DIRECT = '직접/미확인';

  /* 우리 사이트 호스트 — referrer 가 이 중 하나면 채널이 바뀌지 않는다 */
  var OWN_HOSTS = [
    'dreamtaxlaw.com', 'calc.dreamtaxlaw.com',
    'dreamtaxlaw.co.kr', 'calc.dreamtaxlaw.co.kr',
    'kodijun4692-cmyk.github.io', 'localhost', '127.0.0.1'
  ];

  /* ?src= / ?utm_source= 값 → 표시 이름. 목록에 없으면 적어 보낸 값을 그대로 쓴다. */
  var TOKEN_NAMES = {
    'instagram': '인스타그램', 'insta': '인스타그램', 'ig': '인스타그램',
    '인스타': '인스타그램', '인스타그램': '인스타그램',
    'naver_blog': '네이버 블로그', 'naverblog': '네이버 블로그', 'blog': '네이버 블로그',
    '네이버블로그': '네이버 블로그', '네이버 블로그': '네이버 블로그',
    'kakao_channel': '카카오채널', 'kakaochannel': '카카오채널', 'kakao': '카카오채널', 'kakaotalk': '카카오채널',
    '카카오채널': '카카오채널', '카카오톡채널': '카카오채널',
    'youtube': '유튜브', 'yt': '유튜브', '유튜브': '유튜브',
    'google': '구글 검색', '구글': '구글 검색',
    'naver': '네이버 검색', '네이버': '네이버 검색',
    'daum': '다음', '다음': '다음',
    'facebook': '페이스북', 'threads': '스레드',
    'direct': DIRECT, '직접': DIRECT
  };

  function clean(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0000-\u001f\u007f\[\]<>]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function labelForToken(raw) {
    var t = clean(raw).slice(0, 20);
    if (!t) return '';
    var k = t.toLowerCase();
    return TOKEN_NAMES[k] || t;
  }

  function hostOf(url) {
    try {
      return String(new URL(url).hostname || '').toLowerCase().replace(/^www\./, '');
    } catch (e) { return ''; }
  }

  function isOwnHost(host) {
    if (!host) return false;
    for (var i = 0; i < OWN_HOSTS.length; i++) {
      var h = OWN_HOSTS[i];
      if (host === h) return true;
    }
    return false;
  }

  function labelForHost(host) {
    host = String(host || '').toLowerCase().replace(/^www\./, '');
    if (!host) return '';
    if (/(^|\.)instagram\.com$/.test(host) || /(^|\.)instagr\.am$/.test(host)) return '인스타그램';
    if (/(^|\.)blog\.naver\.com$/.test(host)) return '네이버 블로그';
    if (/(^|\.)cafe\.naver\.com$/.test(host)) return '네이버 카페';
    if (/(^|\.)kakao\.com$/.test(host) || /(^|\.)kakao\.co\.kr$/.test(host)) return '카카오채널';
    if (/(^|\.)youtube\.com$/.test(host) || /(^|\.)youtu\.be$/.test(host)) return '유튜브';
    if (/(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host)) return '구글 검색';
    if (/(^|\.)search\.naver\.com$/.test(host) || /(^|\.)naver\.com$/.test(host)) return '네이버 검색';
    if (/(^|\.)daum\.net$/.test(host) || /(^|\.)daum\.com$/.test(host)) return '다음';
    return host;
  }

  function parse(v) {
    if (!v) return null;
    try {
      var d = JSON.parse(v);
      if (d && typeof d === 'object' && clean(d.label)) return d;
    } catch (e) {}
    return null;
  }

  function readSession() {
    try { return parse(global.sessionStorage.getItem(KEY)); } catch (e) { return null; }
  }

  function readLocal() {
    try {
      var d = parse(global.localStorage.getItem(KEY));
      if (d && d.ts && (Date.now() - d.ts) <= TTL) return d;
    } catch (e) {}
    return null;
  }

  function readStored() {
    return readSession() || readLocal();
  }

  var current = null;

  function save(entry) {
    var s = JSON.stringify(entry);
    try { global.sessionStorage.setItem(KEY, s); } catch (e) {}
    try { global.localStorage.setItem(KEY, s); } catch (e) {}
    current = entry;
    return entry;
  }

  function queryParam(names) {
    try {
      var q = new URLSearchParams(global.location.search);
      for (var i = 0; i < names.length; i++) {
        var v = q.get(names[i]);
        if (v && clean(v)) return clean(v);
      }
    } catch (e) {}
    return '';
  }

  function detect() {
    var path = String(global.location.pathname || '');
    var t = Date.now();

    /* 1) 주소에 붙어 온 채널 (?src= 를 먼저 보고, 없으면 ?utm_source=) */
    var raw = queryParam(['src', 'utm_source']);
    if (raw) {
      return save({ label: labelForToken(raw), raw: raw.slice(0, 40), landPath: path, ts: t, via: 'param' });
    }

    /* 2) 다른 사이트에서 걸어 들어온 경우 */
    var refHost = hostOf(global.document.referrer || '');
    if (refHost && !isOwnHost(refHost)) {
      var hl = labelForHost(refHost);
      return save({ label: hl || refHost, raw: refHost, landPath: path, ts: t, via: 'referrer' });
    }

    /* 3) 같은 사이트 안 이동·주소 직접 입력: 이미 기억한 채널이 있으면 그대로 둔다 */
    var kept = readStored();
    if (kept) { current = kept; return kept; }

    return save({ label: DIRECT, raw: '', landPath: path, ts: t, via: 'direct' });
  }

  function get() {
    if (current && clean(current.label)) return current;
    current = readStored();
    return current;
  }

  function label() {
    var d = get();
    return d ? String(d.label) : '';
  }

  /* 상담 내용 끝에 붙일 한 줄. 채널을 모르면 빈 문자열. */
  function tag() {
    var l = label();
    return l ? '[유입: ' + l + ']' : '';
  }

  try { detect(); } catch (e) {}

  global.DreamSrc = {
    KEY: KEY,
    get: get,
    label: label,
    tag: tag
  };
})(window);
