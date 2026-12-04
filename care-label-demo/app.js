/* ─────────────────────────────────────────────────────────────
   케어라벨 발행 데모 — app.js
   정적 웹앱. 백엔드 없음. 데모 마스터 데이터는 밀레 공식온라인스토어
   상품정보고시(MXRSG201) 공개 정보를 그대로 사용했다.
   ───────────────────────────────────────────────────────────── */

(function () {
  'use strict';

  /* ── 프로그램 설정: 이름·규격은 여기 한 곳에서 바꾼다 ──────── */
  const CONFIG = {
    appName: '케어라벨 발행 데모',
    appSubtitle: '의류 케어라벨 발행 프로그램 · 상담용 시제품',
    appVersion: 'v0.1',
    labelWidthMm: 40,
    labelHeightMm: 60,
    dpi: 305,
    defaultLang: 'en',
    defaultStyle: 'MXRSG201',
    defaultColor: '16',
    defaultSize: '095',
    defaultLot: '1',
    minPt: 3.0,
    maxPt: 4.6
  };

  /* ── 세탁 기호 (KS K 0021 / ISO 3758 계열) ──────────────────
     viewBox 375×375 기준. 물세탁·표백·건조·자연건조 4종만 사용하고,
     다림질·드라이클리닝은 이 제품 고시문에 표시가 없어 넣지 않았다. */
  const ST = 'fill="none" stroke="#111" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"';
  const XMARK = 'fill="none" stroke="#111" stroke-width="13" stroke-linecap="round"';

  const SYMBOLS = {
    'W-30S': {
      label: '물세탁 30℃ 이하 · 약한 세탁',
      svg:
        '<svg viewBox="0 0 375 375" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="물세탁 30도 이하 약한 세탁">' +
        '<path d="M48 138 q9 8 21 0 q24 -24 48 0 t48 0 t48 0 t48 0 t48 0 q9 8 21 0" ' + ST + '/>' +
        '<path d="M338 104 L303 279 H72 L37 104" ' + ST + '/>' +
        '<text x="187" y="250" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="112" fill="#111">30</text>' +
        '<path d="M48 341 H327" fill="none" stroke="#111" stroke-width="17" stroke-linecap="round"/>' +
        '</svg>'
    },
    'B-X': {
      label: '표백 금지',
      svg:
        '<svg viewBox="0 0 375 375" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="표백 금지">' +
        '<path d="M187.5 75 L56.25 318.75 H318.75 Z" ' + ST + '/>' +
        '<path d="M55.8 93.75 L318.75 319.05" ' + XMARK + '/>' +
        '<path d="M319.2 93.75 L56.25 319.05" ' + XMARK + '/>' +
        '</svg>'
    },
    'D-X': {
      label: '건조기 사용 금지',
      svg:
        '<svg viewBox="0 0 375 375" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="건조기 사용 금지">' +
        '<rect x="63.73" y="63.73" width="247.54" height="247.54" ' + ST + '/>' +
        '<circle cx="187.5" cy="187.19" r="109.55" ' + ST + '/>' +
        '<path d="M55.8 93.75 L318.75 319.05" ' + XMARK + '/>' +
        '<path d="M319.2 93.75 L56.25 319.05" ' + XMARK + '/>' +
        '</svg>'
    },
    'D-LINE': {
      label: '자연건조 · 옷걸이에 걸어서',
      svg:
        '<svg viewBox="0 0 375 375" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="자연건조 걸어서 말림">' +
        '<rect x="63.73" y="63.73" width="247.54" height="247.54" ' + ST + '/>' +
        '<path d="M65 63.7 C112.5 131.25 262.5 131.25 309.3 63.7" fill="none" stroke="#111" stroke-width="12" stroke-linecap="butt"/>' +
        '</svg>'
    }
  };

  /* ── 취급 코드 (밀레 공통 안내문 중 이 제품에 해당하는 것) ─── */
  const CARE_CODES = {
    C1: {
      short: '열풍건조 금지',
      ko: '열풍건조는 제품 수축의 원인이 되므로 하지 마십시오.',
      en: 'Do not tumble dry. Heat may cause the garment to shrink.',
      zh: '请勿烘干。热风可能导致产品收缩。',
      ja: '熱風乾燥は収縮の原因となりますので、乾燥機の使用はお避けください。'
    },
    C2: {
      short: '인화 주의',
      ko: '담뱃불 또는 불꽃에 인화되므로 주의하십시오.',
      en: 'Keep away from cigarettes and open flame.',
      zh: '请远离烟头及明火。',
      ja: 'たばこや火気に近づけないでください。'
    },
    C3: {
      short: '보풀·올트임 주의',
      ko: '강한 마찰과 가방이 닿는 부위에 보풀·올트임이 있을 수 있으니 주의하십시오.',
      en: 'Pilling or snags may occur where there is strong friction or bag contact.',
      zh: '强摩擦及背包接触部位可能出现起球或抽丝，请注意。',
      ja: '強い摩擦やバッグが当たる部分は毛玉・ほつれが生じることがありますのでご注意ください。'
    },
    C4: {
      short: '흰색·유색 구분',
      ko: '흰색 제품과 유색 제품은 반드시 구분하여 별도 세탁하십시오.',
      en: 'Wash white and coloured items separately.',
      zh: '白色与有色产品请务必分开洗涤。',
      ja: '白物と色物は必ず分けて洗濯してください。'
    },
    C5: {
      short: '자연건조·부분오염',
      ko: '고어텍스는 가능한 세탁보다 자연 건조하고, 부분 오염은 가볍게 털어 제거하십시오.',
      en: 'GORE-TEX: air dry rather than washing often; brush off light soiling.',
      zh: 'GORE-TEX 请尽量自然晾干，局部污渍请轻轻拍除。',
      ja: 'GORE-TEXは洗濯より自然乾燥を心がけ、部分的な汚れは軽く払って落としてください。'
    },
    C6: {
      short: '통풍 보관',
      ko: '장기간 보관 시 충분히 건조시켜 통풍이 잘되는 곳에 보관하십시오.',
      en: 'Dry thoroughly and store in a well-ventilated place.',
      zh: '长期存放前请充分干燥，置于通风处保存。',
      ja: '長期保管の際は十分に乾燥させ、風通しのよい場所に保管してください。'
    }
  };

  /* ── 데모 마스터 (밀레 공식온라인스토어 상품정보고시) ──────── */
  const MASTER = {
    MXRSG201: {
      brand: 'MILLET',
      styleName: {
        ko: 'GTX 트래블 2L 자켓',
        en: 'GTX TRAVEL 2L JACKET',
        zh: 'GTX 旅行 2L 夹克',
        ja: 'GTX トラベル 2L ジャケット'
      },
      maker: 'MILLET',
      origin: { ko: '베트남', en: 'Vietnam', zh: '越南', ja: 'ベトナム' },
      materials: [
        {
          code: 'P100-GTX2L',
          ko: '겉감: 폴리에스터 100% (고어텍스 2L)',
          en: 'Shell: 100% Polyester (GORE-TEX 2L)',
          zh: '面料：聚酯纤维 100%（GORE-TEX 2L）',
          ja: '表地：ポリエステル100%（GORE-TEX 2L）'
        },
        {
          code: 'N100',
          ko: '안감1: 나일론 100%',
          en: 'Lining 1: 100% Nylon',
          zh: '里料1：锦纶 100%',
          ja: '裏地1：ナイロン100%'
        },
        {
          code: 'P100-MESH',
          ko: '안감2: 폴리에스터 100% (메쉬)',
          en: 'Lining 2: 100% Polyester (Mesh)',
          zh: '里料2：聚酯纤维 100%（网眼）',
          ja: '裏地2：ポリエステル100%（メッシュ）'
        }
      ],
      colors: { '16': 'BLACK', 'H0': 'FOREST' },
      sizes: ['095', '100', '105'],
      care: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'],
      careDefault: ['C1', 'C2', 'C3', 'C4', 'C5'],
      symbols: ['W-30S', 'B-X', 'D-X', 'D-LINE']
    }
  };

  /* ── 상태 ─────────────────────────────────────────────────── */
  const state = {
    style: null,
    color: null,
    size: null,
    lot: CONFIG.defaultLot,
    lang: CONFIG.defaultLang,
    care: [],
    zoom: 1
  };

  const $ = function (sel) { return document.querySelector(sel); };
  const $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  const esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ── 초기화 ───────────────────────────────────────────────── */
  function init() {
    document.title = CONFIG.appName;
    $('#appName').textContent = CONFIG.appName;
    $('#appSubtitle').textContent = CONFIG.appSubtitle;
    $('#appVersion').textContent = CONFIG.appVersion;

    $('#styleNo').value = CONFIG.defaultStyle;
    $('#colorCode').value = CONFIG.defaultColor;
    $('#sizeCode').value = CONFIG.defaultSize;
    $('#lotNo').value = CONFIG.defaultLot;

    updateStaticMeta();
    buildRefPanel();
    bindEvents();
    loadFromInputs(true);
  }

  function updateStaticMeta() {
    const w = CONFIG.labelWidthMm, h = CONFIG.labelHeightMm, dpi = CONFIG.dpi;
    const pxW = Math.round((w / 25.4) * dpi);
    const pxH = Math.round((h / 25.4) * dpi);
    $('#specSize').textContent = w + ' × ' + h + ' mm';
    $('#specDpi').textContent = dpi + ' dpi';
    $('#metaSize').textContent = w + ' × ' + h + ' mm';
    $('#metaPx').textContent = dpi + ' dpi → ' + pxW.toLocaleString('en-US') + ' × ' + pxH.toLocaleString('en-US') + ' px';
    $('#metaScale').textContent = '인쇄 배율 ' + ((dpi / 96) * 100).toFixed(1) + '%';
  }

  /* ── 코드 참조 패널 ───────────────────────────────────────── */
  function buildRefPanel() {
    const m = MASTER[CONFIG.defaultStyle];

    const styles = $('#refStyles');
    styles.innerHTML = Object.keys(MASTER).map(function (code) {
      return '<button type="button" class="chip" data-act="style" data-value="' + esc(code) + '">' +
        esc(code) + '<span class="chip-sub">' + esc(MASTER[code].styleName.ko.split(' ').slice(0, 2).join(' ')) + '</span></button>';
    }).join('');

    const colors = $('#refColors');
    colors.innerHTML = Object.keys(m.colors).map(function (code) {
      return '<button type="button" class="chip" data-act="color" data-value="' + esc(code) + '">' +
        esc(code) + '<span class="chip-sub">' + esc(m.colors[code]) + '</span></button>';
    }).join('');

    const sizes = $('#refSizes');
    sizes.innerHTML = m.sizes.map(function (s) {
      return '<button type="button" class="chip" data-act="size" data-value="' + esc(s) + '">' + esc(s) + '</button>';
    }).join('');

    const mats = $('#refMaterials');
    mats.innerHTML = m.materials.map(function (mat) {
      return '<span class="chip" title="' + esc(mat.ko) + '">' + esc(mat.code) + '</span>';
    }).join('');

    const care = $('#refCare');
    care.innerHTML = m.care.map(function (code) {
      return '<button type="button" class="chip" data-act="care" data-value="' + esc(code) + '">' +
        esc(CARE_CODES[code].short) + '</button>';
    }).join('');

    const legend = $('#legend');
    legend.innerHTML = m.symbols.map(function (id) {
      return '<li>' + SYMBOLS[id].svg +
        '<span>' + esc(SYMBOLS[id].label) + '</span>' +
        '<span class="legend-code">' + esc(id) + '</span></li>';
    }).join('');

    $('#sourceNote').innerHTML =
      '<b>자료</b> 밀레 공식온라인스토어 상품정보고시(<b>MXRSG201</b>). 소재·색상·치수·취급 문구는 공개된 내용 그대로입니다. ' +
      '고시문에 세탁 온도 표시가 없어 물세탁은 30℃ 약으로 두었고, 다림질·드라이클리닝 기호는 표시가 없어 넣지 않았습니다. ' +
      '기호 조합은 마스터에서 바꿀 수 있습니다.';
  }

  /* ── 입력 처리 ────────────────────────────────────────────── */
  function bindEvents() {
    $('#loadBtn').addEventListener('click', function () { loadFromInputs(false); });

    ['styleNo', 'colorCode', 'sizeCode', 'lotNo'].forEach(function (id) {
      $('#' + id).addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); loadFromInputs(false); }
      });
    });

    // 컬러·사이즈·차수는 불러온 뒤에 바로 반영 (반자동 흐름)
    $('#colorCode').addEventListener('input', function () {
      if (state.style && MASTER[state.style]) {
        const v = $('#colorCode').value.trim().toUpperCase();
        if (MASTER[state.style].colors[v]) {
          state.color = v;
          clearFieldError('#colorCode');
          renderAll();
        }
      }
    });
    $('#sizeCode').addEventListener('input', function () {
      if (state.style && MASTER[state.style]) {
        const v = $('#sizeCode').value.trim();
        if (MASTER[state.style].sizes.indexOf(v) !== -1) {
          state.size = v;
          clearFieldError('#sizeCode');
          renderAll();
        }
      }
    });
    $('#lotNo').addEventListener('input', function () {
      if (state.style && MASTER[state.style]) {
        state.lot = $('#lotNo').value.trim() || '1';
        renderAll();
      }
    });

    $('#printBtn').addEventListener('click', function () {
      window.print();
    });

    // 언어 토글
    $$('.lang-toggle button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('.lang-toggle button').forEach(function (b) { b.classList.remove('on'); });
        btn.classList.add('on');
        state.lang = btn.dataset.lang;
        renderAll();
      });
    });

    // 화면 배율
    $$('.zoom button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('.zoom button').forEach(function (b) { b.classList.remove('on'); });
        btn.classList.add('on');
        state.zoom = parseFloat(btn.dataset.zoom);
        $('#label').style.setProperty('--zoom', state.zoom);
      });
    });

    // 코드 참조 클릭
    document.addEventListener('click', function (e) {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      const act = el.dataset.act;
      const value = el.dataset.value;

      if (act === 'style') {
        $('#styleNo').value = value;
        loadFromInputs(false);
      } else if (act === 'color') {
        $('#colorCode').value = value;
        if (state.style) { state.color = value; renderAll(); }
      } else if (act === 'size') {
        $('#sizeCode').value = value;
        if (state.style) { state.size = value; renderAll(); }
      } else if (act === 'care') {
        toggleCare(value);
      }
    });
  }

  function setFieldError(sel) { $(sel).classList.add('invalid'); }
  function clearFieldError(sel) { $(sel).classList.remove('invalid'); }

  function setMsg(text, kind) {
    const el = $('#msg');
    el.textContent = text || '';
    el.className = 'msg' + (kind ? ' ' + kind : '');
  }

  function loadFromInputs(initial) {
    const rawStyle = $('#styleNo').value.trim().toUpperCase();
    const rawColor = $('#colorCode').value.trim().toUpperCase();
    const rawSize = $('#sizeCode').value.trim();
    const rawLot = $('#lotNo').value.trim() || '1';

    $('#styleNo').value = rawStyle;

    if (!rawStyle) {
      setFieldError('#styleNo');
      showEmpty('품번을 입력하고 불러오기를 누르세요.');
      setMsg('품번이 비어 있습니다.', 'warn');
      return;
    }

    const m = MASTER[rawStyle];
    if (!m) {
      setFieldError('#styleNo');
      showEmpty('마스터에 없는 품번입니다.<br>' + esc(rawStyle));
      setMsg('마스터에 없는 품번입니다: ' + rawStyle, 'warn');
      return;
    }
    clearFieldError('#styleNo');

    if (!m.colors[rawColor]) {
      setFieldError('#colorCode');
      showEmpty('컬러 코드를 확인하세요.<br>' + esc(rawStyle) + ' · ' + Object.keys(m.colors).join(', '));
      setMsg('컬러 코드 ' + Object.keys(m.colors).join(', ') + ' 중에서 입력하세요.', 'warn');
      return;
    }
    clearFieldError('#colorCode');

    if (m.sizes.indexOf(rawSize) === -1) {
      setFieldError('#sizeCode');
      showEmpty('사이즈를 확인하세요.<br>' + esc(rawStyle) + ' · ' + m.sizes.join(', '));
      setMsg('사이즈는 ' + m.sizes.join(', ') + ' 중 하나입니다.', 'warn');
      return;
    }
    clearFieldError('#sizeCode');

    state.style = rawStyle;
    state.color = rawColor;
    state.size = rawSize;
    state.lot = rawLot;
    state.care = m.careDefault.slice();

    renderAll();
    setMsg(initial
      ? 'MXRSG201 마스터를 불러왔습니다 · 소재 3종 · 취급코드 ' + m.care.length + '종'
      : rawStyle + ' 마스터를 불러왔습니다 · 소재 ' + m.materials.length + '종 · 취급코드 ' + m.care.length + '종',
      'ok');
  }

  function toggleCare(code) {
    if (!state.style) return;
    const i = state.care.indexOf(code);
    if (i === -1) state.care.push(code);
    else state.care.splice(i, 1);
    // 마스터 순서 유지
    const order = MASTER[state.style].care;
    state.care.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    renderAll();
  }

  /* ── 렌더링 ───────────────────────────────────────────────── */
  function renderAll() {
    if (!state.style) return;
    $('#labelEmpty').hidden = true;
    $('.label-scaler').hidden = false;
    $('#label').hidden = false;
    $('#printBtn').disabled = false;

    renderLabel();
    syncChips();
    updateMeta();
    fitLabel();
  }

  function langs() {
    return state.lang === 'ko' ? ['ko'] : ['ko', state.lang];
  }

  function renderLabel() {
    const m = MASTER[state.style];
    const ls = langs();
    const inner = $('#labelInner');

    const syms = m.symbols.map(function (id) { return SYMBOLS[id].svg; }).join('');

    const names = ls.map(function (l) {
      return '<div class="lb-name-' + l + '">' + esc(m.styleName[l]) + '</div>';
    }).join('');

    const mats = [];
    m.materials.forEach(function (mat) {
      ls.forEach(function (l) {
        mats.push('<span class="lb-mat t-' + l + '">' + esc(mat[l]) + '</span>');
      });
    });

    const care = state.care.map(function (code) {
      const c = CARE_CODES[code];
      if (!c) return '';
      return '<li class="lb-care-item">' + ls.map(function (l) {
        return '<span class="lb-care-line t-' + l + '">' + esc(c[l]) + '</span>';
      }).join('') + '</li>';
    }).join('');

    const originText = m.origin.ko + (state.lang === 'ko' ? '' : ' (' + m.origin[state.lang] + ')');

    inner.innerHTML =
      '<div class="lb-top">' +
        '<div class="lb-brand">' + esc(m.brand) + '</div>' +
        '<div class="lb-syms">' + syms + '</div>' +
      '</div>' +
      '<div class="lb-name">' + names + '</div>' +
      '<div class="lb-meta">' +
        '<span class="mono">' + esc(state.style) + '</span>' +
        '<span>' + esc(state.size) + '</span>' +
        '<span>' + esc(m.colors[state.color]) + '(' + esc(state.color) + ')</span>' +
        '<span>LOT ' + esc(state.lot) + '</span>' +
      '</div>' +
      '<div class="lb-rule"></div>' +
      '<div class="lb-materials">' + mats.join('') + '</div>' +
      (care ? '<div class="lb-rule thin"></div><ul class="lb-care">' + care + '</ul>' : '') +
      '<div class="lb-foot">' +
        '<span>제조자 ' + esc(m.maker) + ' · 제조국 ' + esc(originText) + '</span>' +
      '</div>';
  }

  /* 라벨 높이에 맞춰 본문 글자 크기를 자동으로 줄인다 */
  function fitLabel() {
    const label = $('#label');
    const inner = $('#labelInner');
    let pt = CONFIG.maxPt;

    label.style.setProperty('--fs', pt.toFixed(1) + 'pt');

    // 측정: 내용 높이가 라벨 안쪽 높이를 넘으면 0.1pt씩 줄인다
    let guard = 0;
    while (inner.scrollHeight > inner.clientHeight + 0.5 && pt > CONFIG.minPt && guard < 40) {
      pt = Math.round((pt - 0.1) * 10) / 10;
      label.style.setProperty('--fs', pt.toFixed(1) + 'pt');
      guard++;
    }

    const overflow = inner.scrollHeight > inner.clientHeight + 0.5;
    $('#metaFont').textContent = '본문 ' + pt.toFixed(1) + ' pt' + (overflow ? ' · 내용 넘침' : '');
    $('#metaFont').style.color = overflow ? '#9a3412' : '';

    syncPrint();
  }

  /* 인쇄용 사본을 라벨과 같은 상태로 유지한다 */
  function syncPrint() {
    const src = $('#label');
    const root = $('#printRoot');
    if (!src || !root) return;
    const clone = src.cloneNode(true);
    clone.removeAttribute('id');
    clone.setAttribute('aria-hidden', 'true');
    clone.style.setProperty('--zoom', 1);
    root.innerHTML = '';
    root.appendChild(clone);
  }

  function showEmpty(html) {
    const empty = $('#labelEmpty');
    empty.innerHTML = html;
    empty.hidden = false;
    $('.label-scaler').hidden = true;
    $('#printBtn').disabled = true;
    $('#metaFont').textContent = '본문 —';
    const root = $('#printRoot');
    if (root) root.innerHTML = '';
  }

  function syncChips() {
    $$('#refStyles .chip').forEach(function (c) {
      c.classList.toggle('on', c.dataset.value === state.style);
    });
    $$('#refColors .chip').forEach(function (c) {
      c.classList.toggle('on', c.dataset.value === state.color);
    });
    $$('#refSizes .chip').forEach(function (c) {
      c.classList.toggle('on', c.dataset.value === state.size);
    });
    $$('#refCare .chip').forEach(function (c) {
      c.classList.toggle('on', state.care.indexOf(c.dataset.value) !== -1);
    });
  }

  function updateMeta() {
    const m = MASTER[state.style];
    $('#specMaster').textContent = state.style;
    $('#metaSize').textContent = CONFIG.labelWidthMm + ' × ' + CONFIG.labelHeightMm + ' mm';
    $('#metaScale').textContent = '인쇄 배율 ' + ((CONFIG.dpi / 96) * 100).toFixed(1) + '%';
    if (m) $('#specDpi').textContent = CONFIG.dpi + ' dpi';
  }

  /* ── 시작 ─────────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
