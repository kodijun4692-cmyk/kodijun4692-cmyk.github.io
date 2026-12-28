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

// 🌊 프리다이버 딥다이브 실시간 랭킹 API (Cloudflare D1 'deepdive-scores')
const DEEPDIVE_ORIGINS = ['https://ascentplan.co.kr', 'https://www.ascentplan.co.kr'];
const DEEPDIVE_ANON_NICK = '익명 다이버';
const DEEPDIVE_TIER_FALLBACK = '🤿 수면 워밍업';
const DEEPDIVE_TOP_SQL =
  'SELECT id, nick, depth, score, pearls, tier, created_at FROM scores ORDER BY depth DESC, score DESC, id ASC LIMIT 20';

function deepdiveCors(request) {
  const origin = request.headers.get('Origin') || '';
  const allow = DEEPDIVE_ORIGINS.indexOf(origin) !== -1 ? origin : DEEPDIVE_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function deepdiveJson(data, status, cors) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors },
  });
}

function deepdiveError(code, status, cors) {
  return deepdiveJson({ ok: false, error: code }, status, cors);
}

function deepdiveIntInRange(v, min, max) {
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
}

/** 닉네임은 선택. 비었으면 '', HTML·제어문자는 제거, 앞뒤 공백 제거 후 12자까지. 잘못된 타입이면 null. */
function cleanDeepdiveNick(raw) {
  if (raw === undefined || raw === null) return '';
  if (typeof raw !== 'string') return null;
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12);
}

/** 등급 문자열: HTML·제어문자 제거, 비면 기본값, 30자 넘으면 null(400). */
function cleanDeepdiveTier(raw) {
  if (raw === undefined || raw === null) return DEEPDIVE_TIER_FALLBACK;
  if (typeof raw !== 'string') return null;
  const t = raw
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim();
  if (!t) return DEEPDIVE_TIER_FALLBACK;
  if (t.length > 30) return null;
  return t;
}

async function handleDeepdiveApi(request, env, url) {
  const cors = deepdiveCors(request);
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  if (!env.DB) return deepdiveError('db_not_configured', 500, cors);

  if (url.pathname === '/api/rank') {
    if (request.method !== 'GET') return deepdiveError('method_not_allowed', 405, cors);
    try {
      const topRes = await env.DB.prepare(DEEPDIVE_TOP_SQL).all();
      const countRow = await env.DB.prepare('SELECT COUNT(*) AS total FROM scores').first();
      return deepdiveJson(
        { top: topRes.results || [], total: Number(countRow && countRow.total) || 0 },
        200,
        cors
      );
    } catch (_) {
      return deepdiveError('server_error', 500, cors);
    }
  }

  if (url.pathname === '/api/score') {
    if (request.method !== 'POST') return deepdiveError('method_not_allowed', 405, cors);
    let body = null;
    try {
      const text = await request.text();
      if (text.length > 4096) return deepdiveError('payload_too_large', 413, cors);
      body = JSON.parse(text);
    } catch (_) {
      return deepdiveError('invalid_json', 400, cors);
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return deepdiveError('invalid_body', 400, cors);
    }

    const cleanedNick = cleanDeepdiveNick(body.nick);
    if (cleanedNick === null) return deepdiveError('invalid_nick', 400, cors);
    const nick = cleanedNick || DEEPDIVE_ANON_NICK;

    if (!deepdiveIntInRange(body.depth, 1, 150)) return deepdiveError('invalid_depth', 400, cors);
    if (!deepdiveIntInRange(body.score, 0, 30000)) return deepdiveError('invalid_score', 400, cors);
    if (!deepdiveIntInRange(body.pearls, 0, 100)) return deepdiveError('invalid_pearls', 400, cors);
    const tier = cleanDeepdiveTier(body.tier);
    if (tier === null) return deepdiveError('invalid_tier', 400, cors);

    try {
      let id = 0;
      if (body.id !== undefined && body.id !== null) {
        // 방금 익명으로 올라간 같은 기록의 이름만 바꿔 줍니다(다른 사람의 기록은 못 건드림).
        if (!deepdiveIntInRange(body.id, 1, Number.MAX_SAFE_INTEGER)) {
          return deepdiveError('invalid_id', 400, cors);
        }
        if (nick === DEEPDIVE_ANON_NICK) return deepdiveError('invalid_nick', 400, cors);
        const existing = await env.DB.prepare(
          'SELECT id, nick, depth, score, pearls, tier FROM scores WHERE id = ?'
        )
          .bind(body.id)
          .first();
        const sameRecord =
          existing &&
          existing.nick === DEEPDIVE_ANON_NICK &&
          existing.depth === body.depth &&
          existing.score === body.score &&
          existing.pearls === body.pearls &&
          existing.tier === tier;
        if (!sameRecord) return deepdiveError('not_renameable', 409, cors);
        await env.DB.prepare('UPDATE scores SET nick = ? WHERE id = ?').bind(nick, body.id).run();
        id = existing.id;
      } else {
        const ins = await env.DB.prepare(
          'INSERT INTO scores (nick, depth, score, pearls, tier) VALUES (?, ?, ?, ?, ?)'
        )
          .bind(nick, body.depth, body.score, body.pearls, tier)
          .run();
        id = ins.meta && ins.meta.last_row_id;
        if (!id) throw new Error('no_insert_id');
      }

      const row = await env.DB.prepare('SELECT id, nick, depth, score, pearls, tier FROM scores WHERE id = ?')
        .bind(id)
        .first();
      const d = row ? row.depth : body.depth;
      const sc = row ? row.score : body.score;
      const rankRow = await env.DB.prepare(
        'SELECT COUNT(*) AS ahead FROM scores WHERE depth > ?1 OR (depth = ?1 AND score > ?2) OR (depth = ?1 AND score = ?2 AND id < ?3)'
      )
        .bind(d, sc, id)
        .first();
      const myRank = (Number(rankRow && rankRow.ahead) || 0) + 1;
      const countRow = await env.DB.prepare('SELECT COUNT(*) AS total FROM scores').first();
      const topRes = await env.DB.prepare(DEEPDIVE_TOP_SQL).all();
      return deepdiveJson(
        {
          ok: true,
          id: id,
          myRank: myRank,
          total: Number(countRow && countRow.total) || 0,
          top: topRes.results || [],
        },
        200,
        cors
      );
    } catch (_) {
      return deepdiveError('server_error', 500, cors);
    }
  }

  return deepdiveError('not_found', 404, cors);
}

