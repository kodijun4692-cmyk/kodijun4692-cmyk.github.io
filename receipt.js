/* 드림 접수증 이미지 (canvas) — apply.html · check.html 공용
   접수번호 / 성함 / 신청일시 / 상담 종류 / 처리상태 / 사무소 안내만 그린다.
   계산 결과 원문·상담 내용 본문은 이미지에 넣지 않는다. */
(function (global) {
  'use strict';

  var F = '"Apple SD Gothic Neo","Pretendard","Malgun Gothic","Noto Sans KR",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif';
  var NAVY = '#0B2C4D', GOLD = '#C7A24A', INK = '#2A3138', MUTED = '#5C6672', LINE = '#E3E8EE', SUB = '#8794A1';

  function rr(ctx, x, y, w, h, r) {
    if (r > Math.min(w, h) / 2) r = Math.min(w, h) / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function statusStyle(s) {
    s = String(s || '');
    if (s.indexOf('완료') >= 0 || s.indexOf('종결') >= 0) return { bg: '#E9F7EE', bd: '#C6E7D2', fg: '#166B3A' };
    if (s.indexOf('취소') >= 0 || s.indexOf('철회') >= 0) return { bg: '#F4F5F7', bd: '#E1E4E9', fg: '#6B7280' };
    if (s.indexOf('보류') >= 0 || s.indexOf('대기') >= 0) return { bg: '#FFF6E6', bd: '#F5DFAF', fg: '#8A5B00' };
    return { bg: '#EEF2FE', bd: '#D3DDFB', fg: '#23407C' };
  }

  function fileName(d) {
    var no = String((d && d.no) || '접수').replace(/[\\/:*?"<>|]+/g, '-');
    return '접수증_' + no + '.png';
  }

  /* 접수증 카드 한 장을 canvas로 그린다 */
  function build(d) {
    d = d || {};
    var W = 780, PAD = 56;
    var rows = [
      { k: '성함', v: d.name || '-' },
      { k: '신청일시', v: d.at || '-' },
      { k: '상담 종류', v: d.kind || '-' }
    ];
    var HEAD = 236;            /* 네이비 머리 영역 */
    var yLabel = HEAD + 6 + 62;
    var yNo = yLabel + 62;
    var yDiv = yNo + 46;
    var step = 62;
    var yRow0 = yDiv + 62;
    var yDiv2 = yRow0 + step * (rows.length - 1) + 46;
    var yFoot1 = yDiv2 + 50;
    var yFoot2 = yFoot1 + 34;
    var H = yFoot2 + 48;

    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var x = c.getContext('2d');
    if (!x) return null;

    /* 바탕 */
    x.fillStyle = '#FFFFFF';
    x.fillRect(0, 0, W, H);
    /* 머리 */
    x.fillStyle = NAVY;
    x.fillRect(0, 0, W, HEAD);
    x.fillStyle = GOLD;
    x.fillRect(0, HEAD, W, 6);
    x.textBaseline = 'alphabetic';

    /* 사무소 이름 */
    x.fillStyle = 'rgba(255,255,255,.74)';
    x.font = '700 26px ' + F;
    x.fillText('드림 종합법률세무사무소', PAD, 86);

    /* 제목 */
    x.fillStyle = '#FFFFFF';
    x.font = '800 54px ' + F;
    x.fillText('상담 접수증', PAD, 176);

    /* 접수번호 */
    x.fillStyle = MUTED;
    x.font = '700 24px ' + F;
    x.fillText('접수번호', PAD, yLabel);
    x.fillStyle = NAVY;
    x.font = '800 44px ' + F;
    x.fillText(String(d.no || '-'), PAD, yNo, W - PAD * 2);

    /* 처리상태 배지 */
    var st = String(d.status || '접수');
    var ss = statusStyle(st);
    x.font = '800 24px ' + F;
    var tw = x.measureText(st).width;
    var bw = tw + 38, bh = 48;
    var bx = W - PAD - bw, by = yNo - 36;
    rr(x, bx, by, bw, bh, 24);
    x.fillStyle = ss.bg;
    x.fill();
    x.lineWidth = 2;
    x.strokeStyle = ss.bd;
    x.stroke();
    x.fillStyle = ss.fg;
    x.fillText(st, bx + 19, by + 33);

    /* 구분선 */
    function hr(y) {
      x.beginPath();
      x.moveTo(PAD, y);
      x.lineTo(W - PAD, y);
      x.lineWidth = 2;
      x.strokeStyle = LINE;
      x.stroke();
    }
    hr(yDiv);

    /* 항목 */
    for (var i = 0; i < rows.length; i++) {
      var y = yRow0 + step * i;
      x.fillStyle = MUTED;
      x.font = '600 24px ' + F;
      x.fillText(rows[i].k, PAD, y);
      x.fillStyle = INK;
      x.font = '700 30px ' + F;
      x.fillText(String(rows[i].v), PAD + 180, y, W - PAD * 2 - 180);
    }
    hr(yDiv2);

    /* 꼬리 */
    x.textAlign = 'center';
    x.fillStyle = MUTED;
    x.font = '700 24px ' + F;
    x.fillText('드림 종합법률세무사무소 · 02-6956-8141', W / 2, yFoot1, W - PAD * 2);
    x.fillStyle = SUB;
    x.font = '600 21px ' + F;
    x.fillText('접수 확인은 사무소 02-6956-8141로 문의해 주세요', W / 2, yFoot2, W - PAD * 2);
    x.textAlign = 'start';

    return c;
  }

  function blobFromDataUrl(url) {
    try {
      var base = String(url).split(',')[1] || '';
      var bin = atob(base);
      var len = bin.length, u8 = new Uint8Array(len);
      for (var i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
      return new Blob([u8], { type: 'image/png' });
    } catch (e) {
      return null;
    }
  }

  function canvasToBlob(c, cb) {
    if (c.toBlob) {
      try {
        c.toBlob(function (b) {
          cb(b || blobFromDataUrl(c.toDataURL('image/png')));
        }, 'image/png');
        return;
      } catch (e) {}
    }
    cb(blobFromDataUrl(c.toDataURL('image/png')));
  }

  /* 미리 만들어 둔다(아이폰 공유 시트는 클릭 순간 바로 넘겨야 열린다) */
  function prepare(d) {
    var c = build(d);
    if (!c) return Promise.resolve(null);
    return new Promise(function (resolve) {
      canvasToBlob(c, function (b) {
        var f = null;
        if (b && global.File) {
          try { f = new File([b], fileName(d), { type: 'image/png' }); } catch (e) { f = null; }
        }
        resolve({ canvas: c, blob: b, file: f });
      });
    });
  }

  function isIOS() {
    var ua = navigator.userAgent || '';
    return (/iPad|iPhone|iPod/.test(ua)) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  /* 저장: 아이폰은 공유 시트(이미지 저장), 그 밖에는 다운로드, 마지막엔 새 탭 열기 */
  function save(p, d, onHint) {
    if (!p || !p.blob) {
      if (onHint) onHint('fail');
      return false;
    }
    var name = fileName(d);

    if (isIOS() && p.file && navigator.canShare && navigator.canShare({ files: [p.file] })) {
      try {
        navigator.share({ files: [p.file], title: '상담 접수증' }).then(null, function (e) {
          /* 사용자가 닫았으면(AbortError) 아무 것도 하지 않는다 */
          if (e && e.name && e.name !== 'AbortError' && onHint) onHint('shareFail');
        });
        if (onHint) onHint('share');
        return true;
      } catch (e) {}
    }

    if (global.URL && URL.createObjectURL) {
      var url = URL.createObjectURL(p.blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.rel = 'noopener';
      a.style.position = 'fixed';
      a.style.left = '-9999px';
      document.body.appendChild(a);
      try { a.click(); } catch (e) {}
      setTimeout(function () {
        try { URL.revokeObjectURL(url); } catch (e) {}
        if (a.parentNode) a.parentNode.removeChild(a);
      }, 8000);
      if (onHint) onHint('download');
      return true;
    }

    /* 폴백: 새 탭에 이미지를 열어 길게 눌러 저장 */
    try {
      var w = window.open('', '_blank');
      if (w && w.document) {
        w.document.write(
          '<meta name="viewport" content="width=device-width,initial-scale=1">' +
          '<title>' + name + '</title>' +
          '<body style="margin:0;background:#111">' +
          '<p style="font:15px -apple-system,\'Apple SD Gothic Neo\',sans-serif;color:#fff;padding:14px 16px;margin:0;text-align:center;line-height:1.5">이미지를 길게 눌러 ‘사진에 저장’을 눌러 주세요</p>' +
          '<img src="' + p.canvas.toDataURL('image/png') + '" style="display:block;width:100%;height:auto">' +
          '</body>'
        );
        w.document.close();
        if (onHint) onHint('tab');
        return true;
      }
    } catch (e) {}

    if (onHint) onHint('fail');
    return false;
  }

  global.DreamReceipt = { build: build, prepare: prepare, save: save, fileName: fileName };
})(window);
