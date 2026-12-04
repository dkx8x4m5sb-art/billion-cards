/* 千亿分之一 · 礼物工坊
 * 与游戏共用同一份人物数据（window.__giftCore），只读写自己的日志键。
 * 生成的礼物码在游戏「关于 → 礼物码」里兑换。 */
(function () {
  'use strict';
  if (window.__APP_MODE !== 'studio') return;
  var C = window.__giftCore;
  if (!C) {
    document.body.innerHTML = '<p style="padding:40px 24px;font:16px/1.7 system-ui;color:#231c3a">礼物工坊加载失败：未找到数据核心。</p>';
    return;
  }

  var STORE = 'billion-gift-studio';
  var TIER_COLOR = ['#7d8797', '#2f6fe0', '#7a3fe0', '#f39a1c', '#e0487a'];
  var TIER_NAME = ['N', 'R', 'SR', 'SSR', 'UR'];
  // 255 表示不限次；游戏端按每台设备各自计数
  // 标签只写数字：游戏的语言层会把「N 次」整段改写成「×N」，这里避开
  var USES = [
    { value: 1, label: '1' },
    { value: 3, label: '3' },
    { value: 5, label: '5' },
    { value: 10, label: '10' },
    { value: 255, label: '不限' }
  ];
  var usesLabel = function (value) { return value >= 255 ? '不限次数' : '可兑换 ' + value + ' 次'; };

  var state = {
    tab: 'build',
    mode: 'pack',
    pack: 'base:5',
    count: 1,
    name: '',
    note: '',
    uses: 1,
    cards: [],
    log: []
  };

  try {
    var saved = JSON.parse(localStorage.getItem(STORE) || '{}');
    if (Array.isArray(saved.log)) state.log = saved.log.slice(-400);
    if (saved.name) state.name = String(saved.name).slice(0, 40);
    if (saved.note) state.note = String(saved.note).slice(0, 200);
    if (Array.isArray(saved.cards)) state.cards = saved.cards.filter(function (c) { return c && typeof c.key === 'string' && C.validKey(c.key); }).slice(0, 24);
    if (saved.mode) state.mode = saved.mode;
    if (saved.pack) state.pack = saved.pack;
    if (saved.count) state.count = saved.count;
    if (USES.some(function (u) { return u.value === Number(saved.uses); })) state.uses = Number(saved.uses);
  } catch (e) { }

  function persist() {
    try {
      localStorage.setItem(STORE, JSON.stringify({
        name: state.name, note: state.note, cards: state.cards,
        mode: state.mode, pack: state.pack, count: state.count, uses: state.uses,
        log: state.log.slice(-400)
      }));
    } catch (e) { }
  }

  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function byId(id) { return document.getElementById(id); }
  function years(ageMonths) { return Math.floor(Number(ageMonths) / 12); }
  function ageOf(key) { return Number(String(key).split(':')[1]) || 0; }
  function idOf(key) { return Number(String(key).split(':')[0]) || 0; }
  function tierGlyph(tier) {
    return '<i class="st-tier" style="--c:' + TIER_COLOR[tier] + '">' + TIER_NAME[tier] + '</i>';
  }
  function yearText(birth) {
    var n = Math.round(Number(birth));
    if (!isFinite(n)) return '';
    return n < 0 ? '公元前 ' + Math.abs(n) + ' 年' : n + ' 年';
  }

  /* ---------- 样式 ---------- */
  var CSS = [
    '.st-on body{overflow:hidden;background:#f5eee1}',
    '.st-on body>*:not(#studio){display:none!important}',
    '#studio{position:fixed;inset:0;z-index:9999;overflow-y:auto;-webkit-overflow-scrolling:touch;',
    'background:radial-gradient(120% 80% at 50% 0%,#fbf7ee,#f2ead9 60%,#ece2cd);color:#231c3a;',
    'font-family:Archive,system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;',
    '-webkit-text-size-adjust:100%;padding:0 0 calc(28px + env(safe-area-inset-bottom))}',
    '#stBar{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;',
    'padding:calc(10px + env(safe-area-inset-top)) 16px 10px;',
    'background:rgba(245,238,225,.92);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);',
    'border-bottom:1px solid #e0d5bf}',
    '#stTabs{display:flex;gap:4px;flex:1}',
    '.st-tab{flex:0 0 auto;padding:7px 14px;border:0;border-radius:999px;background:transparent;',
    'color:#8b8170;font:600 14px inherit;letter-spacing:.04em;cursor:pointer}',
    '.st-tab.on{background:#231c3a;color:#f7f1e6}',
    '#stVer{font-size:11px;color:#a2977f;letter-spacing:.08em}',
    '.st-wrap{padding:16px;max-width:560px;margin:0 auto}',
    '.st-lab{display:block;margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:.14em;color:#8b8170;text-transform:uppercase}',
    '.st-sec{margin-bottom:20px}',
    '.st-in,.st-ta{width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #dccfb6;border-radius:12px;',
    'background:#fffdf8;color:#231c3a;font:500 15px inherit;outline:none}',
    '.st-in:focus,.st-ta:focus{border-color:#c9a05a;box-shadow:0 0 0 3px rgba(201,160,90,.16)}',
    '.st-ta{min-height:64px;resize:vertical;line-height:1.6}',
    '.st-seg{display:flex;gap:6px;padding:4px;background:#e9dfcb;border-radius:12px;margin-bottom:12px}',
    '.st-seg button{flex:1;padding:9px 0;border:0;border-radius:9px;background:transparent;color:#7b7160;font:600 13px inherit;cursor:pointer}',
    '.st-seg button.on{background:#fffdf8;color:#231c3a;box-shadow:0 1px 3px rgba(35,28,58,.12)}',
    '#stUses button::after{content:" 次";font-size:10px;opacity:.5}',
    '#stUses button[data-uses="255"]::after{content:""}',
    '.st-row{display:flex;gap:10px;align-items:center}',
    '.st-select{flex:1;min-width:0;padding:11px 12px;border:1px solid #dccfb6;border-radius:12px;background:#fffdf8;',
    'color:#231c3a;font:500 14px inherit;appearance:none;-webkit-appearance:none}',
    '.st-num{width:76px;padding:11px 8px;border:1px solid #dccfb6;border-radius:12px;background:#fffdf8;text-align:center;font:600 14px inherit}',
    '.st-hint{margin:8px 0 0;font-size:12px;line-height:1.6;color:#8b8170}',
    '.st-add{width:100%;padding:13px;border:1px dashed #c9b99a;border-radius:12px;background:rgba(255,253,248,.6);',
    'color:#7b7160;font:600 14px inherit;cursor:pointer}',
    '.st-add:active{background:#fffdf8}',
    '.st-cards{display:flex;flex-direction:column;gap:8px;margin-bottom:10px}',
    '.st-card{display:flex;align-items:center;gap:10px;padding:8px;border-radius:12px;background:#fffdf8;border:1px solid #e6dcc8}',
    '.st-face{width:38px;height:46px;border-radius:6px;background:#e8dfcc;flex:none;image-rendering:pixelated}',
    '.st-meta{flex:1;min-width:0}',
    '.st-meta b{display:block;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-meta span{display:block;margin-top:2px;font-size:11.5px;color:#8b8170;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-age{width:58px;padding:7px 4px;border:1px solid #e0d5bf;border-radius:9px;background:#fff;text-align:center;font:600 13px inherit}',
    '.st-del{width:30px;height:30px;flex:none;border:0;border-radius:9px;background:#f0e7d5;color:#a2674f;font:600 16px inherit;cursor:pointer}',
    '.st-tier{display:inline-block;padding:2px 6px;border-radius:6px;background:var(--c);color:#fff;',
    'font:700 10px ui-monospace,Menlo,monospace;letter-spacing:.06em;font-style:normal;vertical-align:1px}',
    '.st-primary{width:100%;padding:16px;border:0;border-radius:14px;background:#231c3a;color:#f7f1e6;',
    'font:700 15px inherit;letter-spacing:.1em;cursor:pointer;box-shadow:0 6px 18px rgba(35,28,58,.18)}',
    '.st-primary:active{transform:scale(.985)}',
    '.st-primary[disabled]{opacity:.45;box-shadow:none}',
    '.st-out{margin-top:16px;padding:14px;border-radius:14px;background:#231c3a;color:#f7f1e6;display:none}',
    '.st-out.on{display:block}',
    '.st-out h3{margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:.16em;color:#c9a05a}',
    '.st-code{width:100%;box-sizing:border-box;height:104px;padding:10px;border:1px solid #3a3155;border-radius:10px;',
    'background:#171227;color:#f0e6d2;font:500 12px/1.55 ui-monospace,Menlo,Consolas,monospace;resize:none;word-break:break-all}',
    '.st-outrow{display:flex;gap:8px;margin-top:10px}',
    '.st-btn{flex:1;padding:12px;border:0;border-radius:10px;background:#c9a05a;color:#231c3a;font:700 13px inherit;cursor:pointer}',
    '.st-btn.ghost{background:#3a3155;color:#f0e6d2}',
    '.st-note{margin:10px 0 0;font-size:11.5px;line-height:1.6;color:#a99f8a}',
    '.st-empty{padding:26px 16px;text-align:center;font-size:13px;line-height:1.8;color:#9c927e}',
    '.st-log{display:flex;flex-direction:column;gap:8px}',
    '.st-entry{padding:11px 12px;border-radius:12px;background:#fffdf8;border:1px solid #e6dcc8}',
    '.st-entry-head{display:flex;align-items:center;gap:8px}',
    '.st-entry-head b{flex:1;font-size:13.5px;font-weight:700}',
    '.st-entry-head time{font-size:11px;color:#9c927e;font-variant-numeric:tabular-nums}',
    '.st-entry p{margin:6px 0 0;font-size:11.5px;line-height:1.6;color:#8b8170;word-break:break-all}',
    '.st-tag{display:inline-block;padding:1px 7px;border-radius:99px;background:#ece2cd;color:#7b7160;font:700 10px inherit;letter-spacing:.08em}',
    '.st-tag.gift{background:#e6ecf8;color:#2f5c9e}',
    '#stFind{position:fixed;inset:0;z-index:10000;background:#f5eee1;display:none;flex-direction:column}',
    '#stFind.on{display:flex}',
    '.st-sheet-head{display:flex;align-items:center;gap:12px;padding:calc(12px + env(safe-area-inset-top)) 16px 12px;border-bottom:1px solid #e0d5bf}',
    '.st-sheet-head b{flex:1;text-align:center;font-size:15px}',
    '.st-sheet-head button{border:0;background:none;color:#8b6a3a;font:600 14px inherit;cursor:pointer}',
    '.st-sheet-head span{width:40px;text-align:right;font-size:11px;color:#a2977f}',
    '.st-find-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px 16px calc(20px + env(safe-area-inset-bottom))}',
    '.st-find-bar{display:flex;gap:8px;margin-bottom:10px}',
    '.st-find-bar input{flex:1;min-width:0;padding:12px 14px;border:1px solid #dccfb6;border-radius:12px;background:#fffdf8;font:500 15px inherit;outline:none}',
    '.st-find-bar button{padding:0 18px;border:0;border-radius:12px;background:#231c3a;color:#f7f1e6;font:700 13px inherit;cursor:pointer}',
    '.st-filters{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}',
    '.st-filters label{display:flex;flex-direction:column;gap:4px;font-size:10.5px;font-weight:700;letter-spacing:.1em;color:#8b8170}',
    '.st-filters input{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #e0d5bf;border-radius:9px;background:#fffdf8;font:500 13px inherit;outline:none;min-width:0}',
    '.st-progress{height:3px;border-radius:2px;background:#e6dcc8;overflow:hidden;margin-bottom:10px}',
    '.st-progress i{display:block;height:100%;width:0;background:#c9a05a;transition:width .2s}',
    '.st-hit{display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid #ece2cd}',
    '.st-dot{width:8px;height:8px;border-radius:50%;flex:none;background:#c9bda4}',
    '.st-hitmeta{flex:1;min-width:0}',
    '.st-hitmeta b{display:block;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-hitmeta span{display:block;margin-top:2px;font-size:11.5px;color:#8b8170;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-pick{width:34px;height:34px;flex:none;border:1px solid #dccfb6;border-radius:10px;background:#fffdf8;color:#8b6a3a;font:600 18px inherit;cursor:pointer}',
    '.st-pick[disabled]{opacity:.35}',
    '.st-more{width:100%;margin-top:14px;padding:13px;border:1px solid #dccfb6;border-radius:12px;background:#fffdf8;color:#7b7160;font:600 13px inherit;cursor:pointer}'
  ].join('');

  var HTML = ''
    + '<div id="stBar"><div id="stTabs">'
    + '<button class="st-tab on" data-tab="build">配包</button>'
    + '<button class="st-tab" data-tab="log">日志</button>'
    + '</div><div id="stVer">v' + esc(C.version) + '</div></div>'
    + '<div class="st-wrap" id="stMain"></div>'
    + '<div id="stFind"><div class="st-sheet-head"><button data-find="close">取消</button><b>找人</b><span id="stHitCount"></span></div>'
    + '<div class="st-find-body">'
    + '<div class="st-find-bar"><input id="stQ" placeholder="输入名字，如 李白" autocomplete="off" autocapitalize="off" spellcheck="false"><button id="stGo">搜索</button></div>'
    + '<div class="st-filters">'
    + '<label>年龄（岁）<input id="fAgeMin" type="number" inputmode="numeric" placeholder="不限"></label>'
    + '<label>年龄上限<input id="fAgeMax" type="number" inputmode="numeric" placeholder="不限"></label>'
    + '<label>出生地<input id="fPlace" placeholder="如 东亚"></label>'
    + '<label>出生年份<input id="fYear" type="number" inputmode="numeric" placeholder="如 1200"></label>'
    + '</div>'
    + '<div class="st-progress" id="stProg" hidden><i></i></div>'
    + '<div id="stHits"></div>'
    + '<button class="st-more" id="stMore" hidden>再挖一批</button>'
    + '</div></div>';

  function install() {
    var style = document.createElement('style');
    style.id = 'studio-style';
    style.textContent = CSS;
    document.head.appendChild(style);
    document.documentElement.classList.add('st-on');
    var root = document.createElement('div');
    root.id = 'studio';
    root.innerHTML = HTML;
    document.body.appendChild(root);
    render();
    bind();
  }

  /* ---------- 渲染 ---------- */
  function render() {
    var main = byId('stMain');
    if (!main) return;
    main.innerHTML = state.tab === 'log' ? logView() : buildView();
    if (state.tab === 'build') {
      paintFaces();
      refreshPackSelect();
    } else {
      renderLogCount();
    }
  }

  function buildView() {
    var custom = state.mode === 'cards';
    var body = ''
      + '<section class="st-sec"><label class="st-lab" for="stName">礼包名称</label>'
      + '<input class="st-in" id="stName" maxlength="40" placeholder="例如：给未来的自己" value="' + esc(state.name) + '"></section>'
      + '<section class="st-sec"><div class="st-lab">包含</div>'
      + '<div class="st-seg"><button data-mode="pack" class="' + (custom ? '' : 'on') + '">标准卡包</button>'
      + '<button data-mode="cards" class="' + (custom ? 'on' : '') + '">自定义卡片</button></div>';

    if (custom) {
      body += '<div class="st-cards" id="stCards">' + state.cards.map(cardRow).join('') + '</div>'
        + '<button class="st-add" id="stOpenFind">＋ 添加卡片</button>'
        + '<p class="st-hint">最多 24 张。每张卡的年龄可单独调整，范围是这个人真实活到的月龄。</p>';
    } else {
      body += '<div class="st-row"><select class="st-select" id="stPackSel"></select>'
        + '<input class="st-num" id="stCount" type="number" min="1" max="9" value="' + state.count + '"></div>'
        + '<p class="st-hint">数量指收到几个这样的卡包，最多 9 个。卡包内容仍由游戏抽取，礼物码只负责发放。</p>';
    }

    body += '</section>'
      + '<section class="st-sec"><label class="st-lab" for="stNote">留言（可选）</label>'
      + '<textarea class="st-ta" id="stNote" maxlength="160" placeholder="随礼包一起显示">' + esc(state.note) + '</textarea></section>'
      + '<section class="st-sec"><div class="st-lab">可兑换次数</div>'
      + '<div class="st-seg" id="stUses">' + USES.map(function (item) {
        return '<button type="button" data-uses="' + item.value + '" class="' + (state.uses === item.value ? 'on' : '') + '">' + item.label + '</button>';
      }).join('') + '</div>'
      + '<p class="st-hint">次数记在每台设备上，同一个码在各台设备各自计算。每次点生成都会得到一个新码，同一个礼包可以多生成几个分开发。</p></section>'
      + '<button class="st-primary" id="stMake">生成礼物码</button>'
      + '<div class="st-out" id="stOut"><h3>礼物码</h3>'
      + '<textarea class="st-code" id="stCode" readonly></textarea>'
      + '<div class="st-outrow"><button class="st-btn" data-copy="1">复制</button>'
      + '<button class="st-btn ghost" data-copy="0">分享</button></div>'
      + '<p class="st-note" id="stOutNote"></p></div>';
    return body;
  }

  function cardRow(card) {
    var key = card.key, id = idOf(key), age = ageOf(key);
    var identity;
    try { identity = C.identityOf(id); } catch (e) { identity = null; }
    var name = identity ? identity.name : '未知';
    var place = identity ? identity.place : '';
    return '<div class="st-card" data-key="' + esc(key) + '">'
      + '<canvas class="st-face" width="38" height="46" data-id="' + id + '" data-age="' + age + '"></canvas>'
      + '<div class="st-meta"><b>' + esc(name) + ' ' + tierGlyph(card.tier || 0) + '</b>'
      + '<span>' + years(age) + ' 岁 · ' + esc(place) + ' · ' + yearText(identity ? identity.birth : '') + '</span></div>'
      + '<input class="st-age" type="number" min="0" max="' + (identity ? years(identity.maxAge) : 120) + '" value="' + years(age) + '" data-age-for="' + esc(key) + '">'
      + '<button class="st-del" data-remove="' + esc(key) + '">×</button></div>';
  }

  function paintFaces() {
    var list = document.querySelectorAll('.st-face');
    for (var i = 0; i < list.length; i++) {
      var canvas = list[i];
      if (canvas.dataset.painted === '1') continue;
      var id = Number(canvas.dataset.id), age = Number(canvas.dataset.age);
      try {
        var person = C.loadPerson(id + ':' + age);
        C.pxPaint(canvas, C.pxBuild(person), 0);
        canvas.dataset.painted = '1';
      } catch (e) { }
    }
  }

  function packOptions() {
    var keys = Object.keys(C.PACK_KINDS).filter(function (k) { return k.indexOf('gift:') !== 0; });
    var out = [];
    keys.forEach(function (kind) {
      var meta = C.PACK_KINDS[kind];
      if (!meta || meta.gift || meta.famous) return;
      [1, 3, 5, 10].forEach(function (count) {
        out.push({ key: kind + ':' + count, name: meta.name + ' · ' + count + ' 张' });
      });
    });
    return out;
  }

  function refreshPackSelect() {
    var select = byId('stPackSel');
    if (!select) return;
    var options = packOptions();
    var found = false;
    select.innerHTML = options.map(function (item) {
      var on = item.key === state.pack;
      if (on) found = true;
      return '<option value="' + item.key + '"' + (on ? ' selected' : '') + '>' + esc(item.name) + '</option>';
    }).join('');
    if (!found && options.length) {
      state.pack = options[0].key;
      select.value = state.pack;
    }
  }

  /* ---------- 日志 ---------- */
  function logView() {
    if (!state.log.length) {
      return '<div class="st-empty">还没有记录。<br>生成礼物码后，这里会按类型留下痕迹。</div>';
    }
    var list = state.log.slice().reverse();
    return '<div class="st-sec"><div class="st-row" style="margin-bottom:12px">'
      + '<button class="st-btn ghost" data-export="all">导出全部</button>'
      + '<button class="st-btn ghost" data-export="pack">仅标准包</button>'
      + '<button class="st-btn ghost" data-export="gift">仅自定义</button></div>'
      + '<div class="st-log">' + list.map(function (entry) {
        var isGift = entry.type === 'gift';
        return '<div class="st-entry"><div class="st-entry-head">'
          + '<span class="st-tag' + (isGift ? ' gift' : '') + '">' + (isGift ? '自定义' : '标准包') + '</span>'
          + '<b>' + esc(entry.name || '未命名') + '</b>'
          + '<time>' + esc(fmtTime(entry.t)) + '</time></div>'
          + '<p>' + esc(entry.summary || '') + '</p>'
          + (entry.code ? '<p style="opacity:.7">' + esc(entry.code.slice(0, 60)) + (entry.code.length > 60 ? '…' : '') + '</p>' : '')
          + '</div>';
      }).join('') + '</div></div>';
  }

  function renderLogCount() {
    var tab = document.querySelector('[data-tab="log"]');
    if (tab) tab.textContent = '日志' + (state.log.length ? ' · ' + state.log.length : '');
  }

  function fmtTime(stamp) {
    var date = new Date(stamp || Date.now());
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return (date.getMonth() + 1) + '/' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  function exportLog(kind) {
    var rows = state.log.filter(function (entry) {
      return kind === 'all' || entry.type === kind;
    });
    if (!rows.length) { alert('这一类还没有记录'); return; }
    var lines = rows.map(function (entry) {
      return [fmtTime(entry.t), entry.type === 'gift' ? '自定义' : '标准包',
        entry.name || '', entry.summary || '', entry.code || ''].join(' | ');
    });
    var text = '千亿分之一 · 礼物码记录\n'
      + '导出时间 ' + new Date().toLocaleString() + '，共 ' + rows.length + ' 条\n'
      + '————————————————\n' + lines.join('\n');
    copy(text, function (ok) {
      alert(ok ? ('已复制 ' + rows.length + ' 条记录到剪贴板') : '复制失败，请重试');
    });
  }

  /* ---------- 生成 ---------- */
  function generate() {
    var message = byId('stOutNote');
    var out = byId('stOut');
    var code = '';
    try {
      if (state.mode === 'cards') {
        if (!state.cards.length) { alert('先添加至少一张卡'); return; }
        var cards = state.cards.map(function (c) { return c.key; });
        var tiers = state.cards.map(function (c) { return c.tier || 0; });
        code = C.packSeal.encode({ type: 'gift', cards: cards, tiers: tiers, n: state.name, m: state.note, uses: state.uses });
      } else {
        code = C.packSeal.encode({ type: 'pack', pack: state.pack, n: state.name, m: state.note, uses: state.uses });
      }
    } catch (e) {
      alert('生成失败：' + e.message);
      return;
    }
    if (!code) { alert('生成失败，请检查内容'); return; }
    out.classList.add('on');
    byId('stCode').value = code;
    var count = state.mode === 'cards' ? state.cards.length + ' 张卡' : state.pack;
    message.textContent = '共 ' + code.replace(/-/g, '').length + ' 个字符 · ' + usesLabel(state.uses) + '。在游戏「关于 → 礼物码」里粘贴即可。';
    state.log.push({
      t: Date.now(),
      type: state.mode === 'cards' ? 'gift' : 'pack',
      name: state.name || (state.mode === 'cards' ? '自定义卡包' : '标准卡包'),
      uses: state.uses,
      summary: count + ' · ' + usesLabel(state.uses) + (state.note ? ' · ' + state.note.slice(0, 40) : ''),
      code: code
    });
    state.log = state.log.slice(-400);
    persist();
    if (state.tab === 'log') render(); else renderLogCount();
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function copy(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done && done(true); }, function () { fallback(); });
    } else fallback();
    function fallback() {
      var area = document.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { }
      area.remove();
      done && done(ok);
    }
  }

  function share(text) {
    if (navigator.share) {
      navigator.share({ title: '千亿分之一 · 礼物码', text: text }).catch(function () { });
    } else {
      copy(text, function (ok) { if (!ok) alert('当前环境不支持分享，请手动复制'); });
    }
  }

  /* ---------- 搜索 ---------- */
  var histIndex = null;
  var lastHits = [];
  var lastQuery = '';
  var scanToken = 0;

  function ensureHistory() {
    if (histIndex) return histIndex;
    histIndex = [];
    for (var i = 0; i < C.historicalRows.length; i++) {
      var row = C.historicalRows[i], id = row[0];
      try {
        var identity = C.identityOf(id);
        if (!identity || !identity.name) continue;
        histIndex.push({ id: id, name: identity.name, place: identity.place || '', birth: identity.birth, maxAge: identity.maxAge, female: identity.female });
      } catch (e) { }
    }
    return histIndex;
  }

  function currentFilters() {
    var num = function (id) {
      var value = Number(byId(id) && byId(id).value);
      return isFinite(value) && byId(id).value !== '' ? value : null;
    };
    return {
      ageMin: num('fAgeMin'),
      ageMax: num('fAgeMax'),
      place: (byId('fPlace') ? byId('fPlace').value : '').trim(),
      year: num('fYear')
    };
  }

  function accept(record, filters) {
    if (filters.place && String(record.place).indexOf(filters.place) < 0) return false;
    if (filters.year != null && Math.abs(Math.round(record.birth) - filters.year) > 60) return false;
    var ageYears = years(record.age);
    if (filters.ageMin != null && ageYears < filters.ageMin) return false;
    if (filters.ageMax != null && ageYears > filters.ageMax) return false;
    return true;
  }

  function makeRecord(id, identity) {
    var maxAge = identity.maxAge;
    // 默认落在成年到中年，避免结果里扎堆出现夭折的婴儿；真实上限仍然遵守
    var age = Math.round(maxAge * (0.52 + Math.random() * 0.32));
    age = Math.min(maxAge, Math.max(Math.min(maxAge, 240), age));
    return { id: id, age: age, name: identity.name, place: identity.place || '', birth: identity.birth, tier: null };
  }

  function runSearch(mode) {
    var query = (byId('stQ') ? byId('stQ').value : '').trim();
    var filters = currentFilters();
    var container = byId('stHits');
    var token = ++scanToken;
    if (mode !== 'more') lastHits = [];
    lastQuery = query;

    if (!query && mode !== 'more') {
      container.innerHTML = '<div class="st-empty">输入名字开始搜索。<br>历史人物可以精确找到；普通人每次会随机扫一批，可以反复「再挖一批」。</div>';
      byId('stMore').hidden = true;
      byId('stHitCount').textContent = '';
      return;
    }

    var progress = byId('stProg');
    if (progress) { progress.hidden = false; progress.firstElementChild.style.width = '0'; }
    byId('stMore').hidden = true;

    var seen = {};
    lastHits.forEach(function (hit) { seen[hit.id + ':' + hit.age] = 1; });
    var hits = lastHits.slice();
    var started = performance.now();

    function push(record) {
      if (hits.length >= 500) return false;
      if (!accept(record, filters)) return true;
      var key = record.id + ':' + record.age;
      if (seen[key]) return true;
      seen[key] = 1;
      hits.push(record);
      return true;
    }

    // 历史人物精确匹配
    var history = ensureHistory();
    if (query) {
      for (var i = 0; i < history.length; i++) {
        var person = history[i];
        if (person.name.indexOf(query) < 0) continue;
        var record = makeRecord(person.id, person);
        record.historical = true;
        if (!push(record)) break;
      }
    }

    // 随机人群：分帧扫描，边扫边出结果
    var target = query ? 300000 : 800;
    var scanned = 0;
    var batch = 1500;

    function step() {
      if (token !== scanToken) return;
      var sliceStart = performance.now();
      while (scanned < target && hits.length < 500) {
        scanned++;
        var id = 1 + Math.floor(Math.random() * 100000000000);
        var identity;
        try { identity = C.identityOf(id); } catch (e) { continue; }
        if (!identity || !identity.name) continue;
        if (query && identity.name.indexOf(query) < 0) continue;
        push(makeRecord(id, identity));
        if (performance.now() - sliceStart > 18) break;
      }
      if (progress) progress.firstElementChild.style.width = Math.min(100, scanned / target * 100) + '%';
      byId('stHitCount').textContent = hits.length + ' 个';
      if (scanned < target && hits.length < 500) {
        requestAnimationFrame(step);
      } else {
        finish();
      }
    }

    function finish() {
      lastHits = hits;
      if (progress) progress.hidden = true;
      renderHits(hits, query);
      byId('stMore').hidden = false;
      byId('stMore').textContent = hits.length >= 500 ? '已到上限，重新搜索可换一批' : '再挖一批';
      enrichTiers(hits);
    }

    if (progress) progress.firstElementChild.style.width = '3%';
    requestAnimationFrame(step);
  }

  function renderHits(hits, query) {
    var container = byId('stHits');
    if (!hits.length) {
      container.innerHTML = '<div class="st-empty">没有找到' + (query ? '「' + esc(query) + '」' : '符合条件的人') + '。<br>换个名字，或放宽年龄和出生地。</div>';
      return;
    }
    var chosen = {};
    state.cards.forEach(function (card) { chosen[card.key] = 1; });
    container.innerHTML = hits.slice(0, 300).map(function (hit, index) {
      var key = hit.id + ':' + hit.age;
      var taken = chosen[key];
      return '<div class="st-hit" data-hit="' + index + '">'
        + '<i class="st-dot" style="background:' + (TIER_COLOR[hit.tier || 0]) + '"></i>'
        + '<div class="st-hitmeta"><b>' + esc(hit.name) + '</b>'
        + '<span>' + years(hit.age) + ' 岁 · ' + esc(hit.place) + ' · ' + yearText(hit.birth) + '</span></div>'
        + (hit.tier == null ? '' : tierGlyph(hit.tier))
        + '<button class="st-pick" data-pick="' + index + '"' + (taken ? ' disabled' : '') + '>' + (taken ? '✓' : '＋') + '</button>'
        + '</div>';
    }).join('');
  }

  function enrichTiers(hits) {
    var pending = hits.filter(function (hit) { return hit.tier == null; }).slice(0, 160);
    var at = 0;
    function step() {
      var stop = performance.now() + 12;
      while (at < pending.length && performance.now() < stop) {
        var hit = pending[at++];
        try { hit.tier = C.loadPerson(hit.id + ':' + hit.age).tier; } catch (e) { hit.tier = 0; }
      }
      renderHits(lastHits, lastQuery);
      if (at < pending.length) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function addCard(hit) {
    if (state.cards.length >= 24) { alert('最多 24 张'); return; }
    var key = hit.id + ':' + hit.age;
    if (state.cards.some(function (c) { return c.key === key; })) return;
    state.cards.push({ key: key, tier: hit.tier || 0 });
    state.mode = 'cards';
    persist();
    if (state.tab === 'build') render();
  }

  /* ---------- 事件 ---------- */
  function bind() {
    var root = byId('studio');

    root.addEventListener('click', function (event) {
      var tab = event.target.closest('[data-tab]');
      if (tab) {
        state.tab = tab.dataset.tab;
        document.querySelectorAll('.st-tab').forEach(function (button) {
          button.classList.toggle('on', button.dataset.tab === state.tab);
        });
        if (state.tab === 'log') renderLogCount();
        render();
        return;
      }

      var mode = event.target.closest('[data-mode]');
      if (mode) {
        state.mode = mode.dataset.mode;
        persist();
        render();
        return;
      }

      var usesButton = event.target.closest('[data-uses]');
      if (usesButton) {
        state.uses = Number(usesButton.dataset.uses) || 1;
        persist();
        render();
        return;
      }

      if (event.target.closest('#stOpenFind')) {
        byId('stFind').classList.add('on');
        byId('stHits').innerHTML = '<div class="st-empty">输入名字开始搜索。<br>历史人物可以精确找到；普通人每次会随机扫一批，可以反复「再挖一批」。</div>';
        byId('stMore').hidden = true;
        byId('stHitCount').textContent = '';
        setTimeout(function () { byId('stQ').focus(); }, 120);
        return;
      }

      var remove = event.target.closest('[data-remove]');
      if (remove) {
        state.cards = state.cards.filter(function (c) { return c.key !== remove.dataset.remove; });
        persist(); render();
        return;
      }

      if (event.target.closest('#stMake')) { generate(); return; }

      var copyButton = event.target.closest('[data-copy]');
      if (copyButton) {
        var code = byId('stCode').value;
        if (!code) return;
        if (copyButton.dataset.copy === '1') {
          copy(code, function (ok) { copyButton.textContent = ok ? '已复制' : '复制失败'; setTimeout(function () { copyButton.textContent = '复制'; }, 1600); });
        } else {
          share(code);
        }
        return;
      }

      var exportButton = event.target.closest('[data-export]');
      if (exportButton) { exportLog(exportButton.dataset.export); return; }

      var findClose = event.target.closest('[data-find="close"]');
      if (findClose) { byId('stFind').classList.remove('on'); return; }

      var pick = event.target.closest('[data-pick]');
      if (pick) {
        var index = Number(pick.dataset.pick);
        var hit = lastHits[index];
        if (hit) {
          addCard(hit);
          pick.disabled = true;
          pick.textContent = '✓';
          var chosen = {};
          state.cards.forEach(function (c) { chosen[c.key] = 1; });
          if (byId('stHitCount')) byId('stHitCount').textContent = lastHits.length + ' 个 · 已选 ' + state.cards.length;
        }
        return;
      }
    });

    root.addEventListener('input', function (event) {
      var id = event.target.id;
      if (id === 'stName') { state.name = event.target.value.slice(0, 40); persist(); return; }
      if (id === 'stNote') { state.note = event.target.value.slice(0, 160); persist(); return; }
      if (id === 'stCount') {
        var value = Math.max(1, Math.min(9, Number(event.target.value) || 1));
        state.count = value;
        var parts = String(state.pack).split(':');
        state.pack = parts[0] + ':' + (value === 1 ? 1 : value);
        persist();
        refreshPackSelect();
        return;
      }
      if (event.target.dataset && event.target.dataset.ageFor) {
        var key = event.target.dataset.ageFor;
        var card = state.cards.filter(function (c) { return c.key === key; })[0];
        if (!card) return;
        var identity;
        try { identity = C.identityOf(idOf(key)); } catch (e) { identity = null; }
        var maxYears = identity ? years(identity.maxAge) : 120;
        var ageYears = Math.max(0, Math.min(maxYears, Number(event.target.value) || 0));
        var newKey = idOf(key) + ':' + (ageYears * 12 + 6);
        card.key = newKey;
        try { card.tier = C.loadPerson(newKey).tier; } catch (e) { }
        persist();
        // 只更新这一行的文字，避免整页重绘打断输入
        var row = event.target.closest('.st-card');
        if (row) {
          row.dataset.key = newKey;
          event.target.dataset.ageFor = newKey;
          var meta = row.querySelector('.st-meta span');
          if (meta) meta.textContent = ageYears + ' 岁 · ' + (identity ? identity.place : '') + ' · ' + yearText(identity ? identity.birth : '');
          var label = row.querySelector('.st-meta b');
          if (label) label.innerHTML = esc(identity ? identity.name : '未知') + ' ' + tierGlyph(card.tier || 0);
          var face = row.querySelector('.st-face');
          if (face) { face.dataset.age = newKey.split(':')[1]; face.dataset.painted = '0'; paintFaces(); }
        }
      }
    });

    root.addEventListener('change', function (event) {
      if (event.target.id === 'stPackSel') {
        state.pack = event.target.value;
        state.count = Number(String(state.pack).split(':')[1]) || 1;
        persist();
        var field = byId('stCount');
        if (field) field.value = state.count;
      }
    });

    byId('stGo').addEventListener('click', function () { runSearch(); });
    byId('stQ').addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); runSearch(); }
    });
    byId('stMore').addEventListener('click', function () { runSearch(lastHits.length ? 'more' : undefined); });
    ['fAgeMin', 'fAgeMax', 'fPlace', 'fYear'].forEach(function (id) {
      var field = byId(id);
      if (!field) return;
      field.addEventListener('change', function () { if (lastHits.length) runSearch('more'); });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install);
  } else {
    install();
  }
})();