// 🏆 원형 1~30 숫자 찾기 실시간 랭킹 API (같은 D1 'deepdive-scores' 안의 circle_scores 테이블)
const CIRCLE_ANON_NICK = '익명 탐색가';
const CIRCLE_TOP_LIMIT = 20;
const CIRCLE_TOP_SQL =
  'SELECT id, nick, found, completed, remaining_tenths, wrong, created_at FROM circle_scores ' +
  'ORDER BY completed DESC, remaining_tenths DESC, found DESC, wrong ASC, id ASC LIMIT ' + CIRCLE_TOP_LIMIT;
const CIRCLE_CREATE_SQL =
  'CREATE TABLE IF NOT EXISTS circle_scores (' +
  'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
  'nick TEXT NOT NULL, ' +
  'found INTEGER NOT NULL, ' +
  'completed INTEGER NOT NULL DEFAULT 0, ' +
  'remaining_tenths INTEGER NOT NULL DEFAULT 0, ' +
  'wrong INTEGER NOT NULL DEFAULT 0, ' +
  "created_at TEXT NOT NULL DEFAULT (datetime('now')))";
const CIRCLE_INDEX_SQL =
  'CREATE INDEX IF NOT EXISTS idx_circle_scores_rank ON circle_scores (completed DESC, remaining_tenths DESC, found DESC, wrong ASC, id ASC)';
let circleSchemaReady = false;

async function ensureCircleSchema(env) {
  if (circleSchemaReady) return;
  await env.DB.prepare(CIRCLE_CREATE_SQL).run();
  await env.DB.prepare(CIRCLE_INDEX_SQL).run();
  circleSchemaReady = true;
}

function circleRowOut(r) {
  return {
    id: r.id,
    nick: r.nick,
    found: r.found,
    completed: !!r.completed,
    remaining: (Number(r.remaining_tenths) || 0) / 10,
    wrong: r.wrong,
    created_at: r.created_at,
  };
}

function circleNumberInRange(v, min, max) {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
}

async function circleTopAndTotal(env) {
  const topRes = await env.DB.prepare(CIRCLE_TOP_SQL).all();
  const countRow = await env.DB.prepare('SELECT COUNT(*) AS total FROM circle_scores').first();
  return {
    top: (topRes.results || []).map(circleRowOut),
    total: Number(countRow && countRow.total) || 0,
  };
}

