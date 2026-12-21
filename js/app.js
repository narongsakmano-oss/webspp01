    // =====================================================================
    // 1. ข้อมูลตัวอย่างเริ่มต้น (Sample Datasets)
    // =====================================================================
    const DEFAULT_DATASETS = {
      'Sample_Sales_Data': {
        name: 'Sample_Sales_Data (ข้อมูลยอดขาย 2026)',
        rows: [
          ['เดือน', 'สาขา', 'หมวดสินค้า', 'ยอดขาย (บาท)', 'ต้นทุน (บาท)', 'จำนวนออเดอร์'],
          ['ม.ค. 2026', 'กรุงเทพฯ', 'อุปกรณ์ไอที', 450000, 310000, 120],
          ['ม.ค. 2026', 'เชียงใหม่', 'เครื่องใช้สำนักงาน', 180000, 115000, 85],
          ['ก.พ. 2026', 'กรุงเทพฯ', 'อุปกรณ์ไอที', 520000, 350000, 145],
          ['ก.พ. 2026', 'ภูเก็ต', 'เฟอร์นิเจอร์', 290000, 190000, 42],
          ['มี.ค. 2026', 'กรุงเทพฯ', 'เฟอร์นิเจอร์', 610000, 410000, 78],
          ['มี.ค. 2026', 'เชียงใหม่', 'อุปกรณ์ไอที', 310000, 215000, 95],
          ['เม.ย. 2026', 'ภูเก็ต', 'อุปกรณ์ไอที', 480000, 320000, 110],
          ['เม.ย. 2026', 'กรุงเทพฯ', 'เครื่องใช้สำนักงาน', 275000, 170000, 160],
          ['พ.ค. 2026', 'เชียงใหม่', 'เฟอร์นิเจอร์', 340000, 220000, 55],
          ['พ.ค. 2026', 'กรุงเทพฯ', 'อุปกรณ์ไอที', 690000, 460000, 190]
        ]
      },
      'Sample_Marketing_ROI': {
        name: 'Sample_Marketing_ROI (งบโฆษณา & ROI)',
        rows: [
          ['เดือน', 'ช่องทาง', 'แคมเปญ', 'งบโฆษณา (บาท)', 'ยอดขายที่ได้ (บาท)', 'จำนวนคลิก', 'คอนเวอร์ชัน'],
          ['ม.ค. 2026', 'Facebook Ads', 'New Year Sale', 45000, 215000, 12400, 185],
          ['ม.ค. 2026', 'Google Search', 'Brand Keywords', 32000, 198000, 6800, 160],
          ['ก.พ. 2026', 'TikTok Ads', 'Valentine Promo', 50000, 290000, 24500, 240],
          ['ก.พ. 2026', 'LINE OA', 'Member Exclusive', 15000, 145000, 4200, 130],
          ['มี.ค. 2026', 'Google Search', 'Product Launch', 48000, 310000, 9100, 220],
          ['มี.ค. 2026', 'Facebook Ads', 'Retargeting Q1', 38000, 225000, 10200, 175],
          ['เม.ย. 2026', 'TikTok Ads', 'Songkran Mega', 65000, 420000, 35000, 340],
          ['เม.ย. 2026', 'LINE OA', 'Flash Coupon', 18000, 175000, 5100, 155],
          ['พ.ค. 2026', 'Google Search', 'Mid-Year Teaser', 42000, 275000, 8400, 205],
          ['พ.ค. 2026', 'Facebook Ads', 'Lookalike Audience', 52000, 260000, 14800, 195]
        ]
      }
    };

    // =====================================================================
    // 2. Application State
    // =====================================================================
    const STORAGE_KEYS = {
      LOGS: 'ai_analyst_logs_v1',
      SETTINGS: 'ai_analyst_settings_v1',
      CUSTOM_DATASETS: 'ai_analyst_datasets_v1'
    };

    let datasets = {};
    let currentDatasetKey = 'Sample_Sales_Data';
    let currentAnalysis = null;
    let chartInstances = [];
    let appSettings = {
      model: 'gemini-3-flash-preview',
      apiKey: '',
      gasUrl: ''
    };

    // =====================================================================
    // 3. Initialization
    // =====================================================================
    document.addEventListener('DOMContentLoaded', () => {
      loadSettingsFromStorage();
      loadDatasetsFromStorage();
      populateDatasetDropdowns();
      renderLogsTable();
      setupDropzone();

      // แสดงผลวิเคราะห์ตัวอย่างทันทีเพื่อให้เห็นภาพรวม Dashboard ที่สวยงาม
      const initialResult = generateLocalFallbackAnalysis(
        datasets[currentDatasetKey].rows,
        currentDatasetKey,
        'วิเคราะห์ภาพรวม เปรียบเทียบยอดขายตามสาขาและแนวโน้มรายเดือน'
      );
      currentAnalysis = {
        sheet_name: currentDatasetKey,
        prompt_goal: 'วิเคราะห์ภาพรวม เปรียบเทียบยอดขายตามสาขาและแนวโน้มรายเดือน',
        timestamp: formatDateTime(new Date()),
        engine: 'ตัวอย่างเริ่มต้น (กดปุ่มเริ่มวิเคราะห์เพื่อประมวลผลด้วย Gemini AI)',
        result: initialResult
      };
      renderDashboardResult(currentAnalysis);
    });

    // =====================================================================
    // 4. SPA Navigation
    // =====================================================================
    const VIEW_META = {
      dashboard: { title: 'วิเคราะห์ข้อมูล (AI Dashboard)', sub: 'วิเคราะห์ Google Sheets & CSV พร้อมสรุปประเด็นและสร้างกราฟอัตโนมัติ' },
      explorer: { title: 'จัดการข้อมูล & นำเข้า (Data Explorer)', sub: 'อัปโหลด CSV, วางข้อมูลจาก Google Sheets หรือดึงจาก Public URL' },
      logs: { title: 'ประวัติการวิเคราะห์ (Analysis Logs)', sub: 'เรียกดูผลลัพธ์เดิมและส่งออกประวัติเป็นไฟล์ CSV' },
      settings: { title: 'ตั้งค่า & เชื่อมต่อ (Settings)', sub: 'กำหนดโมเดล Gemini API Key และลิงก์ Google Apps Script' },
      budget: { title: 'งบประมาณ & พัสดุ (รายงานผู้บริหาร)', sub: 'งบที่ได้รับจัดสรร ผลการเบิกจ่ายเทียบเป้าหมาย และสถานะพัสดุ/ครุภัณฑ์ของราชการ' }
    };

    function switchView(viewName) {
      document.querySelectorAll('.spa-view').forEach(el => el.classList.add('d-none'));
      document.getElementById(`view-${viewName}`).classList.remove('d-none');

      document.querySelectorAll('.nav-item-btn').forEach(btn => btn.classList.remove('active'));
      const activeBtn = document.getElementById(`nav-${viewName}`);
      if (activeBtn) activeBtn.classList.add('active');

      document.getElementById('pageTitle').innerText = VIEW_META[viewName].title;
      document.getElementById('pageSubtitle').innerText = VIEW_META[viewName].sub;

      if (viewName === 'explorer') renderExplorerTable();
      if (viewName === 'logs') renderLogsTable();
      if (viewName === 'budget' && window.renderBudgetModule) window.renderBudgetModule();

      // Close mobile sidebar if open
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebarBackdrop').classList.remove('show');
    }

    function toggleMobileSidebar() {
      document.getElementById('sidebar').classList.toggle('open');
      document.getElementById('sidebarBackdrop').classList.toggle('show');
    }

    // =====================================================================
    // 5. Dataset Management
    // =====================================================================
    function loadDatasetsFromStorage() {
      datasets = JSON.parse(JSON.stringify(DEFAULT_DATASETS));
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_DATASETS) || '{}');
        Object.assign(datasets, saved);
      } catch (e) { /* ignore */ }
    }

    function saveCustomDataset(key, name, rows) {
      datasets[key] = { name, rows };
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_DATASETS) || '{}');
        saved[key] = { name, rows };
        localStorage.setItem(STORAGE_KEYS.CUSTOM_DATASETS, JSON.stringify(saved));
      } catch (e) {
        Swal.fire('พื้นที่เก็บข้อมูลเต็ม', 'ไม่สามารถบันทึกชุดข้อมูลลง localStorage ได้ แต่ยังสามารถวิเคราะห์ในเซสชันนี้ได้', 'warning');
      }
      populateDatasetDropdowns();
    }

    function populateDatasetDropdowns() {
      const dashSel = document.getElementById('datasetSelect');
      const expSel = document.getElementById('explorerDatasetSelect');
      const keys = Object.keys(datasets);

      dashSel.innerHTML = '';
      expSel.innerHTML = '';

      keys.forEach(k => {
        const d = datasets[k];
        const rowCount = Math.max(0, d.rows.length - 1);
        const optHtml = `<option value="${escapeHtml(k)}">${escapeHtml(d.name)} (${rowCount} แถว)</option>`;
        dashSel.innerHTML += optHtml;
        expSel.innerHTML += optHtml;
      });

      if (datasets[currentDatasetKey]) {
        dashSel.value = currentDatasetKey;
        expSel.value = currentDatasetKey;
      }
      updateSelectedDatasetMeta();
    }

    function onDatasetChange() {
      currentDatasetKey = document.getElementById('datasetSelect').value;
      document.getElementById('explorerDatasetSelect').value = currentDatasetKey;
      updateSelectedDatasetMeta();
    }

    function updateSelectedDatasetMeta() {
      const d = datasets[currentDatasetKey];
      if (!d) return;
      const rows = d.rows.length - 1;
      const cols = d.rows[0] ? d.rows[0].length : 0;
      document.getElementById('selectedDatasetMeta').innerHTML =
        `<i class="bi bi-table me-1"></i>ขนาดข้อมูล: <strong>${rows}</strong> แถว × <strong>${cols}</strong> คอลัมน์`;
    }

    function setGoal(text) {
      document.getElementById('goalInput').value = text;
    }

    // =====================================================================
    // 6. Gemini API Integration (with Exponential Backoff + Local Fallback)
    // =====================================================================
    async function fetchGeminiWithBackoff(payload) {
      const model = appSettings.model || 'gemini-3-flash-preview';
      const apiKey = appSettings.apiKey || '';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

      // ออฟไลน์: ไม่ต้องลองซ้ำ — ให้สลับไปใช้ระบบคำนวณในเครื่องทันที
      if (!navigator.onLine) {
        throw new Error('ไม่มีการเชื่อมต่ออินเทอร์เน็ต (ออฟไลน์)');
      }

      const delays = [1000, 2000, 4000];
      let lastError = null;

      for (let attempt = 0; attempt <= delays.length; attempt++) {
        try {
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });

          if (response.ok) {
            return await response.json();
          }

          if (response.status === 429 || response.status >= 500) {
            lastError = new Error(`HTTP ${response.status}`);
            if (attempt < delays.length) {
              await new Promise(r => setTimeout(r, delays[attempt]));
              continue;
            }
          } else {
            const errJson = await response.json().catch(() => ({}));
            throw new Error(errJson.error?.message || `HTTP ${response.status}`);
          }
        } catch (err) {
          lastError = err;
          if (attempt < delays.length) {
            await new Promise(r => setTimeout(r, delays[attempt]));
            continue;
          }
        }
      }
      throw lastError || new Error('ไม่สามารถเชื่อมต่อ Gemini API ได้');
    }

    async function handleAnalyzeSubmit(e) {
      e.preventDefault();
      const dataset = datasets[currentDatasetKey];
      if (!dataset || dataset.rows.length < 2) {
        Swal.fire('ข้อมูลไม่เพียงพอ', 'ชุดข้อมูลต้องมีหัวตารางและข้อมูลอย่างน้อย 1 แถว', 'warning');
        return;
      }

      const goal = document.getElementById('goalInput').value.trim() ||
        'วิเคราะห์ภาพรวม แนวโน้ม จุดเด่น จุดที่น่ากังวล และสรุปข้อมูลสำคัญเพื่อสร้างกราฟเปรียบเทียบ';

      Swal.fire({
        title: 'Gemini AI กำลังวิเคราะห์ข้อมูล...',
        text: 'กำลังประมวลผลสถิติ สรุปประเด็นสำคัญ และออกแบบกราฟ',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
      });

      const slicedRows = dataset.rows.slice(0, 201);
      const tableText = slicedRows.map(r => r.join(' | ')).join('\n');

      const systemPrompt = `คุณคือผู้เชี่ยวชาญด้านการวิเคราะห์ข้อมูลธุรกิจ (Senior Data Analyst)
หน้าที่ของคุณคือวิเคราะห์ข้อมูลตารางที่ได้รับ และตอบกลับเป็น JSON ตาม Schema ที่กำหนดเท่านั้น
คำแนะนำการสร้างกราฟ (charts):
- สร้างกราฟที่สื่อความหมายได้ชัดเจนที่สุด 2 กราฟ (เช่น กราฟเปรียบเทียบตามหมวดหมู่/สาขา และกราฟแนวโน้มตามเวลาหรือสัดส่วน)
- คำนวณผลรวม (Sum) หรือค่าเฉลี่ย (Average) จากตัวเลขในตารางให้ถูกต้องแม่นยำ
- type เลือกใช้เฉพาะ: "bar", "line", "pie", หรือ "doughnut"
- labels และ data ต้องมีจำนวนสมาชิกเท่ากัน และ data ต้องเป็นตัวเลขล้วน (Number)`;

      const userPrompt = `ชื่อชุดข้อมูล: ${dataset.name} (จำนวน ${dataset.rows.length - 1} แถว)
เป้าหมายการวิเคราะห์: ${goal}

ข้อมูลตาราง:
${tableText}`;

      const payload = {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              executive_summary: { type: 'STRING' },
              key_insights: { type: 'ARRAY', items: { type: 'STRING' } },
              recommendations: { type: 'ARRAY', items: { type: 'STRING' } },
              kpi_highlights: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    label: { type: 'STRING' },
                    value: { type: 'STRING' },
                    subtext: { type: 'STRING' }
                  },
                  required: ['label', 'value', 'subtext']
                }
              },
              charts: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    title: { type: 'STRING' },
                    type: { type: 'STRING' },
                    dataset_label: { type: 'STRING' },
                    labels: { type: 'ARRAY', items: { type: 'STRING' } },
                    data: { type: 'ARRAY', items: { type: 'NUMBER' } }
                  },
                  required: ['title', 'type', 'dataset_label', 'labels', 'data']
                }
              }
            },
            required: ['executive_summary', 'key_insights', 'recommendations', 'kpi_highlights', 'charts']
          }
        }
      };

      let resultData = null;
      let engineLabel = `Gemini AI (${appSettings.model || 'gemini-3-flash-preview'})`;

      try {
        const apiRes = await fetchGeminiWithBackoff(payload);
        const rawText = apiRes?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) throw new Error('ไม่ได้รับข้อมูลตอบกลับจากโมเดล');
        resultData = JSON.parse(rawText);
      } catch (err) {
        // สลับไปใช้ระบบคำนวณสถิติและสร้างกราฟสำรองในเบราว์เซอร์อัตโนมัติ
        resultData = generateLocalFallbackAnalysis(dataset.rows, dataset.name, goal);
        engineLabel = 'Smart Local Engine (โหมดสำรองอัตโนมัติ)';
      }

      const nowStr = formatDateTime(new Date());
      const analysisRecord = {
        analysis_id: 'ANL-' + Date.now().toString().slice(-6),
        timestamp: nowStr,
        sheet_name: dataset.name,
        prompt_goal: goal,
        ai_summary: resultData.executive_summary,
        chart_config_json: JSON.stringify(resultData),
        engine: engineLabel,
        result: resultData
      };

      currentAnalysis = analysisRecord;
      saveAnalysisLog(analysisRecord);
      renderDashboardResult(analysisRecord);

      Swal.close();
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: `วิเคราะห์เสร็จสิ้น (${engineLabel})`,
        showConfirmButton: false,
        timer: 2800
      });
    }

    // =====================================================================
    // 7. Smart Local Fallback Analyzer (คำนวณสถิติจริงจากตารางเมื่อ API ไม่พร้อม)
    // =====================================================================
    function generateLocalFallbackAnalysis(rows, datasetName, goal) {
      const headers = rows[0];
      const dataRows = rows.slice(1);
      const numCols = [];
      const textCols = [];

      headers.forEach((h, colIdx) => {
        let numericCount = 0;
        let sum = 0;
        let max = -Infinity;
        let min = Infinity;
        dataRows.forEach(r => {
          const val = parseNumeric(r[colIdx]);
          if (val !== null) {
            numericCount++;
            sum += val;
            if (val > max) max = val;
            if (val < min) min = val;
          }
        });
        if (numericCount >= Math.max(1, dataRows.length * 0.6)) {
          numCols.push({ idx: colIdx, name: h, sum, avg: sum / numericCount, max, min, count: numericCount });
        } else {
          textCols.push({ idx: colIdx, name: h });
        }
      });

      const primaryNum = numCols[0] || { idx: 0, name: 'จำนวนรายการ', sum: dataRows.length, avg: 1, max: 1, min: 1 };
      const secondaryNum = numCols[1] || null;
      const primaryCat = textCols[1] || textCols[0] || { idx: 0, name: headers[0] };
      const timeCat = textCols[0] || primaryCat;

      // Group by Primary Category
      const groupByCat = {};
      dataRows.forEach(r => {
        const key = String(r[primaryCat.idx] || 'อื่นๆ').trim();
        const val = parseNumeric(r[primaryNum.idx]) || 0;
        groupByCat[key] = (groupByCat[key] || 0) + val;
      });
      const catEntries = Object.entries(groupByCat).sort((a, b) => b[1] - a[1]);

      // Group by Time/First Category
      const groupByTime = {};
      dataRows.forEach(r => {
        const key = String(r[timeCat.idx] || 'อื่นๆ').trim();
        const val = parseNumeric(r[primaryNum.idx]) || 0;
        groupByTime[key] = (groupByTime[key] || 0) + val;
      });
      const timeEntries = Object.entries(groupByTime);

      const topCat = catEntries[0] || ['-', 0];
      const topShare = primaryNum.sum > 0 ? ((topCat[1] / primaryNum.sum) * 100).toFixed(1) : '0';

      // KPI Highlights (4 Cards)
      const kpis = [
        {
          label: `ผลรวม ${primaryNum.name}`,
          value: formatNumber(primaryNum.sum),
          subtext: `จากข้อมูลทั้งหมด ${dataRows.length} รายการ`
        },
        {
          label: `ค่าเฉลี่ย ${primaryNum.name}`,
          value: formatNumber(Math.round(primaryNum.avg)),
          subtext: `สูงสุด ${formatNumber(primaryNum.max)} / ต่ำสุด ${formatNumber(primaryNum.min)}`
        },
        {
          label: `อันดับ 1 (${primaryCat.name})`,
          value: topCat[0],
          subtext: `${formatNumber(topCat[1])} (คิดเป็น ${topShare}%)`
        }
      ];

      if (secondaryNum) {
        const diff = primaryNum.sum - secondaryNum.sum;
        const margin = primaryNum.sum > 0 ? ((diff / primaryNum.sum) * 100).toFixed(1) : '0';
        kpis.push({
          label: `ผลรวม ${secondaryNum.name}`,
          value: formatNumber(secondaryNum.sum),
          subtext: diff > 0 ? `ส่วนต่างสุทธิ ${formatNumber(diff)} (${margin}%)` : `เฉลี่ย ${formatNumber(Math.round(secondaryNum.avg))}`
        });
      } else {
        kpis.push({
          label: 'จำนวนหมวดหมู่ทั้งหมด',
          value: `${catEntries.length} กลุ่ม`,
          subtext: `แบ่งตามคอลัมน์ "${primaryCat.name}"`
        });
      }

      return {
        executive_summary: `จากการวิเคราะห์ชุดข้อมูล "${datasetName}" จำนวน ${dataRows.length} รายการ ตามโจทย์ "${goal}" พบว่าผลรวมของ ${primaryNum.name} อยู่ที่ ${formatNumber(primaryNum.sum)} โดยมีค่าเฉลี่ย ${formatNumber(Math.round(primaryNum.avg))} ต่อรายการ ทั้งนี้กลุ่ม "${topCat[0]}" ทำผลงานโดดเด่นที่สุดด้วยสัดส่วน ${topShare}% ของทั้งหมด`,
        key_insights: [
          `ผลรวม ${primaryNum.name} ทั้งหมดอยู่ที่ ${formatNumber(primaryNum.sum)} (สูงสุด ${formatNumber(primaryNum.max)} และต่ำสุด ${formatNumber(primaryNum.min)})`,
          `กลุ่ม "${topCat[0]}" ในหมวด ${primaryCat.name} มีสัดส่วนสูงที่สุดที่ ${formatNumber(topCat[1])} คิดเป็น ${topShare}% ของภาพรวม`,
          secondaryNum
            ? `เมื่อเทียบกับ ${secondaryNum.name} (รวม ${formatNumber(secondaryNum.sum)}) มีค่าเฉลี่ยต่อรายการอยู่ที่ ${formatNumber(Math.round(secondaryNum.avg))}`
            : `ข้อมูลกระจายตัวอยู่ใน ${catEntries.length} กลุ่มหลัก และ ${timeEntries.length} ช่วงข้อมูล`
        ],
        recommendations: [
          `รักษาฐานและต่อยอดกลยุทธ์ในกลุ่ม "${topCat[0]}" ซึ่งเป็นแหล่งสร้างมูลค่าหลัก (${topShare}%)`,
          `ตรวจสอบกลุ่มที่มีตัวเลขต่ำกว่าค่าเฉลี่ย (${formatNumber(Math.round(primaryNum.avg))}) เพื่อหาโอกาสในการปรับปรุงหรือจัดโปรโมชันกระตุ้น`,
          `ติดตามแนวโน้มรายช่วงเวลาอย่างต่อเนื่องเพื่อวางแผนจัดสรรทรัพยากรและงบประมาณให้แม่นยำยิ่งขึ้น`
        ],
        kpi_highlights: kpis,
        charts: [
          {
            title: `เปรียบเทียบ ${primaryNum.name} แยกตาม ${primaryCat.name}`,
            type: 'bar',
            dataset_label: primaryNum.name,
            labels: catEntries.slice(0, 8).map(e => e[0]),
            data: catEntries.slice(0, 8).map(e => Math.round(e[1]))
          },
          {
            title: `แนวโน้ม / สัดส่วน ${primaryNum.name} ตาม ${timeCat.name}`,
            type: timeEntries.length >= 3 ? 'line' : 'doughnut',
            dataset_label: primaryNum.name,
            labels: timeEntries.slice(0, 10).map(e => e[0]),
            data: timeEntries.slice(0, 10).map(e => Math.round(e[1]))
          }
        ]
      };
    }

    // =====================================================================
    // 8. Render Dashboard Results & Interactive Charts
    // =====================================================================
    function renderDashboardResult(record) {
      const data = record.result;
      document.getElementById('resultContainer').classList.remove('d-none');
      document.getElementById('resultSourceBadge').innerHTML = `<i class="bi bi-stars me-1"></i>${escapeHtml(record.engine || 'Gemini AI')}`;
      document.getElementById('resultTimestamp').innerText = `อัปเดตเมื่อ: ${record.timestamp} • ชุดข้อมูล: ${record.sheet_name}`;

      // 1. KPI Cards
      const kpiClasses = ['', 'kpi-green', 'kpi-amber', 'kpi-purple'];
      const kpiGrid = document.getElementById('kpiGrid');
      kpiGrid.innerHTML = '';
      (data.kpi_highlights || []).slice(0, 4).forEach((kpi, idx) => {
        kpiGrid.innerHTML += `
          <div class="col-12 col-sm-6 col-xl-3">
            <div class="kpi-card ${kpiClasses[idx % 4]}">
              <div class="small text-muted fw-medium">${escapeHtml(kpi.label)}</div>
              <div class="fs-4 fw-bold text-dark my-1 text-truncate" title="${escapeHtml(kpi.value)}">${escapeHtml(kpi.value)}</div>
              <div class="small text-secondary">${escapeHtml(kpi.subtext)}</div>
            </div>
          </div>
        `;
      });

      // 2. Charts Grid
      chartInstances.forEach(c => c && c.destroy());
      chartInstances = [];

      const chartsGrid = document.getElementById('chartsGrid');
      chartsGrid.innerHTML = '';
      const charts = data.charts || [];

      charts.forEach((ch, idx) => {
        const colClass = charts.length === 1 ? 'col-12' : 'col-lg-6';
        chartsGrid.innerHTML += `
          <div class="${colClass}">
            <div class="modern-card p-3 h-100">
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
                <div class="fw-bold text-dark small">${escapeHtml(ch.title)}</div>
                <div class="d-flex align-items-center gap-1 no-print">
                  <div class="btn-group btn-group-sm" role="group">
                    <button type="button" class="btn btn-outline-secondary ${ch.type === 'bar' ? 'active' : ''}" onclick="changeChartType(${idx}, 'bar')" title="กราฟแท่ง"><i class="bi bi-bar-chart-fill"></i></button>
                    <button type="button" class="btn btn-outline-secondary ${ch.type === 'line' ? 'active' : ''}" onclick="changeChartType(${idx}, 'line')" title="กราฟเส้น"><i class="bi bi-graph-up"></i></button>
                    <button type="button" class="btn btn-outline-secondary ${ch.type === 'pie' ? 'active' : ''}" onclick="changeChartType(${idx}, 'pie')" title="กราฟวงกลม"><i class="bi bi-pie-chart-fill"></i></button>
                    <button type="button" class="btn btn-outline-secondary ${ch.type === 'doughnut' ? 'active' : ''}" onclick="changeChartType(${idx}, 'doughnut')" title="กราฟโดนัท"><i class="bi bi-record-circle"></i></button>
                  </div>
                  <button type="button" class="btn btn-outline-primary btn-sm" onclick="downloadChartPng(${idx})" title="ดาวน์โหลดภาพ PNG">
                    <i class="bi bi-download"></i>
                  </button>
                </div>
              </div>
              <div class="chart-container">
                <canvas id="chartCanvas_${idx}"></canvas>
              </div>
            </div>
          </div>
        `;
      });

      setTimeout(() => {
        charts.forEach((ch, idx) => drawChart(idx, ch.type || 'bar'));
      }, 30);

      // 3. Summary, Insights, Recommendations
      document.getElementById('execSummaryText').innerText = data.executive_summary || '';

      document.getElementById('insightsContainer').innerHTML = (data.key_insights || [])
        .map(item => `<div class="insight-item">${escapeHtml(item)}</div>`).join('');

      document.getElementById('recommendationsContainer').innerHTML = (data.recommendations || [])
        .map(item => `<div class="rec-item">${escapeHtml(item)}</div>`).join('');
    }

    const CHART_PALETTE = [
      'rgba(37, 99, 235, 0.82)',
      'rgba(14, 165, 233, 0.82)',
      'rgba(16, 185, 129, 0.82)',
      'rgba(245, 158, 11, 0.82)',
      'rgba(139, 92, 246, 0.82)',
      'rgba(239, 68, 68, 0.82)',
      'rgba(236, 72, 153, 0.82)',
      'rgba(20, 184, 166, 0.82)'
    ];

    function drawChart(idx, type) {
      const ch = currentAnalysis?.result?.charts?.[idx];
      if (!ch) return;

      if (chartInstances[idx]) {
        chartInstances[idx].destroy();
      }

      const canvas = document.getElementById(`chartCanvas_${idx}`);
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const isCircular = (type === 'pie' || type === 'doughnut');

      chartInstances[idx] = new Chart(ctx, {
        type: type,
        data: {
          labels: ch.labels,
          datasets: [{
            label: ch.dataset_label,
            data: ch.data,
            backgroundColor: isCircular ? CHART_PALETTE : (type === 'line' ? 'rgba(37, 99, 235, 0.15)' : CHART_PALETTE[0]),
            borderColor: isCircular ? '#ffffff' : 'rgba(37, 99, 235, 1)',
            borderWidth: 2,
            borderRadius: type === 'bar' ? 6 : 0,
            tension: 0.35,
            fill: type === 'line'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: isCircular, position: 'bottom' },
            tooltip: {
              callbacks: {
                label: (ctx) => `${ctx.dataset.label || ''}: ${formatNumber(ctx.parsed.y !== undefined ? ctx.parsed.y : ctx.parsed)}`
              }
            }
          },
          scales: isCircular ? {} : {
            y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
            x: { grid: { display: false } }
          }
        }
      });
    }

    function changeChartType(idx, newType) {
      if (!currentAnalysis?.result?.charts?.[idx]) return;
      currentAnalysis.result.charts[idx].type = newType;
      renderDashboardResult(currentAnalysis);
    }

    function downloadChartPng(idx) {
      const canvas = document.getElementById(`chartCanvas_${idx}`);
      if (!canvas) return;
      const link = document.createElement('a');
      link.download = `ai-chart-${idx + 1}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
    }

    // =====================================================================
    // 9. Follow-up Q&A with Gemini AI
    // =====================================================================
    async function handleFollowUpSubmit(e) {
      e.preventDefault();
      const input = document.getElementById('followUpInput');
      const question = input.value.trim();
      if (!question) return;

      const dataset = datasets[currentDatasetKey];
      if (!dataset) return;

      const box = document.getElementById('qaHistoryBox');
      const hint = document.getElementById('qaEmptyHint');
      if (hint) hint.remove();

      box.innerHTML += `<div class="qa-bubble-user">${escapeHtml(question)}</div>`;
      const loadingId = 'qaLoad_' + Date.now();
      box.innerHTML += `<div class="qa-bubble-ai" id="${loadingId}"><span class="spinner-border spinner-border-sm text-primary me-2"></span>Gemini AI กำลังวิเคราะห์คำตอบ...</div>`;
      box.scrollTop = box.scrollHeight;
      input.value = '';

      const tableText = dataset.rows.slice(0, 151).map(r => r.join(' | ')).join('\n');
      const payload = {
        systemInstruction: {
          parts: [{ text: 'คุณคือนักวิเคราะห์ข้อมูล ตอบคำถามภาษาไทยให้กระชับ ชัดเจน และอ้างอิงตัวเลขจริงจากตารางข้อมูลที่ให้ไว้เท่านั้น' }]
        },
        contents: [{
          role: 'user',
          parts: [{ text: `ข้อมูลตาราง (${dataset.name}):\n${tableText}\n\nคำถามจากผู้ใช้: ${question}` }]
        }]
      };

      let answerText = '';
      try {
        const res = await fetchGeminiWithBackoff(payload);
        answerText = res?.candidates?.[0]?.content?.parts?.[0]?.text || 'ไม่สามารถประมวลผลคำตอบได้';
      } catch (err) {
        answerText = `⚠️ ขณะนี้ไม่สามารถเชื่อมต่อ Gemini API ได้ (${err.message}) — กรุณาตรวจสอบ API Key ในหน้า "ตั้งค่า & เชื่อมต่อ" หรือดูสรุปสถิติเบื้องต้นในหน้า Data Explorer ครับ`;
      }

      const loadEl = document.getElementById(loadingId);
      if (loadEl) {
        loadEl.innerHTML = escapeHtml(answerText).replace(/\n/g, '<br>');
      }
      box.scrollTop = box.scrollHeight;
    }

    // =====================================================================
    // 10. Copy Markdown Report (iframe-safe execCommand)
    // =====================================================================
    function copyMarkdownReport() {
      if (!currentAnalysis) return;
      const r = currentAnalysis.result;
      const md = [
        `# รายงานวิเคราะห์ข้อมูล: ${currentAnalysis.sheet_name}`,
        `วันที่วิเคราะห์: ${currentAnalysis.timestamp}`,
        `โจทย์: ${currentAnalysis.prompt_goal}`,
        '',
        '## สรุปภาพรวมผู้บริหาร (Executive Summary)',
        r.executive_summary,
        '',
        '## ตัวเลขสำคัญ (KPI Highlights)',
        ...(r.kpi_highlights || []).map(k => `- **${k.label}:** ${k.value} (${k.subtext})`),
        '',
        '## ประเด็นสำคัญที่ค้นพบ (Key Insights)',
        ...(r.key_insights || []).map((x, i) => `${i + 1}. ${x}`),
        '',
        '## ข้อเสนอแนะเชิงกลยุทธ์ (Recommendations)',
        ...(r.recommendations || []).map((x, i) => `${i + 1}. ${x}`)
      ].join('\n');

      const textarea = document.createElement('textarea');
      textarea.value = md;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'คัดลอกรายงาน Markdown แล้ว', showConfirmButton: false, timer: 2000 });
      } catch (err) {
        Swal.fire('ไม่สามารถคัดลอกได้', 'กรุณาคัดลอกด้วยตนเอง', 'error');
      } finally {
        document.body.removeChild(textarea);
      }
    }

    // =====================================================================
    // 11. Data Explorer & Importers (CSV / Paste TSV / Public Google Sheets)
    // =====================================================================
    function setupDropzone() {
      const dz = document.getElementById('csvDropzone');
      ['dragenter', 'dragover'].forEach(evt => {
        dz.addEventListener(evt, e => { e.preventDefault(); dz.classList.add('dragover'); });
      });
      ['dragleave', 'drop'].forEach(evt => {
        dz.addEventListener(evt, e => { e.preventDefault(); dz.classList.remove('dragover'); });
      });
      dz.addEventListener('drop', e => {
        const file = e.dataTransfer.files[0];
        if (file) processCsvFile(file);
      });
    }

    function handleCsvFileSelect(e) {
      const file = e.target.files[0];
      if (file) processCsvFile(file);
      e.target.value = '';
    }

    function processCsvFile(file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const text = evt.target.result.replace(/^\uFEFF/, '');
        const rows = parseDelimitedText(text, ',');
        if (rows.length < 2) {
          Swal.fire('ไฟล์ไม่ถูกต้อง', 'ไม่พบข้อมูลเพียงพอในไฟล์ CSV', 'warning');
          return;
        }
        const key = 'CSV_' + Date.now();
        const name = file.name.replace(/\.csv$/i, '');
        saveCustomDataset(key, name, rows);
        document.getElementById('explorerDatasetSelect').value = key;
        renderExplorerTable();
        Swal.fire('นำเข้าสำเร็จ!', `นำเข้า "${escapeHtml(name)}" จำนวน ${rows.length - 1} แถว เรียบร้อยแล้ว`, 'success');
      };
      reader.readAsText(file, 'UTF-8');
    }

    function handlePasteImport() {
      const text = document.getElementById('pasteDataInput').value.trim();
      if (!text) {
        Swal.fire('กรุณาวางข้อมูล', 'วางข้อมูลที่คัดลอกจาก Google Sheets หรือ Excel ก่อนครับ', 'warning');
        return;
      }
      const delimiter = text.includes('\t') ? '\t' : ',';
      const rows = parseDelimitedText(text, delimiter);
      if (rows.length < 2) {
        Swal.fire('ข้อมูลไม่เพียงพอ', 'ต้องมีอย่างน้อย 1 แถวหัวตาราง และ 1 แถวข้อมูล', 'warning');
        return;
      }
      const name = document.getElementById('pasteDatasetName').value.trim() || `ข้อมูลวางเอง_${new Date().toLocaleTimeString('th-TH')}`;
      const key = 'PASTE_' + Date.now();
      saveCustomDataset(key, name, rows);
      document.getElementById('pasteDataInput').value = '';
      document.getElementById('pasteDatasetName').value = '';
      document.getElementById('explorerDatasetSelect').value = key;
      renderExplorerTable();
      Swal.fire('นำเข้าสำเร็จ!', `เพิ่มชุดข้อมูล "${escapeHtml(name)}" (${rows.length - 1} แถว) เรียบร้อยแล้ว`, 'success');
    }

    async function handleGoogleSheetUrlImport() {
      const urlInput = document.getElementById('gsheetUrlInput').value.trim();
      const match = urlInput.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (!match) {
        Swal.fire('URL ไม่ถูกต้อง', 'กรุณาวางลิงก์ Google Sheets ที่มี /d/SPREADSHEET_ID/', 'warning');
        return;
      }
      const sheetId = match[1];
      const gidMatch = urlInput.match(/gid=(\d+)/);
      const exportUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${gidMatch ? '&gid=' + gidMatch[1] : ''}`;

      if (!navigator.onLine) {
        Swal.fire('ออฟไลน์อยู่', 'การดึงข้อมูลจาก Google Sheets ต้องใช้อินเทอร์เน็ต — ระหว่างนี้ใช้การอัปโหลด CSV หรือวางข้อมูลแทนได้', 'info');
        return;
      }
      Swal.fire({ title: 'กำลังดึงข้อมูลจาก Google Sheets...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
      try {
        const res = await fetch(exportUrl);
        if (!res.ok) throw new Error('ไม่สามารถเข้าถึงไฟล์ได้ (ตรวจสอบว่าแชร์สิทธิ์เป็น "ทุกคนที่มีลิงก์ดูได้")');
        const csvText = (await res.text()).replace(/^\uFEFF/, '');
        const rows = parseDelimitedText(csvText, ',');
        if (rows.length < 2) throw new Error('ไม่พบข้อมูลในชีต');

        const name = document.getElementById('gsheetDatasetName').value.trim() || `GoogleSheet_${sheetId.slice(0, 6)}`;
        const key = 'GSHEET_' + Date.now();
        saveCustomDataset(key, name, rows);
        document.getElementById('explorerDatasetSelect').value = key;
        renderExplorerTable();
        Swal.fire('ดึงข้อมูลสำเร็จ!', `นำเข้า "${escapeHtml(name)}" จำนวน ${rows.length - 1} แถว เรียบร้อยแล้ว`, 'success');
      } catch (err) {
        Swal.fire('ดึงข้อมูลไม่สำเร็จ', escapeHtml(err.message), 'error');
      }
    }

    function renderExplorerTable() {
      const key = document.getElementById('explorerDatasetSelect').value || currentDatasetKey;
      const d = datasets[key];
      if (!d) return;

      const headers = d.rows[0] || [];
      const dataRows = d.rows.slice(1);
      const kw = (document.getElementById('explorerSearchInput').value || '').toLowerCase();

      const filtered = kw
        ? dataRows.filter(r => r.some(cell => String(cell).toLowerCase().includes(kw)))
        : dataRows;

      document.getElementById('explorerShapeBadge').innerText = `${filtered.length} / ${dataRows.length} แถว × ${headers.length} คอลัมน์`;

      // Numeric Stats Cards
      const statsRow = document.getElementById('explorerStatsRow');
      statsRow.innerHTML = '';
      headers.forEach((h, idx) => {
        const vals = filtered.map(r => parseNumeric(r[idx])).filter(v => v !== null);
        if (vals.length >= Math.max(1, filtered.length * 0.6) && filtered.length > 0) {
          const sum = vals.reduce((a, b) => a + b, 0);
          const avg = sum / vals.length;
          const min = Math.min(...vals);
          const max = Math.max(...vals);
          statsRow.innerHTML += `
            <div class="col-12 col-sm-6 col-lg-3">
              <div class="p-2 px-3 rounded-3 bg-light border small">
                <div class="fw-semibold text-primary text-truncate">${escapeHtml(h)}</div>
                <div class="d-flex justify-content-between mt-1"><span>รวม:</span><strong>${formatNumber(sum)}</strong></div>
                <div class="d-flex justify-content-between"><span>เฉลี่ย:</span><span>${formatNumber(Math.round(avg))}</span></div>
                <div class="d-flex justify-content-between text-muted" style="font-size:0.75rem;">
                  <span>ต่ำสุด: ${formatNumber(min)}</span><span>สูงสุด: ${formatNumber(max)}</span>
                </div>
              </div>
            </div>
          `;
        }
      });

      // Table HTML
      let html = '<thead class="table-light sticky-top"><tr><th>#</th>';
      headers.forEach(h => html += `<th>${escapeHtml(h)}</th>`);
      html += '</tr></thead><tbody>';
      filtered.slice(0, 200).forEach((row, idx) => {
        html += `<tr><td class="text-muted">${idx + 1}</td>`;
        row.forEach(cell => html += `<td>${escapeHtml(cell)}</td>`);
        html += '</tr>';
      });
      if (filtered.length === 0) {
        html += `<tr><td colspan="${headers.length + 1}" class="text-center text-muted py-4">ไม่พบข้อมูลที่ตรงกับคำค้นหา</td></tr>`;
      }
      html += '</tbody>';
      document.getElementById('explorerTable').innerHTML = html;
    }

    function sendExplorerDatasetToDashboard() {
      const key = document.getElementById('explorerDatasetSelect').value;
      currentDatasetKey = key;
      document.getElementById('datasetSelect').value = key;
      updateSelectedDatasetMeta();
      switchView('dashboard');
    }

    // =====================================================================
    // 12. Analysis Logs (localStorage)
    // =====================================================================
    function getAnalysisLogs() {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGS) || '[]');
      } catch (e) {
        return [];
      }
    }

    function saveAnalysisLog(record) {
      const logs = getAnalysisLogs();
      logs.unshift({
        analysis_id: record.analysis_id,
        timestamp: record.timestamp,
        sheet_name: record.sheet_name,
        prompt_goal: record.prompt_goal,
        ai_summary: record.ai_summary,
        chart_config_json: record.chart_config_json,
        engine: record.engine
      });
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs.slice(0, 50)));
      renderLogsTable();
    }

    function renderLogsTable() {
      const logs = getAnalysisLogs();
      document.getElementById('badgeLogCount').innerText = logs.length;
      const tbody = document.getElementById('logsTableBody');
      if (logs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">ยังไม่มีประวัติการวิเคราะห์ กดวิเคราะห์ในหน้า Dashboard เพื่อเริ่มบันทึก</td></tr>';
        return;
      }
      tbody.innerHTML = logs.map((log, idx) => `
        <tr>
          <td>
            <div class="fw-bold text-primary">${escapeHtml(log.analysis_id)}</div>
            <div class="text-muted" style="font-size:0.75rem;">${escapeHtml(log.timestamp)}</div>
          </td>
          <td class="fw-medium">${escapeHtml(log.sheet_name)}</td>
          <td>${escapeHtml(log.prompt_goal)}</td>
          <td class="text-muted">${escapeHtml((log.ai_summary || '').slice(0, 95))}...</td>
          <td class="text-center">
            <button class="btn btn-outline-primary btn-sm rounded-3" onclick="loadLogToDashboard(${idx})">
              <i class="bi bi-eye me-1"></i>ดูผลลัพธ์
            </button>
          </td>
        </tr>
      `).join('');
    }

    function loadLogToDashboard(idx) {
      const logs = getAnalysisLogs();
      const log = logs[idx];
      if (!log) return;
      try {
        const parsed = JSON.parse(log.chart_config_json);
        currentAnalysis = { ...log, result: parsed };
        switchView('dashboard');
        renderDashboardResult(currentAnalysis);
      } catch (err) {
        Swal.fire('ไม่สามารถเปิดข้อมูลเดิมได้', escapeHtml(err.message), 'error');
      }
    }

    function exportLogsToCsv() {
      const logs = getAnalysisLogs();
      if (logs.length === 0) {
        Swal.fire('ไม่มีข้อมูล', 'ยังไม่มีประวัติการวิเคราะห์สำหรับส่งออก', 'info');
        return;
      }
      const header = ['analysis_id', 'timestamp', 'sheet_name', 'prompt_goal', 'ai_summary'];
      const lines = [header.join(',')];
      logs.forEach(l => {
        const row = header.map(k => `"${String(l[k] || '').replace(/"/g, '""')}"`);
        lines.push(row.join(','));
      });
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analysis_logs_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }

    function clearAllLogs() {
      Swal.fire({
        title: 'ยืนยันล้างประวัติทั้งหมด?',
        text: 'ประวัติการวิเคราะห์ที่บันทึกไว้ในเบราว์เซอร์จะถูกลบออกทั้งหมด',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc2626',
        confirmButtonText: 'ล้างประวัติ',
        cancelButtonText: 'ยกเลิก'
      }).then(res => {
        if (res.isConfirmed) {
          localStorage.removeItem(STORAGE_KEYS.LOGS);
          renderLogsTable();
          Swal.fire('เรียบร้อย', 'ล้างประวัติการวิเคราะห์แล้ว', 'success');
        }
      });
    }

    // =====================================================================
    // 13. Settings Management
    // =====================================================================
    function loadSettingsFromStorage() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}');
        appSettings = { ...appSettings, ...saved };
      } catch (e) { /* ignore */ }

      document.getElementById('settingModel').value = appSettings.model || 'gemini-3-flash-preview';
      document.getElementById('settingApiKey').value = appSettings.apiKey || '';
      document.getElementById('settingGasUrl').value = appSettings.gasUrl || '';
      document.getElementById('sidebarModelLabel').innerText = `Model: ${appSettings.model}`;
    }

    function saveAppSettings(e) {
      e.preventDefault();
      appSettings = {
        model: document.getElementById('settingModel').value,
        apiKey: document.getElementById('settingApiKey').value.trim(),
        gasUrl: document.getElementById('settingGasUrl').value.trim()
      };
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(appSettings));
      document.getElementById('sidebarModelLabel').innerText = `Model: ${appSettings.model}`;
      Swal.fire('บันทึกเรียบร้อย', 'อัปเดตการตั้งค่าระบบเรียบร้อยแล้ว', 'success');
    }

    function resetSettings() {
      appSettings = { model: 'gemini-3-flash-preview', apiKey: '', gasUrl: '' };
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
      loadSettingsFromStorage();
      Swal.fire('คืนค่าเริ่มต้นแล้ว', '', 'info');
    }

    function toggleApiKeyVisibility() {
      const input = document.getElementById('settingApiKey');
      const icon = document.getElementById('eyeIcon');
      if (input.type === 'password') {
        input.type = 'text';
        icon.className = 'bi bi-eye-slash';
      } else {
        input.type = 'password';
        icon.className = 'bi bi-eye';
      }
    }

    // =====================================================================
    // 14. Utility Helpers
    // =====================================================================
    function parseDelimitedText(text, delimiter) {
      const rows = [];
      let currentRow = [];
      let currentVal = '';
      let inQuotes = false;

      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const next = text[i + 1];

        if (ch === '"') {
          if (inQuotes && next === '"') {
            currentVal += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === delimiter && !inQuotes) {
          currentRow.push(currentVal.trim());
          currentVal = '';
        } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
          if (ch === '\r' && next === '\n') i++;
          currentRow.push(currentVal.trim());
          if (currentRow.some(c => c !== '')) rows.push(currentRow);
          currentRow = [];
          currentVal = '';
        } else {
          currentVal += ch;
        }
      }
      if (currentVal.length > 0 || currentRow.length > 0) {
        currentRow.push(currentVal.trim());
        if (currentRow.some(c => c !== '')) rows.push(currentRow);
      }
      return rows;
    }

    function parseNumeric(val) {
      if (typeof val === 'number' && !isNaN(val)) return val;
      const cleaned = String(val || '').replace(/[,฿$%\s]/g, '');
      if (cleaned === '') return null;
      const num = Number(cleaned);
      return isNaN(num) ? null : num;
    }

    function formatNumber(num) {
      return Number(num || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });
    }

    function formatDateTime(date) {
      return date.toLocaleString('th-TH', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit'
      });
    }

    function escapeHtml(str) {
      return String(str ?? '').replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[m]));
    }
