// =====================================================================
// โหมดจอทีวี 16:9 (TV / Slide export) สำหรับเมนู งบประมาณ & พัสดุ
// - แสดงรายงานเป็นสไลด์ 1920×1080 เปิดเต็มจอบนทีวีได้ เล่นวนอัตโนมัติได้
// - ดาวน์โหลดเป็นภาพ PNG 1920×1080 (ทีละหน้า หรือทุกหน้า)
// อาศัยข้อมูลจาก window.bgtInternals (js/budget.js)
// =====================================================================
(function () {
  'use strict';

  const W = 1920;
  const H = 1080;
  const AUTO_SECONDS = 15;

  const THEMES = {
    dark: {
      cls: 'tv-dark', text: '#f8fafc', muted: '#94a3b8', grid: 'rgba(255,255,255,0.10)',
      track: 'rgba(255,255,255,0.12)', accent: '#60a5fa', remain: 'rgba(148,163,184,0.35)', bg: '#0b1530'
    },
    light: {
      cls: 'tv-light', text: '#0f172a', muted: '#64748b', grid: '#e2e8f0',
      track: '#e2e8f0', accent: '#2563eb', remain: 'rgba(148,163,184,0.45)', bg: '#f1f5f9'
    }
  };

  const tv = { slides: [], index: 0, charts: [], theme: 'dark', timer: null, hideTimer: null, busy: false };

  const B = () => window.bgtInternals;
  const esc = s => escapeHtml(String(s ?? ''));
  const cut = (s, n) => {
    const t = String(s ?? '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1) + '…' : t;
  };
  const num = n => Number(n || 0).toLocaleString('th-TH', { maximumFractionDigits: 0 });
  const mb = n => (Number(n || 0) / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // ---------------------------------------------------------------
  // Script loader (html2canvas only loads when exporting an image)
  // ---------------------------------------------------------------
  let h2cLoading = null;
  function ensureHtml2canvas() {
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    if (!h2cLoading) {
      h2cLoading = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'vendor/html2canvas/html2canvas.min.js';
        s.onload = () => resolve(window.html2canvas);
        s.onerror = () => { h2cLoading = null; reject(new Error('โหลดตัวส่งออกภาพไม่สำเร็จ')); };
        document.head.appendChild(s);
      });
    }
    return h2cLoading;
  }

  // ---------------------------------------------------------------
  // Chart helpers (fixed size, no animation → identical on screen and in PNG)
  // ---------------------------------------------------------------
  function destroyCharts() {
    tv.charts.forEach(c => c.destroy());
    tv.charts = [];
  }

  function chart(id, config) {
    const el = document.getElementById(id);
    if (!el || typeof Chart === 'undefined') return;
    const th = THEMES[tv.theme];
    config.options = config.options || {};
    config.options.responsive = false;
    config.options.animation = false;
    config.options.devicePixelRatio = 1.5;
    config.options.color = th.text;
    config.options.font = { family: "'Prompt', sans-serif", size: 20 };
    tv.charts.push(new Chart(el.getContext('2d'), config));
  }

  function axis(extra = {}) {
    const th = THEMES[tv.theme];
    return {
      grid: { color: th.grid },
      border: { display: false },
      ticks: { color: th.muted, font: { family: "'Prompt', sans-serif", size: 18 } },
      ...extra
    };
  }

  const legend = (show = true) => {
    const th = THEMES[tv.theme];
    return { display: show, position: 'bottom', labels: { color: th.text, boxWidth: 22, padding: 22, font: { family: "'Prompt', sans-serif", size: 19 } } };
  };

  // vertical dashed line at the target value on horizontal %-bars
  const targetLine = target => ({
    id: 'tvTarget',
    afterDatasetsDraw(c) {
      const x = c.scales.x.getPixelForValue(target);
      const { top, bottom } = c.chartArea;
      const g = c.ctx;
      g.save();
      g.strokeStyle = '#ef4444';
      g.lineWidth = 4;
      g.setLineDash([10, 8]);
      g.beginPath();
      g.moveTo(x, top - 6);
      g.lineTo(x, bottom);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#ef4444';
      g.font = "600 18px 'Prompt', sans-serif";
      g.textAlign = 'center';
      g.fillText(`เป้า ${B().fmtPct(target)}%`, x, top - 14);
      g.restore();
    }
  });

  // value labels at the end of horizontal bars
  const barValueLabels = fmt => ({
    id: 'tvValues',
    afterDatasetsDraw(c) {
      const th = THEMES[tv.theme];
      const g = c.ctx;
      const metaIdx = c.data.datasets.length - 1;
      const meta = c.getDatasetMeta(metaIdx);
      g.save();
      g.fillStyle = th.text;
      g.font = "600 19px 'Prompt', sans-serif";
      g.textBaseline = 'middle';
      meta.data.forEach((bar, i) => {
        const label = fmt(i);
        if (label) g.fillText(label, bar.x + 12, bar.y);
      });
      g.restore();
    }
  });

  const stageColor = name => {
    const rank = B().stageRank(name);
    if (/ครบ/.test(name)) return '#10b981';
    if (/ยังไม่เริ่ม/.test(name)) return '#ef4444';
    if (rank <= 2) return '#f97316';
    if (rank <= 4) return '#f59e0b';
    if (rank < 50) return '#0ea5e9';
    return '#64748b';
  };

  // ---------------------------------------------------------------
  // Shared slide pieces
  // ---------------------------------------------------------------
  function header(title, subtitle, badge) {
    const s = B().store.settings;
    return `
      <div class="tv-head">
        <div class="tv-head-left">
          <div class="tv-seal"><i class="bi bi-bank2"></i></div>
          <div>
            <div class="tv-org">${esc(s.orgName)} <span class="tv-muted">• ${esc(s.orgParent)}</span></div>
            <div class="tv-title">${title}</div>
          </div>
        </div>
        <div class="tv-head-right">
          ${badge || ''}
          <div class="tv-muted">${subtitle}</div>
        </div>
      </div>`;
  }

  function footer(meta, page, total) {
    return `
      <div class="tv-foot">
        <span><i class="bi bi-database me-2"></i>${esc(cut(meta.name, 70))}${meta.sample ? ' <b class="tv-sample">ข้อมูลตัวอย่าง</b>' : ''}</span>
        <span>ข้อมูล ณ ${esc(B().thaiDate())} • หน้า ${page}/${total}</span>
      </div>`;
  }

  function kpi({ label, value, unit, sub, color, icon, progress, marker }) {
    return `
      <div class="tv-card tv-kpi" style="--c:${color};">
        <div class="tv-kpi-top"><span>${label}</span><i class="bi ${icon}"></i></div>
        <div class="tv-kpi-value">${value}${unit ? `<small>${unit}</small>` : ''}</div>
        <div class="tv-kpi-sub">${sub}</div>
        ${progress === undefined ? '' : `
          <div class="tv-bar"><div style="width:${Math.min(100, progress)}%;"></div>
            ${marker !== undefined ? `<span style="left:${Math.min(100, marker)}%;"></span>` : ''}
          </div>`}
      </div>`;
  }

  function statusPill(st) {
    return `<span class="tv-pill" style="--c:${st.color};"><i class="bi ${st.icon}"></i>${st.label}</span>`;
  }

  function noteList(items, cls, max) {
    return items.slice(0, max).map(t => `<div class="tv-note tv-note-${cls}">${esc(cut(t, 130))}</div>`).join('');
  }

  // ---------------------------------------------------------------
  // Budget slides
  // ---------------------------------------------------------------
  function budgetSlides() {
    const b = B();
    const a = b.analyzeBudget();
    const meta = b.store.budget.meta;
    if (!a.rows.length) return [];
    const th = () => THEMES[tv.theme];
    const sub = `ปีงบประมาณ ${a.fy} • ณ สิ้นไตรมาสที่ ${a.quarter}`;
    const targetBadge = `<div class="tv-target">${esc(a.targetLabel)} ไตรมาส ${a.quarter}: <b>${b.fmtPct(a.target)}%</b></div>`;
    const notStartedAmt = b.sum(a.notStarted, r => r.allocated);
    const summary = (b.aiSummary.budget || a.narrative);
    const gap = a.disbPct - a.target;

    const slides = [];

    // 1) Overview
    slides.push({
      name: 'ภาพรวม',
      html: total => `
        ${header('รายงานผลการเบิกจ่ายงบประมาณ', sub, targetBadge)}
        <div class="tv-grid tv-g-overview">
          <div class="tv-card tv-gauge-card">
            <div class="tv-card-title">อัตราการเบิกจ่ายเทียบเป้าหมาย</div>
            <div class="tv-gauge">
              <canvas id="tvGauge" width="588" height="320"></canvas>
              <div class="tv-gauge-label">
                <div class="tv-gauge-value" style="color:${a.overall.color};">${b.fmtPct(a.disbPct)}%</div>
                <div class="tv-muted">เป้าหมาย ${b.fmtPct(a.target)}%</div>
              </div>
            </div>
            <div class="tv-gauge-status">
              ${statusPill(a.overall)}
              <span class="tv-gap" style="color:${a.overall.color};">${gap >= 0 ? '+' : '−'}${b.fmtPct(Math.abs(gap))} จุด</span>
            </div>
          </div>
          <div class="tv-kpis">
            ${kpi({ label: 'งบประมาณที่ได้รับจัดสรร', value: mb(a.alloc), unit: 'ล้านบาท', sub: `${num(a.rows.length)} รายการ`, color: '#3b82f6', icon: 'bi-wallet2' })}
            ${kpi({ label: 'เบิกจ่ายแล้ว', value: mb(a.disb), unit: 'ล้านบาท', sub: `ร้อยละ ${b.fmtPct(a.disbPct)} ของงบจัดสรร`, color: a.overall.color, icon: 'bi-cash-coin', progress: a.disbPct, marker: a.target })}
            ${(a.hasStatus && a.comm === 0)
              ? kpi({ label: 'ยังไม่เริ่มดำเนินการ', value: num(a.notStarted.length), unit: 'รายการ', sub: `วงเงิน ${mb(notStartedAmt)} ล้านบาท (${b.fmtPct(b.pct(notStartedAmt, a.alloc))}%)`, color: '#ef4444', icon: 'bi-hourglass-split', progress: b.pct(notStartedAmt, a.alloc) })
              : kpi({ label: 'ก่อหนี้ผูกพัน', value: mb(a.comm), unit: 'ล้านบาท', sub: `ร้อยละ ${b.fmtPct(b.pct(a.comm, a.alloc))} ของงบจัดสรร`, color: '#f59e0b', icon: 'bi-file-earmark-text', progress: b.pct(a.comm, a.alloc) })}
            ${kpi({ label: 'งบประมาณคงเหลือ', value: mb(a.remain), unit: 'ล้านบาท', sub: `ร้อยละ ${b.fmtPct(b.pct(a.remain, a.alloc))} ของงบจัดสรร`, color: '#a78bfa', icon: 'bi-piggy-bank', progress: b.pct(a.remain, a.alloc) })}
          </div>
          <div class="tv-card tv-summary">
            <div class="tv-card-title"><i class="bi bi-file-earmark-bar-graph me-2"></i>สรุปสำหรับผู้บริหาร</div>
            <div class="tv-summary-text">${esc(cut(summary, 430))}</div>
          </div>
        </div>
        ${footer(meta, 1, total)}`,
      draw() {
        const t = th();
        chart('tvGauge', {
          type: 'doughnut',
          data: {
            datasets: [{
              data: [Math.min(100, a.disbPct), Math.max(0, 100 - a.disbPct)],
              backgroundColor: [a.overall.color, t.track], borderWidth: 0
            }]
          },
          options: { rotation: -90, circumference: 180, cutout: '74%', plugins: { legend: { display: false }, tooltip: { enabled: false } } },
          plugins: [{
            id: 'tvGaugeTarget',
            afterDatasetsDraw(c) {
              const m = c.getDatasetMeta(0).data[0];
              if (!m) return;
              const ang = Math.PI + (Math.min(100, a.target) / 100) * Math.PI;
              const g = c.ctx;
              g.save();
              g.strokeStyle = t.text;
              g.lineWidth = 6;
              g.beginPath();
              g.moveTo(m.x + Math.cos(ang) * (m.innerRadius - 10), m.y + Math.sin(ang) * (m.innerRadius - 10));
              g.lineTo(m.x + Math.cos(ang) * (m.outerRadius + 10), m.y + Math.sin(ang) * (m.outerRadius + 10));
              g.stroke();
              g.restore();
            }
          }]
        });
      }
    });

    // 2) Progress by group (+ quarterly trend)
    const groups = a.byDept.slice(0, 10);
    slides.push({
      name: `ราย${a.groupLabel}`,
      html: total => `
        ${header(`ผลการเบิกจ่ายราย${esc(a.groupLabel)} เทียบเป้าหมาย`, sub, targetBadge)}
        <div class="tv-grid tv-g-split">
          <div class="tv-card">
            <div class="tv-card-title">ร้อยละการเบิกจ่ายราย${esc(a.groupLabel)}${a.byDept.length > 10 ? ' (10 อันดับวงเงินสูงสุด)' : ''}</div>
            <canvas id="tvGroups" width="1028" height="${groups.length > 4 ? 610 : 64 + groups.length * 92}"></canvas>
            <div class="tv-legend-row">
              <span><i class="tv-dot" style="background:#10b981"></i>ตามเป้า</span>
              <span><i class="tv-dot" style="background:#f59e0b"></i>ใกล้เป้า (ไม่เกิน ${b.fmtPct(a.margin)} จุด)</span>
              <span><i class="tv-dot" style="background:#ef4444"></i>ต่ำกว่าเป้า</span>
            </div>
            ${groups.length <= 4 ? `
            <div class="tv-tiles">
              ${groups.map(d => `
                <div class="tv-tile" style="--c:${d.status.color};">
                  <div class="tv-tile-name">${esc(cut(d.name, 24))}</div>
                  <div class="tv-tile-value">${b.fmtPct(d.disbPct)}%</div>
                  <div class="tv-muted">เบิกจ่าย ${mb(d.disbursed)} / ${mb(d.allocated)} ล้านบาท</div>
                  <div class="tv-muted">${num(d.count)} รายการ</div>
                </div>`).join('')}
            </div>` : ''}
          </div>
          <div class="tv-col">
            <div class="tv-card">
              <div class="tv-card-title">เบิกจ่ายสะสมรายไตรมาส (ร้อยละ)</div>
              <canvas id="tvTrend" width="608" height="330"></canvas>
            </div>
            <div class="tv-card tv-grow">
              <div class="tv-card-title">วงเงินราย${esc(a.groupLabel)} (ล้านบาท)</div>
              <table class="tv-table">
                <tbody>
                  ${groups.slice(0, 5).map(d => `
                    <tr><td>${esc(cut(d.name, 26))}</td><td class="r">${mb(d.allocated)}</td><td class="r" style="color:${d.status.color};">${b.fmtPct(d.disbPct)}%</td></tr>`).join('')}
                  <tr class="tv-total"><td>รวม</td><td class="r">${mb(a.alloc)}</td><td class="r" style="color:${a.overall.color};">${b.fmtPct(a.disbPct)}%</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
        ${footer(meta, 2, total)}`,
      draw() {
        const t = th();
        chart('tvGroups', {
          type: 'bar',
          data: {
            labels: groups.map(d => cut(d.name, 28)),
            datasets: [{ data: groups.map(d => Math.min(100, d.disbPct)), backgroundColor: groups.map(d => d.status.color), borderRadius: 8, barPercentage: 0.72, maxBarThickness: 56 }]
          },
          options: {
            indexAxis: 'y',
            layout: { padding: { top: 34, right: 90 } },
            plugins: { legend: { display: false }, tooltip: { enabled: false } },
            scales: {
              x: axis({ min: 0, max: 100, ticks: { color: t.muted, font: { size: 18 }, callback: v => `${v}%` } }),
              y: axis({ grid: { display: false }, ticks: { color: t.text, font: { size: 21 } } })
            }
          },
          plugins: [targetLine(a.target), barValueLabels(i => `${b.fmtPct(groups[i].disbPct)}%`)]
        });

        const s = b.store.settings;
        const actual = a.hasQuarters ? a.trend : [1, 2, 3, 4].map(q => (q === a.quarter ? a.disbPct : null));
        const tgt = (a.investOnly ? s.investTargets : s.targets).map(Number);
        chart('tvTrend', {
          type: 'line',
          data: {
            labels: ['ไตรมาส 1', 'ไตรมาส 2', 'ไตรมาส 3', 'ไตรมาส 4'],
            datasets: [
              { label: 'ผลเบิกจ่ายสะสม', data: actual, borderColor: t.accent, backgroundColor: 'rgba(96,165,250,0.18)', fill: true, tension: 0.3, borderWidth: 5, pointRadius: 9, pointBackgroundColor: t.accent },
              { label: 'เป้าหมาย', data: tgt, borderColor: '#ef4444', borderDash: [10, 8], borderWidth: 4, pointRadius: 6, pointBackgroundColor: '#ef4444', fill: false }
            ]
          },
          options: {
            plugins: { legend: legend(true), tooltip: { enabled: false } },
            scales: {
              y: axis({ min: 0, max: 100, ticks: { color: t.muted, font: { size: 17 }, stepSize: 25, callback: v => `${v}%` } }),
              x: axis({ grid: { display: false } })
            }
          }
        });
      }
    });

    // 3) Watchlist: top items + procurement status / not-started
    const top = a.topItems.slice(0, 8);
    const rightIsStatus = a.hasStatus && a.byStatus.length > 0;
    const watch = a.notCommitted.slice(0, 6);
    slides.push({
      name: 'รายการที่ต้องติดตาม',
      html: total => `
        ${header('รายการสำคัญที่ต้องติดตาม', sub, targetBadge)}
        <div class="tv-grid tv-g-split">
          <div class="tv-card">
            <div class="tv-card-title">วงเงินสูงสุด ${top.length} อันดับ — เบิกจ่ายแล้ว / คงเหลือ (ล้านบาท)</div>
            <canvas id="tvTop" width="1028" height="660"></canvas>
          </div>
          <div class="tv-col">
            ${rightIsStatus ? `
            <div class="tv-card">
              <div class="tv-card-title">สถานะการจัดซื้อจัดจ้าง (จำนวนรายการ)</div>
              <canvas id="tvStatus" width="608" height="${Math.min(380, 60 + a.byStatus.length * 58)}"></canvas>
            </div>` : ''}
            <div class="tv-card ${rightIsStatus || !watch.length ? 'tv-grow' : ''}">
              <div class="tv-card-title tv-danger"><i class="bi bi-exclamation-triangle-fill me-2"></i>${a.inconsistent.length ? 'ประเด็นและข้อมูลที่ควรตรวจทาน' : 'ประเด็นที่ต้องเร่งรัด'}</div>
              ${a.inconsistent.length
                ? `<div class="tv-note tv-note-warn">${a.inconsistent.length} รายการ บันทึกเบิกจ่ายครบ 100% แต่หมายเหตุยังอยู่ระหว่างจัดซื้อจัดจ้าง (รวม ${mb(b.sum(a.inconsistent, r => r.disbursed))} ล้านบาท)</div>`
                : ''}
              ${noteList(a.alerts, 'danger', (rightIsStatus || watch.length ? 2 : 4) - (a.inconsistent.length ? 1 : 0)) || '<div class="tv-muted">ไม่พบประเด็นที่ต้องเร่งรัด</div>'}
            </div>
            ${!rightIsStatus ? (watch.length ? `
            <div class="tv-card tv-grow">
              <div class="tv-card-title">ยังไม่ก่อหนี้ผูกพัน (ล้านบาท)</div>
              <table class="tv-table">${watch.slice(0, 4).map(r => `<tr><td>${esc(cut(r.project, 30))}${r.dept && r.dept !== 'ไม่ระบุ' ? `<div class="tv-muted tv-small">${esc(cut(r.dept, 30))}</div>` : ''}</td><td class="r">${mb(r.allocated)}</td></tr>`).join('')}</table>
            </div>` : (a.highlights.length ? `
            <div class="tv-card">
              <div class="tv-card-title" style="color:#10b981;"><i class="bi bi-trophy-fill me-2"></i>จุดเด่น</div>
              ${noteList(a.highlights, 'success', 2)}
            </div>` : '')) : ''}
          </div>
        </div>
        ${footer(meta, 3, total)}`,
      draw() {
        const t = th();
        chart('tvTop', {
          type: 'bar',
          data: {
            labels: top.map(r => cut(`${r.code ? r.code + '. ' : ''}${r.project}`, 34)),
            datasets: [
              { label: 'เบิกจ่ายแล้ว', data: top.map(r => r.disbursed), backgroundColor: t.accent, borderRadius: 6, stack: 's', barPercentage: 0.72 },
              ...(a.comm > 0 ? [{ label: 'ผูกพัน', data: top.map(r => r.committed), backgroundColor: '#f59e0b', borderRadius: 6, stack: 's', barPercentage: 0.72 }] : []),
              { label: 'คงเหลือ', data: top.map(r => Math.max(0, r.allocated - r.disbursed - r.committed)), backgroundColor: t.remain, borderRadius: 6, stack: 's', barPercentage: 0.72 }
            ]
          },
          options: {
            indexAxis: 'y',
            layout: { padding: { right: 70 } },
            plugins: { legend: legend(true), tooltip: { enabled: false } },
            scales: {
              x: axis({ stacked: true, beginAtZero: true, ticks: { color: t.muted, font: { size: 17 }, callback: v => mb(v).replace(/\.00$/, '') } }),
              y: axis({ stacked: true, grid: { display: false }, ticks: { color: t.text, font: { size: 18 } } })
            }
          },
          plugins: [barValueLabels(i => mb(top[i].allocated))]
        });

        if (rightIsStatus) {
          const st = a.byStatus.slice(0, 6);
          chart('tvStatus', {
            type: 'bar',
            data: {
              labels: st.map(s => cut(s.name.replace(/\s*\(ไม่มีหมายเหตุ\)/, ''), 24)),
              datasets: [{ data: st.map(s => s.count), backgroundColor: st.map(s => stageColor(s.name)), borderRadius: 6, barPercentage: 0.75 }]
            },
            options: {
              indexAxis: 'y',
              layout: { padding: { right: 150 } },
              plugins: { legend: { display: false }, tooltip: { enabled: false } },
              scales: {
                x: axis({ beginAtZero: true, display: false }),
                y: axis({ grid: { display: false }, ticks: { color: t.text, font: { size: 18 } } })
              }
            },
            plugins: [barValueLabels(i => `${st[i].count} • ${mb(st[i].allocated)} ลบ.`)]
          });
        }
      }
    });

    return slides;
  }

  // ---------------------------------------------------------------
  // Asset slides
  // ---------------------------------------------------------------
  function assetSlides() {
    const b = B();
    const a = b.analyzeAssets();
    const meta = b.store.assets.meta;
    if (!a.rows.length) return [];
    const th = () => THEMES[tv.theme];
    const sub = `ข้อมูล ณ ปี พ.ศ. ${a.asOf}`;
    const readyPct = b.pct(a.goodQty, a.items);
    const condColors = { 'ใช้งานได้': '#10b981', 'ชำรุด': '#ef4444', 'เสื่อมสภาพ': '#f59e0b', 'รอจำหน่าย': '#64748b', 'สูญหาย': '#334155' };
    const summary = (b.aiSummary.assets || a.narrative);

    return [
      {
        name: 'ภาพรวมพัสดุ',
        html: total => `
          ${header('รายงานสถานะพัสดุ / ครุภัณฑ์ของราชการ', sub)}
          <div class="tv-grid tv-g-overview">
            <div class="tv-card tv-gauge-card">
              <div class="tv-card-title">สภาพพัสดุ (จำนวนชิ้น)</div>
              <canvas id="tvCond" width="588" height="440"></canvas>
            </div>
            <div class="tv-kpis">
              ${kpi({ label: 'พัสดุในทะเบียน', value: num(a.items), unit: 'ชิ้น', sub: `${num(a.rows.length)} รายการ • ${a.byType.length} ประเภท`, color: '#3b82f6', icon: 'bi-box-seam' })}
              ${kpi({ label: 'มูลค่าได้มา (ราคาทุน)', value: mb(a.totalCost), unit: 'ล้านบาท', sub: `มูลค่าสุทธิ ${mb(a.totalNbv)} ล้านบาท`, color: '#0ea5e9', icon: 'bi-cash-stack', progress: b.pct(a.totalNbv, a.totalCost) })}
              ${kpi({ label: 'พร้อมใช้งาน', value: b.fmtPct(readyPct), unit: '%', sub: `${num(a.goodQty)} จาก ${num(a.items)} ชิ้น`, color: readyPct >= 90 ? '#10b981' : readyPct >= 80 ? '#f59e0b' : '#ef4444', icon: 'bi-check2-circle', progress: readyPct })}
              ${kpi({ label: 'ครบอายุการใช้งาน', value: num(a.eol.length), unit: 'รายการ', sub: `มูลค่า ${mb(a.eolValue)} ล้านบาท`, color: '#f59e0b', icon: 'bi-arrow-repeat', progress: b.pct(a.eolValue, a.totalCost) })}
            </div>
            <div class="tv-card tv-summary">
              <div class="tv-card-title"><i class="bi bi-file-earmark-bar-graph me-2"></i>สรุปสำหรับผู้บริหาร</div>
              <div class="tv-summary-text">${esc(cut(summary, 430))}</div>
            </div>
          </div>
          ${footer(meta, 1, total)}`,
        draw() {
          const t = th();
          chart('tvCond', {
            type: 'doughnut',
            data: {
              labels: a.byCondition.map(c => `${c.name} ${num(c.qty)}`),
              datasets: [{ data: a.byCondition.map(c => c.qty), backgroundColor: a.byCondition.map(c => condColors[c.name] || '#8b5cf6'), borderColor: t.bg, borderWidth: 4 }]
            },
            options: { cutout: '62%', plugins: { legend: { ...legend(true), position: 'right' }, tooltip: { enabled: false } } }
          });
        }
      },
      {
        name: 'มูลค่าและการทดแทน',
        html: total => `
          ${header('มูลค่าพัสดุตามประเภท และรายการที่ควรจัดหาทดแทน', sub)}
          <div class="tv-grid tv-g-split">
            <div class="tv-card">
              <div class="tv-card-title">มูลค่าได้มา / มูลค่าสุทธิ ตามประเภท (ล้านบาท)</div>
              <canvas id="tvTypes" width="1028" height="660"></canvas>
            </div>
            <div class="tv-col">
              <div class="tv-card tv-grow">
                <div class="tv-card-title tv-danger"><i class="bi bi-arrow-repeat me-2"></i>ควรจำหน่าย / จัดหาทดแทน</div>
                <table class="tv-table">
                  ${a.replace.slice(0, 5).map(r => `<tr><td>${esc(cut(r.name, 28))}<div class="tv-muted tv-small">${esc(r.condition)}${r.endOfLife ? ' • ครบอายุ' : ''}</div></td><td class="r">${mb(r.total)}</td></tr>`).join('') || '<tr><td class="tv-muted">ไม่มีรายการ</td></tr>'}
                </table>
              </div>
              <div class="tv-card">
                ${noteList(a.alerts, 'danger', 1)}
                ${noteList(a.highlights, 'success', 1)}
              </div>
            </div>
          </div>
          ${footer(meta, 2, total)}`,
        draw() {
          const t = th();
          const types = a.byType.slice(0, 9);
          chart('tvTypes', {
            type: 'bar',
            data: {
              labels: types.map(x => cut(x.name, 26)),
              datasets: [
                { label: 'มูลค่าได้มา', data: types.map(x => x.total), backgroundColor: t.accent, borderRadius: 6, barPercentage: 0.8 },
                { label: 'มูลค่าสุทธิตามบัญชี', data: types.map(x => x.nbv), backgroundColor: '#93c5fd', borderRadius: 6, barPercentage: 0.8 }
              ]
            },
            options: {
              indexAxis: 'y',
              plugins: { legend: legend(true), tooltip: { enabled: false } },
              scales: {
                x: axis({ beginAtZero: true, ticks: { color: t.muted, font: { size: 17 }, callback: v => mb(v).replace(/\.00$/, '') } }),
                y: axis({ grid: { display: false }, ticks: { color: t.text, font: { size: 19 } } })
              }
            }
          });
        }
      }
    ];
  }

  // ---------------------------------------------------------------
  // Viewer
  // ---------------------------------------------------------------
  const $ = id => document.getElementById(id);

  function fitStage() {
    const wrap = $('tvStageWrap');
    const area = $('tvViewport');
    if (!wrap || !area) return;
    const s = Math.min(area.clientWidth / W, area.clientHeight / H);
    wrap.style.transform = `scale(${s})`;
    wrap.style.left = `${(area.clientWidth - W * s) / 2}px`;
    wrap.style.top = `${(area.clientHeight - H * s) / 2}px`;
  }

  function renderSlide() {
    destroyCharts();
    const slide = tv.slides[tv.index];
    const el = $('tvSlide');
    el.className = `tv-slide ${THEMES[tv.theme].cls}`;
    el.innerHTML = slide.html(tv.slides.length);
    slide.draw();
    $('tvPageLabel').textContent = `${tv.index + 1} / ${tv.slides.length} • ${slide.name}`;
    $('tvDots').innerHTML = tv.slides.map((s, i) =>
      `<button type="button" class="tv-dot-btn ${i === tv.index ? 'active' : ''}" onclick="bgtTvGo(${i})" title="${esc(s.name)}" aria-label="หน้า ${i + 1}: ${esc(s.name)}"></button>`).join('');
    fitStage();
  }

  function showControls() {
    const ov = $('tvOverlay');
    if (!ov) return;
    ov.classList.remove('tv-idle');
    clearTimeout(tv.hideTimer);
    tv.hideTimer = setTimeout(() => {
      if (document.fullscreenElement) ov.classList.add('tv-idle');
    }, 2500);
  }

  function onKey(e) {
    if (!$('tvOverlay') || $('tvOverlay').classList.contains('d-none')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); window.bgtTvGo(tv.index + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); window.bgtTvGo(tv.index - 1); }
    else if (e.key === 'f' || e.key === 'F') window.bgtTvFullscreen();
    else if (e.key === 'Escape' && !document.fullscreenElement) window.bgtTvClose();
  }

  window.bgtOpenTv = function () {
    const tab = B().tab;
    tv.slides = tab === 'budget' ? budgetSlides() : assetSlides();
    if (!tv.slides.length) {
      Swal.fire('ไม่มีข้อมูล', 'ไม่พบข้อมูลตามตัวกรองที่เลือก จึงยังสร้างสไลด์ไม่ได้', 'info');
      return;
    }
    tv.index = 0;
    $('tvOverlay').classList.remove('d-none');
    document.body.classList.add('tv-open');
    renderSlide();
    showControls();
  };

  window.bgtTvClose = function () {
    window.bgtTvAuto(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    destroyCharts();
    $('tvOverlay').classList.add('d-none');
    document.body.classList.remove('tv-open');
  };

  window.bgtTvGo = function (i) {
    const n = tv.slides.length;
    tv.index = ((i % n) + n) % n;
    renderSlide();
  };

  window.bgtTvStep = d => window.bgtTvGo(tv.index + d);

  window.bgtTvTheme = function () {
    tv.theme = tv.theme === 'dark' ? 'light' : 'dark';
    $('tvThemeBtn').innerHTML = tv.theme === 'dark' ? '<i class="bi bi-sun"></i><span>ธีมสว่าง</span>' : '<i class="bi bi-moon-stars"></i><span>ธีมมืด</span>';
    renderSlide();
  };

  window.bgtTvFullscreen = function () {
    const ov = $('tvOverlay');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {});
  };

  window.bgtTvAuto = function (force) {
    const on = typeof force === 'boolean' ? force : !tv.timer;
    clearInterval(tv.timer);
    tv.timer = on ? setInterval(() => window.bgtTvGo(tv.index + 1), AUTO_SECONDS * 1000) : null;
    const btn = $('tvAutoBtn');
    if (btn) {
      btn.classList.toggle('active', on);
      btn.innerHTML = on ? '<i class="bi bi-pause-fill"></i><span>หยุดเล่น</span>' : `<i class="bi bi-play-fill"></i><span>เล่นวน ${AUTO_SECONDS} วิ</span>`;
    }
  };

  async function captureCurrent() {
    const h2c = await ensureHtml2canvas();
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    return h2c($('tvSlide'), {
      width: W, height: H, scale: 1, windowWidth: W, windowHeight: H,
      backgroundColor: THEMES[tv.theme].bg, useCORS: true, logging: false,
      onclone: doc => {
        const wrap = doc.getElementById('tvStageWrap');
        if (wrap) { wrap.style.transform = 'none'; wrap.style.left = '0'; wrap.style.top = '0'; }
      }
    });
  }

  function fileName(i) {
    const b = B();
    const tab = b.tab;
    const tag = tab === 'budget' ? `งบประมาณ_${b.analyzeBudget().fy}` : 'พัสดุครุภัณฑ์';
    return `รายงานผู้บริหาร_${tag}_16x9_หน้า${i + 1}_${tv.slides[i].name.replace(/[\\/:*?"<>|\s]+/g, '')}.png`;
  }

  function download(canvas, name) {
    return new Promise(resolve => {
      canvas.toBlob(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        resolve();
      }, 'image/png');
    });
  }

  async function withBusy(fn) {
    if (tv.busy) return;
    tv.busy = true;
    const ov = $('tvOverlay');
    ov.classList.add('tv-busy');
    const wasAuto = !!tv.timer;
    window.bgtTvAuto(false);
    try {
      await fn();
    } catch (err) {
      Swal.fire('ส่งออกภาพไม่สำเร็จ', esc(err.message), 'error');
    } finally {
      ov.classList.remove('tv-busy');
      tv.busy = false;
      if (wasAuto) window.bgtTvAuto(true);
    }
  }

  window.bgtTvDownload = function () {
    return withBusy(async () => {
      await download(await captureCurrent(), fileName(tv.index));
    });
  };

  window.bgtTvDownloadAll = function () {
    return withBusy(async () => {
      const start = tv.index;
      for (let i = 0; i < tv.slides.length; i++) {
        tv.index = i;
        renderSlide();
        await new Promise(r => setTimeout(r, 120));
        await download(await captureCurrent(), fileName(i));
        await new Promise(r => setTimeout(r, 350));
      }
      tv.index = start;
      renderSlide();
    });
  };

  window.addEventListener('resize', fitStage);
  document.addEventListener('fullscreenchange', () => { fitStage(); showControls(); });
  document.addEventListener('keydown', onKey);
  document.addEventListener('mousemove', () => {
    if (!$('tvOverlay')?.classList.contains('d-none')) showControls();
  });
})();