async function handleCircleApi(request, env) {
  const cors = deepdiveCors(request);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (!env.DB) return deepdiveError('db_not_configured', 500, cors);

  try {
    await ensureCircleSchema(env);
  } catch (_) {
    return deepdiveError('server_error', 500, cors);
  }

  if (request.method === 'GET') {
    try {
      const data = await circleTopAndTotal(env);
      return deepdiveJson({ top: data.top, total: data.total, limit: CIRCLE_TOP_LIMIT }, 200, cors);
    } catch (_) {
      return deepdiveError('server_error', 500, cors);
    }
  }

  if (request.method !== 'POST') return deepdiveError('method_not_allowed', 405, cors);

  let body = null;
  try {
    const text = await request.text();
    if (text.length > 4096) return deepdiveError('payload_too_large', 413, cors);
    body = JSON.parse(text);
  } catch (_) {
    return deepdiveError('invalid_json', 400, cors);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return deepdiveError('invalid_body', 400, cors);

  const cleanedNick = cleanDeepdiveNick(body.nick);
  if (cleanedNick === null) return deepdiveError('invalid_nick', 400, cors);
  const nick = cleanedNick || CIRCLE_ANON_NICK;

  if (typeof body.completed !== 'boolean') return deepdiveError('invalid_completed', 400, cors);
  const completed = body.completed;
  if (!deepdiveIntInRange(body.found, 0, 30)) return deepdiveError('invalid_found', 400, cors);
  if (completed && body.found !== 30) return deepdiveError('invalid_found', 400, cors);
  if (!completed && body.found >= 30) return deepdiveError('invalid_found', 400, cors);
  if (!deepdiveIntInRange(body.wrong, 0, 999)) return deepdiveError('invalid_wrong', 400, cors);

  let remainingTenths = 0;
  if (completed) {
    if (!circleNumberInRange(body.remaining, 0, 60)) return deepdiveError('invalid_remaining', 400, cors);
    remainingTenths = Math.round(body.remaining * 10);
    if (remainingTenths > 600) return deepdiveError('invalid_remaining', 400, cors);
  } else if (body.remaining !== undefined && body.remaining !== null && body.remaining !== 0) {
    return deepdiveError('invalid_remaining', 400, cors);
  }

  try {
    const ins = await env.DB.prepare(
      'INSERT INTO circle_scores (nick, found, completed, remaining_tenths, wrong) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(nick, body.found, completed ? 1 : 0, remainingTenths, body.wrong)
      .run();
    const id = ins.meta && ins.meta.last_row_id;
    if (!id) throw new Error('no_insert_id');

    const rankRow = await env.DB.prepare(
      'SELECT COUNT(*) AS ahead FROM circle_scores WHERE completed > ?1 OR (completed = ?1 AND remaining_tenths > ?2) OR (completed = ?1 AND remaining_tenths = ?2 AND found > ?3) OR (completed = ?1 AND remaining_tenths = ?2 AND found = ?3 AND wrong < ?4) OR (completed = ?1 AND remaining_tenths = ?2 AND found = ?3 AND wrong = ?4 AND id < ?5)'
    )
      .bind(completed ? 1 : 0, remainingTenths, body.found, body.wrong, id)
      .first();
    const myRank = (Number(rankRow && rankRow.ahead) || 0) + 1;
    const data = await circleTopAndTotal(env);
    return deepdiveJson({ ok: true, id, myRank, total: data.total, top: data.top }, 200, cors);
  } catch (_) {
    return deepdiveError('server_error', 500, cors);
  }
}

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

    // 🏆 원형 숫자 찾기 실시간 랭킹 API
    if (url.pathname === '/api/circle/rank') {
      return handleCircleApi(request, env);
    }

    // 🌊 프리다이버 딥다이브 실시간 랭킹 API
    if (url.pathname === '/api/rank' || url.pathname === '/api/score') {
      return handleDeepdiveApi(request, env, url);
    }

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
      // 어센트플랜 도메인의 계산기 주소(/calc, /calc/*)는 계산기가 실제로 동작하는 대표 주소로 301 이동합니다.
      // 예전에는 /calc/* 정적 HTML만 열리고 계산 API(/calc/api/calc)가 없어 계산이 전혀 되지 않았습니다.
      // (주소 경로·검색어는 그대로 넘기고, _redirects·run_worker_first 의 /calc/* 규칙으로 여기까지 옵니다.)
      if (url.pathname === '/calc' || url.pathname.startsWith('/calc/')) {
        return Response.redirect('https://dreamtaxlaw.com' + url.pathname + url.search, 301);
      }
      const target = ascentAssetPath(url.pathname);
      if (target) return env.ASSETS.fetch(assetRequest(target, url, request));
      // 어센트플랜 도메인의 나머지 경로는 지금처럼 그대로 넘깁니다.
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
