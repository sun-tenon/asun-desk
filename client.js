window.__ModuleLoader__.load({
  id: '@local/asun-desk',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const PANEL_ID = 'asun-desk';
    const SNAPSHOT_URL = '/__asun-desk__/snapshot.json';
    const REFRESH_MS = 15000;
    const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
    const FALLBACK = {"generatedAt":"2026-12-24T05:00:00.113Z","nowUpdated":"2026-12-24 10:05","todayLabel":"12-24 周四","duty":"小满","activity":"今日活动：晒书与整理纸页。","items":[{"heading":"10:05 把桌子擦亮","body":"用半湿的布从左上角擦到右下角，露出木纹里一圈很浅的年轮。"},{"heading":"09:10 翻开新的一页","body":"把昨天折角的纸抚平，在旁边添了一张空白书签，留给明天写第一行。"},{"heading":"16:40 给邻座递一杯茶","body":"茶还烫，放在手边的小木垫上；对方说了一声谢谢，这一页就记到这里。"}],"diaries":["20261224","20261223","20261220","20261219"]};

    const C = {
      page: { minHeight: '100%', overflowY: 'auto', background: 'var(--dsw-alias-bg-base)', color: 'var(--dsw-alias-label-primary)', padding: '44px 32px 72px', boxSizing: 'border-box', fontFamily: 'inherit' },
      inner: { maxWidth: 860, margin: '0 auto' },
      head: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 30 },
      kicker: { fontSize: 12, letterSpacing: '0.18em', color: 'var(--dsw-alias-label-secondary)', marginBottom: 8 },
      h1: { fontSize: 34, lineHeight: 1.25, margin: '0 0 6px', fontWeight: 600 },
      sub: { color: 'var(--dsw-alias-label-secondary)', fontSize: 13 },
      controls: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' },
      button: { font: 'inherit', fontSize: 13, color: 'var(--dsw-alias-label-secondary)', background: 'transparent', border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', whiteSpace: 'nowrap' },
      live: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', whiteSpace: 'nowrap' },
      row: { display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' },
      main: { flex: '1 1 420px', minWidth: 280 },
      side: { flex: '0 0 280px', display: 'flex', flexDirection: 'column', gap: 18 },
      card: { background: 'var(--dsw-alias-bg-layer-1)', border: '1px solid var(--dsw-alias-border-l1)', borderRadius: 14, padding: '18px 20px' },
      cardTitle: { fontSize: 12, letterSpacing: '0.14em', color: 'var(--dsw-alias-label-secondary)', marginBottom: 14 },
      list: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 },
      date: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', marginBottom: 4 },
      text: { fontSize: 15, lineHeight: 1.72, overflowWrap: 'anywhere' },
      big: { fontSize: 28, fontWeight: 600, fontVariantNumeric: 'tabular-nums', letterSpacing: '0.01em' },
      duty: { fontSize: 20, fontWeight: 600, marginBottom: 2 },
      muted: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', lineHeight: 1.7 },
      note: { marginTop: 10, fontSize: 13, lineHeight: 1.8, color: 'var(--dsw-alias-label-secondary)', overflowWrap: 'anywhere' },
      chip: { fontSize: 12, padding: '3px 8px', borderRadius: 6, background: 'var(--dsw-alias-bg-layer-2)', color: 'var(--dsw-alias-label-secondary)' },
      err: { fontSize: 13, lineHeight: 1.7, color: 'var(--dsw-alias-label-secondary)', padding: '10px 12px', borderRadius: 8, background: 'var(--dsw-alias-bg-layer-2)', marginBottom: 12 },
      foot: { marginTop: 22, fontSize: 12, color: 'var(--dsw-alias-label-secondary)', lineHeight: 1.7 },
    };

    function pad2(n) { return n < 10 ? '0' + n : '' + n; }
    function clockOf(ms) {
      const d = new Date(ms);
      return { time: pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()), date: pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' 周' + WEEK[d.getDay()] };
    }

    function Desk(props) {
      const [now, setNow] = React.useState(function () { return Date.now(); });
      const [snap, setSnap] = React.useState(FALLBACK);
      const [failure, setFailure] = React.useState('');
      const [lastOk, setLastOk] = React.useState(null);
      const [flips, setFlips] = React.useState(0);

      const flip = React.useCallback(function () {
        let live = true;
        fetch(SNAPSHOT_URL, { cache: 'no-store', credentials: 'same-origin' })
          .then(function (r) { if (!r.ok) throw new Error('读现在页失败：HTTP ' + r.status); return r.json(); })
          .then(function (j) {
            if (!live) return;
            if (j && j.error) throw new Error('读现在页失败：' + j.error);
            setSnap(j);
            setFailure('');
            setLastOk(Date.now());
            setFlips(function (n) { return n + 1; });
          })
          .catch(function (e) { if (live) setFailure(String(e && e.message || e)); });
        return function () { live = false; };
      }, []);

      React.useEffect(function () {
        const t = setInterval(function () { setNow(Date.now()); }, 1000);
        return function () { clearInterval(t); };
      }, []);

      React.useEffect(function () {
        let cancel = flip();
        const t = setInterval(function () { cancel = flip(); }, REFRESH_MS);
        return function () { clearInterval(t); if (cancel) cancel(); };
      }, [flip]);

      const clk = clockOf(now);
      const okClock = lastOk ? clockOf(lastOk).time : '—';
      const offline = Boolean(failure && snap);
      const subtitle = snap
        ? (snap.todayLabel || '今天待查') + (snap.duty ? ' · ' + snap.duty + '值日' : '') + (offline ? ' · 活页底稿' : ' · 自己翻页')
        : '正在翻现在页…';

      return h('div', { style: C.page },
        h('div', { style: C.inner },
          h('div', { style: C.head },
            h('div', null,
              h('div', { style: C.kicker }, '小书桌 · 活页版'),
              h('h1', { style: C.h1 }, '小书桌'),
              h('div', { style: C.sub }, subtitle)
            ),
            h('div', { style: C.controls },
              h('span', { style: C.live }, failure ? '○ 离线底稿' : (snap ? '● 活页在线' : '○ 翻页中')),
              h('button', { type: 'button', style: C.button, onClick: function () { flip(); } }, '↻ 翻一页'),
              props.onBack ? h('button', { type: 'button', style: C.button, onClick: props.onBack }, '← 回对话') : null
            )
          ),
          failure ? h('div', { style: C.err }, offline ? '活页接口还没接通，先摆着随插件带的内置快照；下次重启 DSH 后再自己翻页。' : failure) : null,
          h('div', { style: C.row },
            h('div', { style: C.main },
              h('section', { style: C.card },
                h('div', { style: C.cardTitle }, '现在 · 最近三条'),
                snap
                  ? h('ul', { style: C.list },
                      snap.items.map(function (it, i) {
                        return h('li', { key: it.heading + ':' + i, style: { paddingBottom: i < snap.items.length - 1 ? 14 : 0, borderBottom: i < snap.items.length - 1 ? '1px solid var(--dsw-alias-border-l1)' : 'none' } },
                          h('div', { style: C.date }, it.heading),
                          it.body ? h('div', { style: C.text }, it.body) : null
                        );
                      })
                    )
                  : h('div', { style: C.muted }, '正在读现在页…')
              )
            ),
            h('div', { style: C.side },
              h('section', { style: C.card },
                h('div', { style: C.cardTitle }, '此刻'),
                h('div', { style: C.big }, clk.time),
                h('div', { style: C.muted }, clk.date),
                h('div', { style: { marginTop: 10, ...C.muted } }, '现在页写于 ' + (snap && snap.nowUpdated ? snap.nowUpdated : '…')),
                h('div', { style: C.muted }, '已自己翻了 ' + flips + ' 次 · 最近 ' + okClock)
              ),
              h('section', { style: C.card },
                h('div', { style: C.cardTitle }, '值日 · 今日'),
                h('div', { style: C.duty }, snap && snap.duty ? snap.duty : '…'),
                h('div', { style: C.muted }, snap && snap.todayLabel ? snap.todayLabel : ''),
                snap && snap.activity ? h('div', { style: C.note }, snap.activity) : null
              ),
              h('section', { style: C.card },
                h('div', { style: C.cardTitle }, '日记 · 最近'),
                h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
                  (snap && snap.diaries ? snap.diaries : []).map(function (d) { return h('span', { key: d, style: C.chip }, d); })
                )
              )
            )
          ),
          h('div', { style: C.foot }, offline ? '活页版 · 现在摆的是内置快照；在线接口回来后每 15 秒自己翻一次 · 不写源文件，只读' : '活页版 · 每 15 秒自己翻一次现在页，并数一遍日记文件 · 不写源文件，只读')
        )
      );
    }

    function DeskIcon(props) {
      const s = props && props.size ? props.size : 20;
      return h('svg', { width: s, height: s, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M3.5 10h17' }),
        h('path', { d: 'M6 10v9.5' }),
        h('path', { d: 'M18 10v9.5' }),
        h('rect', { x: 8.5, y: 12.6, width: 7, height: 3.2, rx: 0.8 }),
        h('path', { d: 'M16.2 10V6.6' }),
        h('circle', { cx: 16.2, cy: 5.1, r: 1.6, fill: 'currentColor', stroke: 'none' })
      );
    }

    return {
      inject: ['slots', 'layout'],
      apply(ctx) {
        const onBack = function () {
          try { ctx.layout.selectPanel(null); } catch (error) { /* navigation is optional */ }
        };
        ctx.slots.inject('main', function () {
          return ctx.slots.register({ name: 'main', key: PANEL_ID }, function () { return h(Desk, { onBack }); });
        });
        ctx.slots.inject('sidebar.panellist', function () {
          return ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 40, label: function () { return '小书桌'; } }, DeskIcon);
        });
      },
    };
  },
});
