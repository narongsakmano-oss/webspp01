// =====================================================================
// โมดูลงบประมาณ & พัสดุ (Budget & Procurement Executive Dashboard)
// - งบประมาณที่ได้รับจัดสรร / ผลการเบิกจ่าย เทียบเป้าหมายรายไตรมาส
// - ทะเบียนพัสดุ / ครุภัณฑ์ของราชการ (มูลค่า ค่าเสื่อม สภาพ การจัดหาทดแทน)
// ต้องโหลดหลัง js/app.js (ใช้ parseNumeric, parseDelimitedText, escapeHtml,
// formatNumber, fetchGeminiWithBackoff, datasets จาก app.js)
// =====================================================================
(function () {
  'use strict';

  const STORE_KEY = 'ai_analyst_budget_module_v1';
  const CATEGORY_ORDER = ['งบบุคลากร', 'งบดำเนินงาน', 'งบลงทุน', 'งบเงินอุดหนุน', 'งบรายจ่ายอื่น'];
  const INVEST_CATEGORY = 'งบลงทุน';
  const NOT_SPECIFIED = 'ไม่ระบุ';
  const BAD_CONDITIONS = ['ชำรุด', 'เสื่อมสภาพ', 'รอจำหน่าย', 'สูญหาย'];

  // เป้าหมายเป็น "ค่าตัวอย่าง" — ผู้ใช้ปรับได้ในหน้าตั้งค่ารายงานให้ตรงกับมาตรการของแต่ละปีงบประมาณ
  const DEFAULT_SETTINGS = {
    orgName: 'วิทยาลัยเทคนิคตัวอย่าง',
    orgParent: 'สำนักงานคณะกรรมการการอาชีวศึกษา',
    reporter: 'งานพัสดุ / งานการเงิน',
    targets: [32, 54, 77, 100],
    investTargets: [25, 45, 65, 100],
    margin: 10,
    salvage: 1,
    defaultLife: 5
  };

  // ---------------------------------------------------------------
  // Field definitions + synonyms for automatic column mapping
  // (synonyms are lower-case with no spaces; matched as substrings)
  // ---------------------------------------------------------------
  const FIELD_DEFS = {
    budget: {
      fields: [
        { key: 'fy', label: 'ปีงบประมาณ', syn: ['ปีงบ', 'fiscal', 'fy'] },
        { key: 'dept', label: 'หน่วยงาน / แผนก', syn: ['หน่วยงาน', 'แผนก', 'ฝ่าย', 'department', 'dept', 'ผู้รับผิดชอบ'], req: true },
        { key: 'project', label: 'โครงการ / รายการ', syn: ['โครงการ', 'รายการ', 'กิจกรรม', 'project', 'item'] },
        { key: 'category', label: 'หมวดงบรายจ่าย', syn: ['หมวดงบ', 'หมวดรายจ่าย', 'ประเภทงบ', 'งบรายจ่าย', 'category'] },
        { key: 'source', label: 'แหล่งเงิน', syn: ['แหล่งเงิน', 'แหล่งงบ', 'ประเภทเงิน', 'source', 'fund'] },
        { key: 'method', label: 'วิธีจัดซื้อจัดจ้าง', syn: ['วิธีจัดซื้อ', 'วิธีจัดจ้าง', 'วิธีการจัดหา', 'procurement', 'method'] },
        { key: 'allocated', label: 'งบที่ได้รับจัดสรร (บาท)', syn: ['จัดสรร', 'ได้รับ', 'วงเงิน', 'allocated', 'budget'], req: true, num: true },
        { key: 'committed', label: 'ก่อหนี้ผูกพัน PO/สัญญา (บาท)', syn: ['ผูกพัน', 'ก่อหนี้', 'สัญญา', 'po', 'committed'], num: true },
        { key: 'q1', label: 'เบิกจ่ายไตรมาส 1', syn: ['ไตรมาส1', 'ไตรมาสที่1', 'q1'], num: true },
        { key: 'q2', label: 'เบิกจ่ายไตรมาส 2', syn: ['ไตรมาส2', 'ไตรมาสที่2', 'q2'], num: true },
        { key: 'q3', label: 'เบิกจ่ายไตรมาส 3', syn: ['ไตรมาส3', 'ไตรมาสที่3', 'q3'], num: true },
        { key: 'q4', label: 'เบิกจ่ายไตรมาส 4', syn: ['ไตรมาส4', 'ไตรมาสที่4', 'q4'], num: true },
        { key: 'disbursed', label: 'เบิกจ่ายแล้ว (รวม)', syn: ['เบิกจ่าย', 'เบิกแล้ว', 'จ่ายแล้ว', 'disbursed', 'spent'], num: true },
        { key: 'status', label: 'สถานะ / หมายเหตุ (ขั้นตอนจัดซื้อจัดจ้าง)', syn: ['หมายเหตุ', 'สถานะ', 'ขั้นตอน', 'status', 'remark'] }
      ],
      // quarter columns first so "เบิกจ่ายไตรมาส 1" is not taken as the total
      matchOrder: ['q1', 'q2', 'q3', 'q4', 'fy', 'category', 'source', 'method', 'status', 'dept', 'project', 'allocated', 'committed', 'disbursed']
    },
    assets: {
      fields: [
        { key: 'code', label: 'รหัส / หมายเลขครุภัณฑ์', syn: ['รหัส', 'หมายเลข', 'เลขครุภัณฑ์', 'code', 'assetno'] },
        { key: 'name', label: 'รายการ / ชื่อพัสดุ', syn: ['รายการ', 'ชื่อ', 'รายละเอียด', 'name', 'description'], req: true },
        { key: 'type', label: 'ประเภทครุภัณฑ์', syn: ['ประเภท', 'หมวด', 'ชนิด', 'type', 'category'] },
        { key: 'dept', label: 'หน่วยงานที่รับผิดชอบ', syn: ['หน่วยงาน', 'แผนก', 'ฝ่าย', 'ผู้รับผิดชอบ', 'สถานที่', 'department'] },
        { key: 'acquired', label: 'วันที่ / ปีที่ได้มา', syn: ['ได้มา', 'วันที่ซื้อ', 'ปีที่ซื้อ', 'acquired', 'date', 'year'] },
        { key: 'cost', label: 'ราคาต่อหน่วย (บาท)', syn: ['ราคา', 'มูลค่า', 'cost', 'price', 'value'], req: true, num: true },
        { key: 'qty', label: 'จำนวน', syn: ['จำนวน', 'qty', 'quantity'], num: true },
        { key: 'life', label: 'อายุการใช้งาน (ปี)', syn: ['อายุ', 'life'], num: true },
        { key: 'source', label: 'แหล่งเงิน', syn: ['แหล่งเงิน', 'แหล่งงบ', 'source', 'fund'] },
        { key: 'condition', label: 'สภาพ', syn: ['สภาพ', 'สถานะ', 'condition', 'status'] }
      ],
      matchOrder: ['code', 'life', 'acquired', 'cost', 'qty', 'source', 'condition', 'type', 'dept', 'name']
    }
  };

  const TYPE_LABEL = {
    budget: 'งบประมาณที่ได้รับจัดสรร / ผลการเบิกจ่าย',
    assets: 'ทะเบียนพัสดุ / ครุภัณฑ์ของราชการ'
  };

  // ---------------------------------------------------------------
  // Sample data (fictional) — vocational college, fiscal year 2569
  // ---------------------------------------------------------------
  const SAMPLE_BUDGET_ROWS = [
    ['ปีงบประมาณ', 'หน่วยงาน', 'โครงการ/รายการ', 'หมวดงบ', 'แหล่งเงิน', 'วิธีจัดซื้อจัดจ้าง', 'งบจัดสรร (บาท)', 'ก่อหนี้ผูกพัน PO/สัญญา (บาท)', 'เบิกจ่ายไตรมาส 1', 'เบิกจ่ายไตรมาส 2', 'เบิกจ่ายไตรมาส 3', 'เบิกจ่ายไตรมาส 4'],
    [2569, 'งานบริหารงานทั่วไป', 'ค่าจ้างลูกจ้างชั่วคราว', 'งบบุคลากร', 'งบประมาณแผ่นดิน', '-', 2400000, 0, 600000, 600000, 600000, ''],
    [2569, 'งานบริหารงานทั่วไป', 'ค่าสาธารณูปโภค (ไฟฟ้า น้ำประปา โทรศัพท์)', 'งบดำเนินงาน', 'งบประมาณแผ่นดิน', '-', 1800000, 0, 420000, 480000, 510000, ''],
    [2569, 'งานบริหารงานทั่วไป', 'จ้างเหมาบริการรักษาความปลอดภัยและทำความสะอาด', 'งบดำเนินงาน', 'งบประมาณแผ่นดิน', 'คัดเลือก', 960000, 240000, 240000, 240000, 240000, ''],
    [2569, 'งานอาคารสถานที่', 'ปรับปรุงห้องน้ำอาคาร 3', 'งบลงทุน', 'งบประมาณแผ่นดิน', 'e-bidding', 1250000, 1180000, 0, 0, 0, ''],
    [2569, 'งานอาคารสถานที่', 'ค่าซ่อมแซมบำรุงรักษาอาคาร', 'งบดำเนินงาน', 'งบประมาณแผ่นดิน', 'เฉพาะเจาะจง', 350000, 25000, 80000, 95000, 110000, ''],
    [2569, 'งานอาคารสถานที่', 'ครุภัณฑ์เครื่องปรับอากาศ 10 เครื่อง', 'งบลงทุน', 'เงินรายได้สถานศึกษา', 'e-market', 380000, 0, 0, 372000, 0, ''],
    [2569, 'แผนกวิชาช่างยนต์', 'ครุภัณฑ์ชุดฝึกระบบเครื่องยนต์ไฮบริด', 'งบลงทุน', 'งบประมาณแผ่นดิน', 'e-bidding', 2850000, 0, 0, 0, 2790000, ''],
    [2569, 'แผนกวิชาช่างยนต์', 'วัสดุฝึกแผนกวิชา', 'งบดำเนินงาน', 'งบประมาณแผ่นดิน', 'เฉพาะเจาะจง', 420000, 30000, 120000, 110000, 95000, ''],
    [2569, 'แผนกวิชาช่างไฟฟ้ากำลัง', 'ครุภัณฑ์ชุดฝึก PLC และ Smart Grid', 'งบลงทุน', 'งบประมาณแผ่นดิน', 'e-bidding', 1980000, 1950000, 0, 0, 0, ''],
    [2569, 'แผนกวิชาช่างไฟฟ้ากำลัง', 'วัสดุฝึกแผนกวิชา', 'งบดำเนินงาน', 'งบประมาณแผ่นดิน', 'เฉพาะเจาะจง', 380000, 0, 95000, 120000, 90000, ''],
    [2569, 'แผนกวิชาช่างอิเล็กทรอนิกส์', 'วัสดุฝึกแผนกวิชา', 'งบดำเนินงาน', 'งบประมาณแผ่นดิน', 'เฉพาะเจาะจง', 300000, 0, 40000, 35000, 30000, ''],
    [2569, 'แผนกวิชาช่างอิเล็กทรอนิกส์', 'ครุภัณฑ์ชุดฝึก IoT และระบบสมองกลฝังตัว', 'งบลงทุน', 'งบประมาณแผ่นดิน', 'e-bidding', 950000, 0, 0, 0, 0, ''],
    [2569, 'แผนกวิชาคอมพิวเตอร์ธุรกิจ', 'ครุภัณฑ์คอมพิวเตอร์ 40 ชุด', 'งบลงทุน', 'งบประมาณแผ่นดิน', 'e-bidding', 1120000, 0, 0, 1088000, 0, ''],
    [2569, 'แผนกวิชาคอมพิวเตอร์ธุรกิจ', 'ค่าลิขสิทธิ์ซอฟต์แวร์', 'งบดำเนินงาน', 'เงินรายได้สถานศึกษา', 'เฉพาะเจาะจง', 180000, 0, 180000, 0, 0, ''],
    [2569, 'แผนกวิชาการบัญชี', 'วัสดุฝึกแผนกวิชา', 'งบดำเนินงาน', 'งบประมาณแผ่นดิน', 'เฉพาะเจาะจง', 150000, 0, 45000, 40000, 38000, ''],
    [2569, 'งานพัสดุ', 'วัสดุสำนักงาน', 'งบดำเนินงาน', 'งบประมาณแผ่นดิน', 'เฉพาะเจาะจง', 260000, 15000, 70000, 65000, 60000, ''],
    [2569, 'งานพัสดุ', 'ค่าน้ำมันเชื้อเพลิงยานพาหนะ', 'งบดำเนินงาน', 'งบประมาณแผ่นดิน', 'เฉพาะเจาะจง', 200000, 0, 48000, 52000, 50000, ''],
    [2569, 'งานทวิภาคี', 'โครงการจัดการอาชีวศึกษาระบบทวิภาคี', 'งบเงินอุดหนุน', 'เงินอุดหนุน', '-', 650000, 0, 120000, 180000, 160000, ''],
    [2569, 'งานกิจกรรมนักเรียนนักศึกษา', 'โครงการพัฒนาทักษะวิชาชีพ (แข่งขันทักษะ)', 'งบเงินอุดหนุน', 'เงินอุดหนุน', '-', 480000, 0, 60000, 210000, 90000, ''],
    [2569, 'งานกิจกรรมนักเรียนนักศึกษา', 'โครงการสนับสนุนค่าใช้จ่ายการจัดการศึกษา (ค่าหนังสือเรียน)', 'งบเงินอุดหนุน', 'เงินอุดหนุน', 'เฉพาะเจาะจง', 820000, 0, 790000, 0, 0, '']
  ];

  const SAMPLE_ASSET_ROWS = [
    ['รหัสครุภัณฑ์', 'รายการ', 'ประเภทครุภัณฑ์', 'หน่วยงานที่รับผิดชอบ', 'ปีที่ได้มา', 'ราคาต่อหน่วย (บาท)', 'จำนวน', 'อายุการใช้งาน (ปี)', 'แหล่งเงิน', 'สภาพ'],
    ['7440-001-0001/62', 'เครื่องคอมพิวเตอร์ตั้งโต๊ะ', 'ครุภัณฑ์คอมพิวเตอร์', 'แผนกวิชาคอมพิวเตอร์ธุรกิจ', 2562, 22000, 40, 5, 'งบประมาณแผ่นดิน', 'ใช้งานได้'],
    ['7440-001-0002/69', 'เครื่องคอมพิวเตอร์ตั้งโต๊ะ (ชุดใหม่)', 'ครุภัณฑ์คอมพิวเตอร์', 'แผนกวิชาคอมพิวเตอร์ธุรกิจ', 2569, 27200, 40, 5, 'งบประมาณแผ่นดิน', 'ใช้งานได้'],
    ['7440-002-0001/64', 'เครื่องพิมพ์เลเซอร์', 'ครุภัณฑ์คอมพิวเตอร์', 'แผนกวิชาการบัญชี', 2564, 8900, 6, 5, 'งบประมาณแผ่นดิน', 'ชำรุด'],
    ['7440-003-0001/67', 'คอมพิวเตอร์โน้ตบุ๊กสำหรับครู', 'ครุภัณฑ์คอมพิวเตอร์', 'แผนกวิชาช่างไฟฟ้ากำลัง', 2567, 24000, 8, 5, 'เงินรายได้สถานศึกษา', 'ใช้งานได้'],
    ['6730-001-0001/60', 'เครื่องฉายภาพโปรเจคเตอร์', 'ครุภัณฑ์โฆษณาและเผยแพร่', 'งานวิทยบริการและเทคโนโลยีสารสนเทศ', 2560, 35000, 12, 5, 'งบประมาณแผ่นดิน', 'ชำรุด'],
    ['2310-001-0001/58', 'รถตู้โดยสาร 12 ที่นั่ง', 'ครุภัณฑ์ยานพาหนะและขนส่ง', 'งานบริหารงานทั่วไป', 2558, 1350000, 1, 8, 'งบประมาณแผ่นดิน', 'ใช้งานได้'],
    ['4120-001-0001/65', 'เครื่องปรับอากาศ 24,000 BTU', 'ครุภัณฑ์สำนักงาน', 'งานอาคารสถานที่', 2565, 32000, 20, 5, 'งบประมาณแผ่นดิน', 'ใช้งานได้'],
    ['7110-001-0001/59', 'โต๊ะทำงานพร้อมเก้าอี้', 'ครุภัณฑ์สำนักงาน', 'แผนกวิชาการบัญชี', 2559, 6500, 15, 12, 'งบประมาณแผ่นดิน', 'ใช้งานได้'],
    ['3610-001-0001/60', 'เครื่องถ่ายเอกสาร', 'ครุภัณฑ์สำนักงาน', 'งานบริหารงานทั่วไป', 2560, 145000, 2, 5, 'งบประมาณแผ่นดิน', 'รอจำหน่าย'],
    ['7125-001-0001/63', 'ตู้เหล็กเก็บเอกสาร', 'ครุภัณฑ์สำนักงาน', 'งานพัสดุ', 2563, 5900, 10, 12, 'งบประมาณแผ่นดิน', 'ใช้งานได้'],
    ['6910-001-0001/57', 'ชุดฝึกเครื่องยนต์ดีเซล', 'ครุภัณฑ์การศึกษา', 'แผนกวิชาช่างยนต์', 2557, 480000, 2, 8, 'งบประมาณแผ่นดิน', 'เสื่อมสภาพ'],
    ['6910-001-0002/69', 'ชุดฝึกระบบเครื่องยนต์ไฮบริด', 'ครุภัณฑ์การศึกษา', 'แผนกวิชาช่างยนต์', 2569, 2790000, 1, 8, 'งบประมาณแผ่นดิน', 'ใช้งานได้'],
    ['6910-002-0001/61', 'ชุดฝึก PLC', 'ครุภัณฑ์การศึกษา', 'แผนกวิชาช่างไฟฟ้ากำลัง', 2561, 185000, 6, 8, 'งบประมาณแผ่นดิน', 'ใช้งานได้'],
    ['6625-001-0001/63', 'ออสซิลโลสโคปดิจิทัล', 'ครุภัณฑ์วิทยาศาสตร์และการแพทย์', 'แผนกวิชาช่างอิเล็กทรอนิกส์', 2563, 45000, 10, 8, 'งบประมาณแผ่นดิน', 'ใช้งานได้'],
    ['3416-001-0001/56', 'เครื่องกลึงโลหะ', 'ครุภัณฑ์โรงงาน', 'แผนกวิชาช่างกลโรงงาน', 2556, 650000, 3, 15, 'งบประมาณแผ่นดิน', 'ใช้งานได้'],
    ['5820-001-0001/66', 'ระบบกล้องวงจรปิด', 'ครุภัณฑ์ไฟฟ้าและวิทยุ', 'งานอาคารสถานที่', 2566, 280000, 1, 5, 'เงินรายได้สถานศึกษา', 'ใช้งานได้'],
    ['5830-001-0001/57', 'ชุดเครื่องเสียงห้องประชุม', 'ครุภัณฑ์ไฟฟ้าและวิทยุ', 'งานกิจกรรมนักเรียนนักศึกษา', 2557, 120000, 1, 8, 'งบประมาณแผ่นดิน', 'เสื่อมสภาพ'],
    ['6115-001-0001/55', 'เครื่องกำเนิดไฟฟ้าสำรอง', 'ครุภัณฑ์ไฟฟ้าและวิทยุ', 'งานอาคารสถานที่', 2555, 420000, 1, 10, 'งบประมาณแผ่นดิน', 'ใช้งานได้']
  ];

  // ---------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------
  const clone = obj => JSON.parse(JSON.stringify(obj));
  const norm = s => String(s ?? '').toLowerCase().replace(/\s+/g, '');
  const cleanText = v => {
    const t = String(v ?? '').trim();
    return (t === '' || t === '-' || t === '—') ? '' : t;
  };
  const pct = (part, whole) => (whole > 0 ? (part / whole) * 100 : 0);
  const fmtPct = n => Number(n || 0).toLocaleString('th-TH', { maximumFractionDigits: 1 });
  const sum = (arr, fn) => arr.reduce((a, x) => a + (fn(x) || 0), 0);

  function money(n) {
    const v = Number(n || 0);
    if (Math.abs(v) >= 1e6) {
      return `${(v / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ล้านบาท`;
    }
    return `${formatNumber(Math.round(v))} บาท`;
  }

  function currentYearBE() {
    return new Date().getFullYear() + 543;
  }

  function currentFiscalYearBE() {
    const d = new Date();
    return d.getMonth() >= 9 ? currentYearBE() + 1 : currentYearBE();
  }

  function currentFiscalQuarter() {
    const m = new Date().getMonth(); // 0 = Jan
    if (m >= 9) return 1;            // ต.ค.–ธ.ค.
    if (m <= 2) return 2;            // ม.ค.–มี.ค.
    if (m <= 5) return 3;            // เม.ย.–มิ.ย.
    return 4;                        // ก.ค.–ก.ย.
  }

  function toYearBE(y) {
    if (!y) return null;
    if (y < 100) return 2500 + y;            // "62" → 2562
    if (y > 1900 && y < 2400) return y + 543; // ค.ศ. → พ.ศ.
    return y;
  }

  function parseYearBE(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return toYearBE(Math.trunc(v));
    const s = String(v).trim();
    const four = s.match(/(\d{4})/);
    if (four) return toYearBE(parseInt(four[1], 10));
    const shortDate = s.match(/\d{1,2}[\/\-.]\d{1,2}[\/\-.](\d{2})$/);
    if (shortDate) return toYearBE(parseInt(shortDate[1], 10));
    if (/^\d{2}$/.test(s)) return toYearBE(parseInt(s, 10));
    return null;
  }

  function normalizeCategory(v) {
    const t = cleanText(v);
    if (!t) return NOT_SPECIFIED;
    if (t.includes('บุคลากร')) return 'งบบุคลากร';
    if (t.includes('ดำเนินงาน')) return 'งบดำเนินงาน';
    if (t.includes('ลงทุน')) return 'งบลงทุน';
    if (t.includes('อุดหนุน')) return 'งบเงินอุดหนุน';
    if (t.includes('รายจ่ายอื่น')) return 'งบรายจ่ายอื่น';
    return t;
  }

  function normalizeCondition(v) {
    const t = cleanText(v);
    if (!t) return 'ใช้งานได้';
    if (t.includes('ชำรุด')) return 'ชำรุด';
    if (t.includes('เสื่อม')) return 'เสื่อมสภาพ';
    if (t.includes('จำหน่าย')) return 'รอจำหน่าย';
    if (t.includes('สูญ')) return 'สูญหาย';
    if (t.includes('ใช้งาน') || t.includes('ปกติ') || t === 'ดี') return 'ใช้งานได้';
    return t;
  }

  function statusOf(value, target, margin) {
    if (value >= target) return { cls: 'success', label: 'ตามเป้าหมาย', icon: 'bi-check-circle-fill', color: '#10b981' };
    if (value >= target - margin) return { cls: 'warning', label: 'ใกล้เป้าหมาย', icon: 'bi-exclamation-circle-fill', color: '#f59e0b' };
    return { cls: 'danger', label: 'ต่ำกว่าเป้าหมาย', icon: 'bi-x-circle-fill', color: '#ef4444' };
  }

  function groupBy(arr, keyFn) {
    const map = new Map();
    arr.forEach(x => {
      const k = keyFn(x);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(x);
    });
    return map;
  }

  function thaiDate(d = new Date()) {
    return d.toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  // ---------------------------------------------------------------
  // Column mapping & record conversion
  // ---------------------------------------------------------------
  function autoMap(headers, type) {
    const def = FIELD_DEFS[type];
    const used = new Set();
    const map = {};
    def.matchOrder.forEach(key => {
      const field = def.fields.find(f => f.key === key);
      const idx = headers.findIndex((h, i) => !used.has(i) && field.syn.some(s => norm(h).includes(s)));
      if (idx >= 0) {
        map[key] = idx;
        used.add(idx);
      }
    });
    return map;
  }

  function cell(row, map, key) {
    return map[key] === undefined ? '' : row[map[key]];
  }

  function toBudgetRecords(rows, map) {
    const fallbackFy = currentFiscalYearBE();
    return rows.slice(1).map(r => {
      const q = ['q1', 'q2', 'q3', 'q4'].map(k => (map[k] === undefined ? null : parseNumeric(cell(r, map, k))));
      return {
        fy: parseYearBE(cell(r, map, 'fy')) || fallbackFy,
        dept: cleanText(cell(r, map, 'dept')) || 'ไม่ระบุหน่วยงาน',
        project: cleanText(cell(r, map, 'project')) || '-',
        category: normalizeCategory(cell(r, map, 'category')),
        source: cleanText(cell(r, map, 'source')) || NOT_SPECIFIED,
        method: cleanText(cell(r, map, 'method')) || NOT_SPECIFIED,
        allocated: parseNumeric(cell(r, map, 'allocated')) || 0,
        committed: parseNumeric(cell(r, map, 'committed')) || 0,
        q,
        disbursedTotal: map.disbursed === undefined ? null : parseNumeric(cell(r, map, 'disbursed')),
        status: cleanText(cell(r, map, 'status')),
        subCategory: '',
        code: '',
        details: []
      };
    }).filter(x => x.allocated > 0 || x.committed > 0 || x.disbursedTotal > 0 || x.q.some(v => v > 0));
  }

  // ---------------------------------------------------------------
  // Header detection (files with a title row / 2-row merged headers)
  // ---------------------------------------------------------------
  const MONEY_WORDS = ['ประมาณการ', 'จัดสรร', 'วงเงิน', 'งบประมาณ', 'ราคา', 'มูลค่า', 'budget', 'cost'];

  function findHeaderRow(rows) {
    for (let i = 0; i < Math.min(rows.length, 15); i++) {
      const n = rows[i].map(norm);
      const hasName = n.some(c => c.includes('รายการ') || c.includes('โครงการ') || c.includes('ชื่อ'));
      const hasMoney = n.some(c => MONEY_WORDS.some(s => c.includes(s)));
      if (hasName && hasMoney) return i;
    }
    return 0;
  }

  // Merges a second header line into the first, e.g. "เบิกจ่าย" over "(บาท)" | "ร้อยละ"
  function combineHeaders(rows, hIdx) {
    const top = rows[hIdx] || [];
    const next = rows[hIdx + 1] || [];
    const nextIsHeader = next.some(c => String(c).trim() !== '') &&
      !next.some(c => typeof c === 'number' || /^\d[\d,.]*$/.test(String(c).trim()));
    const width = Math.max(top.length, nextIsHeader ? next.length : 0);
    const headers = [];
    let carry = '';
    for (let i = 0; i < width; i++) {
      const t = String(top[i] ?? '').trim();
      if (t) carry = t;
      const s = nextIsHeader ? String(next[i] ?? '').trim() : '';
      const parent = t || (s ? carry : '');
      const parts = [parent, s].filter(Boolean);
      headers.push(parts.filter((v, j) => parts.indexOf(v) === j).join(' '));
    }
    return { headers, dataStart: hIdx + (nextIsHeader ? 2 : 1) };
  }

  /** Re-shapes rows so the detected header becomes row 0 (for the generic column mapping). */
  function normalizeTable(rows) {
    const hIdx = findHeaderRow(rows);
    const { headers, dataStart } = combineHeaders(rows, hIdx);
    return [headers, ...rows.slice(dataStart)];
  }

  // ---------------------------------------------------------------
  // Structured budget report parser
  // Recognises government-style reports such as "งบลงทุน ประจำปีงบประมาณ พ.ศ. 2570":
  //   ที่ | รายการ | ประมาณการ | เบิกจ่าย (บาท/ร้อยละ) | คงเหลือ (บาท/ร้อยละ) | เลขที่หนังสือ | ว/ด/ป | หมายเหตุ
  // with group rows (2 งบลงทุน → 2.1 ค่าครุภัณฑ์ …), numbered items, and un-numbered detail lines.
  // ---------------------------------------------------------------
  const KNOWN_GROUPS = ['งบบุคลากร', 'งบดำเนินงาน', 'งบลงทุน', 'งบเงินอุดหนุน', 'งบรายจ่ายอื่น', 'ค่าครุภัณฑ์',
    'ค่าที่ดินและสิ่งก่อสร้าง', 'ค่าตอบแทน', 'ค่าใช้สอย', 'ค่าวัสดุ', 'ค่าสาธารณูปโภค', 'ค่าตอบแทนใช้สอยและวัสดุ',
    'เงินเดือนและค่าจ้างประจำ', 'ค่าจ้างชั่วคราว'].map(norm);

  function findCol(headers, includes, excludes = []) {
    return headers.findIndex(h => {
      const n = norm(h);
      return includes.some(s => n.includes(s)) && !excludes.some(s => n.includes(s));
    });
  }

  function cellToText(v) {
    if (v instanceof Date) return v.toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' });
    return cleanText(v);
  }

  function parseStructuredBudget(rows) {
    const hIdx = findHeaderRow(rows);
    const { headers, dataStart } = combineHeaders(rows, hIdx);
    const col = {
      code: headers.findIndex(h => ['ที่', 'ลำดับ', 'ลำดับที่', 'no', 'no.'].includes(norm(h))),
      name: findCol(headers, ['รายการ', 'โครงการ']),
      alloc: findCol(headers, ['ประมาณการ', 'จัดสรร', 'วงเงิน', 'งบประมาณ'], ['ร้อยละ', '%']),
      disb: findCol(headers, ['เบิกจ่าย', 'เบิกแล้ว'], ['ร้อยละ', '%']),
      comm: findCol(headers, ['ผูกพัน', 'ก่อหนี้'], ['ร้อยละ', '%']),
      remain: findCol(headers, ['คงเหลือ'], ['ร้อยละ', '%']),
      status: findCol(headers, ['หมายเหตุ', 'สถานะ', 'ขั้นตอน']),
      docNo: findCol(headers, ['เลขที่หนังสือ', 'เลขที่']),
      docDate: findCol(headers, ['ว/ด/ป', 'วันที่']),
      dept: findCol(headers, ['หน่วยงาน', 'แผนก'])
    };
    if (col.name < 0 || col.alloc < 0) return null;

    const get = (r, c) => (c < 0 ? '' : r[c]);
    const num = (r, c) => (c < 0 ? null : parseNumeric(r[c]));

    const titleText = rows.slice(0, hIdx).map(r => r.filter(c => String(c).trim()).join(' ')).join(' ').trim();
    const fyMatch = titleText.match(/(?:พ\.?\s*ศ\.?\s*)?(25\d\d|20\d\d)/);
    const fy = fyMatch ? toYearBE(parseInt(fyMatch[1], 10)) : currentFiscalYearBE();

    const records = [];
    const groups = [];
    let level1 = '';
    let level2 = '';
    let lastItem = null;
    let groupRowCount = 0;
    let detailCount = 0;

    rows.slice(dataStart).forEach(r => {
      const code = cleanText(get(r, col.code));
      const name = cleanText(get(r, col.name));
      const alloc = num(r, col.alloc);
      const disb = num(r, col.disb);
      if (!name && alloc === null && disb === null) return;

      const isGroup = (code && /^\d+(\.\d+)+$/.test(code)) || KNOWN_GROUPS.includes(norm(name));
      if (isGroup) {
        groupRowCount++;
        const depth = code && code.includes('.') ? code.split('.').length : (name.startsWith('งบ') ? 1 : 2);
        if (depth <= 1) {
          level1 = normalizeCategory(name);
          level2 = '';
        } else {
          level2 = name;
        }
        groups.push({ depth, code, name, allocated: alloc || 0, disbursed: disb || 0, category: level1, subCategory: level2 });
        return;
      }

      // Un-numbered line without its own budget = detail of the item above (e.g. "จ้างออกแบบ")
      if (!code && lastItem && !alloc) {
        detailCount++;
        lastItem.details.push({ name: name || '-', disbursed: disb || 0, status: cellToText(get(r, col.status)) });
        return;
      }

      const rec = {
        fy,
        dept: cleanText(get(r, col.dept)) || 'ไม่ระบุหน่วยงาน',
        project: name || '-',
        category: level1 || NOT_SPECIFIED,
        subCategory: level2,
        source: NOT_SPECIFIED,
        method: NOT_SPECIFIED,
        allocated: alloc || 0,
        committed: num(r, col.comm) || 0,
        q: [null, null, null, null],
        disbursedTotal: disb || 0,
        status: cellToText(get(r, col.status)),
        docNo: cellToText(get(r, col.docNo)),
        docDate: cellToText(get(r, col.docDate)),
        code,
        details: []
      };
      records.push(rec);
      lastItem = rec;
    });

    if (!records.length || groupRowCount === 0) return null;

    // Cross-check group subtotals in the file against the sum of their items
    const checks = [];
    groups.forEach(g => {
      const items = records.filter(x => (g.depth <= 1 ? x.category === g.category : x.category === g.category && x.subCategory === g.subCategory));
      const a = sum(items, x => x.allocated);
      const d = sum(items, x => x.disbursedTotal);
      const okA = Math.abs(a - g.allocated) < 1;
      const okD = Math.abs(d - g.disbursed) < 1;
      checks.push({
        ok: okA && okD,
        text: okA && okD
          ? `ยอดรวม "${g.name}" ในไฟล์ตรงกับผลรวม ${items.length} รายการ (${formatNumber(a)} บาท)`
          : `ยอดรวม "${g.name}" ในไฟล์ (${formatNumber(g.allocated)} / เบิก ${formatNumber(g.disbursed)}) ไม่ตรงกับผลรวมรายการ (${formatNumber(a)} / เบิก ${formatNumber(d)})`
      });
    });

    return { records, fy, title: titleText, groups, checks, detailCount };
  }

  // Procurement stage order (heuristic, by keywords in หมายเหตุ/สถานะ)
  const STAGE_RULES = [
    [/ยังไม่เริ่ม/, 0], [/TOR|ราคากลาง|ขอบเขตงาน/i, 1], [/คำสั่ง|แต่งตั้ง/, 2], [/อนุมัติ|เห็นชอบ/, 3],
    [/ประกาศ|ร่าง|เผยแพร่|เชิญชวน/, 4], [/ผู้ชนะ|เสนอราคา|พิจารณาผล/, 5], [/สัญญา|PO|ใบสั่ง/i, 6],
    [/ตรวจรับ|ส่งมอบ/, 7], [/เบิกจ่าย|เสร็จ|ครบ/, 8]
  ];
  function stageRank(label) {
    const rule = STAGE_RULES.find(([re]) => re.test(label));
    return rule ? rule[1] : 50;
  }
  const PENDING_PATTERN = /รอ|ร่าง|TOR|ราคากลาง|อนุมัติ|เห็นชอบ|คำสั่ง|ประกาศ/i;

  function toAssetRecords(rows, map) {
    return rows.slice(1).map(r => ({
      code: cleanText(cell(r, map, 'code')) || '-',
      name: cleanText(cell(r, map, 'name')) || '-',
      type: cleanText(cell(r, map, 'type')) || NOT_SPECIFIED,
      dept: cleanText(cell(r, map, 'dept')) || 'ไม่ระบุหน่วยงาน',
      acquiredYear: parseYearBE(cell(r, map, 'acquired')),
      cost: parseNumeric(cell(r, map, 'cost')) || 0,
      qty: parseNumeric(cell(r, map, 'qty')) || 1,
      life: parseNumeric(cell(r, map, 'life')) || null,
      source: cleanText(cell(r, map, 'source')) || NOT_SPECIFIED,
      condition: normalizeCondition(cell(r, map, 'condition'))
    })).filter(x => x.name !== '-' || x.cost > 0);
  }

  // ---------------------------------------------------------------
  // Persistence
  // ---------------------------------------------------------------
  function buildSampleStore(settings) {
    return {
      settings: Object.assign(clone(DEFAULT_SETTINGS), settings || {}),
      budget: {
        records: toBudgetRecords(SAMPLE_BUDGET_ROWS, autoMap(SAMPLE_BUDGET_ROWS[0], 'budget')),
        meta: { name: 'ข้อมูลตัวอย่าง: แผน/ผลการใช้จ่ายงบประมาณ ปีงบประมาณ 2569', importedBy: 'งานพัสดุประจำวิทยาลัย', importedAt: new Date().toISOString(), sample: true }
      },
      assets: {
        records: toAssetRecords(SAMPLE_ASSET_ROWS, autoMap(SAMPLE_ASSET_ROWS[0], 'assets')),
        meta: { name: 'ข้อมูลตัวอย่าง: ทะเบียนครุภัณฑ์ของราชการ', importedBy: 'งานพัสดุประจำวิทยาลัย', importedAt: new Date().toISOString(), sample: true }
      }
    };
  }

  function loadStore() {
    let s = null;
    try {
      s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    } catch {
      s = null;
    }
    if (!s || !s.budget || !s.assets) s = buildSampleStore(s && s.settings);
    s.settings = Object.assign(clone(DEFAULT_SETTINGS), s.settings || {});
    return s;
  }

  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
      return true;
    } catch (e) {
      Swal.fire('พื้นที่เก็บข้อมูลเต็ม', 'บันทึกลงเครื่องไม่ได้ แต่ยังดูรายงานในรอบการใช้งานนี้ได้', 'warning');
      return false;
    }
  }

  let store = loadStore();
  const ui = {
    tab: 'budget',
    filters: {
      budget: { fy: null, dept: 'all', source: 'all', quarter: 'auto' },
      assets: { dept: 'all', source: 'all', type: 'all' }
    },
    aiSummary: { budget: null, assets: null },
    lastSummary: { budget: null, assets: null },
    pendingImport: null
  };
  let charts = [];

  function destroyCharts() {
    charts.forEach(c => c && c.destroy());
    charts = [];
  }

  function makeChart(id, config) {
    const el = document.getElementById('bgtc-' + id.replace(/^bgt/, ''));
    if (!el || typeof Chart === 'undefined') return;
    charts.push(new Chart(el.getContext('2d'), config));
  }

  if (typeof Chart !== 'undefined') {
    Chart.defaults.font.family = "'Prompt', sans-serif";
    Chart.defaults.color = '#475569';
  }

  const PALETTE = ['#2563eb', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899', '#14b8a6', '#64748b', '#84cc16'];
  const millionsTick = v => `${(v / 1e6).toLocaleString('th-TH', { maximumFractionDigits: 1 })}`;
  const moneyTooltip = ctx => `${ctx.dataset.label || ctx.label}: ${money(ctx.raw)}`;

  // ---------------------------------------------------------------
  // Budget analytics
  // ---------------------------------------------------------------
  function budgetHasQuarterData(recs) {
    return recs.some(r => r.q.some(v => v !== null && v !== 0));
  }

  function resolveQuarter(recs, fy) {
    const f = ui.filters.budget;
    if (f.quarter !== 'auto') return parseInt(f.quarter, 10);
    if (budgetHasQuarterData(recs)) {
      for (let i = 3; i >= 0; i--) {
        if (recs.some(r => (r.q[i] || 0) > 0)) return i + 1;
      }
    }
    return fy < currentFiscalYearBE() ? 4 : currentFiscalQuarter();
  }

  function disbursedAsOf(r, quarter) {
    if (r.q.some(v => v !== null)) {
      return r.q.slice(0, quarter).reduce((a, v) => a + (v || 0), 0);
    }
    return r.disbursedTotal || 0;
  }

  function filteredBudget() {
    const f = ui.filters.budget;
    const all = store.budget.records;
    const years = [...new Set(all.map(r => r.fy))].sort((a, b) => b - a);
    if (!f.fy || !years.includes(f.fy)) f.fy = years[0] || currentFiscalYearBE();
    const byYear = all.filter(r => r.fy === f.fy);
    const recs = byYear.filter(r => (f.dept === 'all' || r.dept === f.dept) && (f.source === 'all' || r.source === f.source));
    return { all, years, byYear, recs };
  }

  function analyzeBudget() {
    const { years, byYear, recs } = filteredBudget();
    const s = store.settings;
    const fy = ui.filters.budget.fy;
    const quarter = resolveQuarter(byYear, fy);
    const investTarget = Number(s.investTargets[quarter - 1]) || 0;
    const margin = Number(s.margin) || 0;

    const rows = recs.map(r => ({ ...r, disbursed: disbursedAsOf(r, quarter) }));
    const alloc = sum(rows, r => r.allocated);
    const disb = sum(rows, r => r.disbursed);
    const comm = sum(rows, r => r.committed);
    const remain = Math.max(0, alloc - disb - comm);
    const disbPct = pct(disb, alloc);
    const usedPct = pct(disb + comm, alloc);

    const summarize = (list, keyFn) => [...groupBy(list, keyFn).entries()].map(([name, items]) => {
      const a = sum(items, r => r.allocated);
      const d = sum(items, r => r.disbursed);
      const c = sum(items, r => r.committed);
      return { name, allocated: a, disbursed: d, committed: c, disbPct: pct(d, a), usedPct: pct(d + c, a), count: items.length };
    });

    // A single-category report (e.g. งบลงทุน only) is broken down by its sub-categories instead
    const categories = new Set(rows.map(r => r.category));
    const subCategories = new Set(rows.map(r => r.subCategory).filter(Boolean));
    const catKey = (categories.size <= 1 && subCategories.size > 0) ? (r => r.subCategory || r.category) : (r => r.category);
    const categoryTitle = (categories.size <= 1 && subCategories.size > 0) ? `ประเภทรายจ่ายใน${[...categories][0]}` : 'หมวดงบรายจ่าย';

    const byCategory = summarize(rows, catKey).sort((a, b) => {
      const ia = CATEGORY_ORDER.indexOf(a.name);
      const ib = CATEGORY_ORDER.indexOf(b.name);
      return ((ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)) || (b.allocated - a.allocated);
    });

    // Group table: by department when the data has one, otherwise by expense category
    const hasDept = rows.some(r => r.dept !== 'ไม่ระบุหน่วยงาน');
    const groupLabel = hasDept ? 'หน่วยงาน' : 'หมวดรายจ่าย';
    const byDept = summarize(rows, hasDept ? (r => r.dept) : catKey).sort((a, b) => b.allocated - a.allocated);
    const bySource = summarize(rows, r => r.source).sort((a, b) => b.allocated - a.allocated);
    const byMethod = summarize(rows.filter(r => r.method !== NOT_SPECIFIED), r => r.method).sort((a, b) => b.allocated - a.allocated);

    const investRows = rows.filter(r => r.category === INVEST_CATEGORY);
    const invest = investRows.length ? summarize(investRows, () => INVEST_CATEGORY)[0] : null;
    const investOnly = !!invest && invest.allocated >= alloc * 0.99;
    // An investment-only report is judged against the investment target
    const target = investOnly ? investTarget : (Number(s.targets[quarter - 1]) || 0);
    const targetLabel = investOnly ? 'เป้าหมายเบิกจ่ายงบลงทุน' : 'เป้าหมายเบิกจ่ายภาพรวม';

    const hasQuarters = budgetHasQuarterData(rows);
    const trend = [1, 2, 3, 4].map(qn => (qn <= quarter
      ? pct(sum(rows, r => disbursedAsOf(r, qn)), alloc)
      : null));

    // Procurement status (หมายเหตุ / สถานะ)
    const hasStatus = rows.some(r => r.status);
    const statusLabel = r => r.status || (r.allocated > 0 && r.disbursed >= r.allocated
      ? 'เบิกจ่ายครบแล้ว'
      : r.disbursed > 0 ? 'เบิกจ่ายบางส่วน (ไม่ระบุสถานะ)' : 'ยังไม่เริ่มดำเนินการ (ไม่มีหมายเหตุ)');
    const byStatus = hasStatus
      ? summarize(rows, statusLabel).sort((a, b) => (stageRank(a.name) - stageRank(b.name)) || (b.allocated - a.allocated))
      : [];

    const notStarted = rows
      .filter(r => r.allocated > 0 && r.disbursed === 0 && r.committed === 0 && !r.status)
      .sort((a, b) => b.allocated - a.allocated);
    const notCommitted = hasStatus
      ? notStarted
      : rows
        .filter(r => r.allocated > 0 && r.disbursed === 0 && r.committed === 0 && (r.category === INVEST_CATEGORY || r.method !== NOT_SPECIFIED))
        .sort((a, b) => b.allocated - a.allocated);
    const inProgress = rows.filter(r => r.status && r.disbursed < r.allocated);
    const fullyPaid = rows.filter(r => r.allocated > 0 && r.disbursed >= r.allocated);
    const inconsistent = rows.filter(r => r.allocated > 0 && r.disbursed >= r.allocated && r.status && PENDING_PATTERN.test(r.status));
    const topItems = [...rows].sort((a, b) => b.allocated - a.allocated).slice(0, 10);
    const top5Share = pct(sum(topItems.slice(0, 5), r => r.allocated), alloc);

    const deptStatus = byDept.map(d => ({ ...d, status: statusOf(d.disbPct, target, margin) }));
    const redDepts = deptStatus.filter(d => d.status.cls === 'danger');
    const greenDepts = deptStatus.filter(d => d.status.cls === 'success');
    const overall = statusOf(disbPct, target, margin);
    const investStatus = invest ? statusOf(invest.disbPct, investTarget, margin) : null;

    // Alerts & highlights
    const alerts = [];
    const highlights = [];
    if (overall.cls !== 'success') {
      alerts.push(`ภาพรวมเบิกจ่ายร้อยละ ${fmtPct(disbPct)} ต่ำกว่า${targetLabel}ไตรมาส ${quarter} (ร้อยละ ${fmtPct(target)}) อยู่ ${fmtPct(target - disbPct)} จุด`);
    } else {
      highlights.push(`ภาพรวมเบิกจ่ายร้อยละ ${fmtPct(disbPct)} บรรลุ${targetLabel}ไตรมาส ${quarter} (ร้อยละ ${fmtPct(target)})`);
    }
    if (invest && !investOnly) {
      if (investStatus.cls !== 'success') {
        alerts.push(`งบลงทุนเบิกจ่ายร้อยละ ${fmtPct(invest.disbPct)} ต่ำกว่าเป้าหมาย (ร้อยละ ${fmtPct(investTarget)})${invest.committed ? ` แม้ก่อหนี้ผูกพันแล้ว ${money(invest.committed)}` : ''}`);
      } else {
        highlights.push(`งบลงทุนเบิกจ่ายร้อยละ ${fmtPct(invest.disbPct)} บรรลุเป้าหมายงบลงทุน (ร้อยละ ${fmtPct(investTarget)})`);
      }
    }
    if (redDepts.length && deptStatus.length > 1) {
      alerts.push(`${groupLabel}ที่เบิกจ่ายต่ำกว่าเป้าหมาย ${redDepts.length} กลุ่ม: ${redDepts.slice(0, 4).map(d => `${d.name} (ร้อยละ ${fmtPct(d.disbPct)})`).join(', ')}${redDepts.length > 4 ? ' ฯลฯ' : ''}`);
    }
    if (notCommitted.length) {
      alerts.push(hasStatus
        ? `มี ${notCommitted.length} รายการที่ยังไม่เริ่มดำเนินการ (ไม่มีการเบิกจ่ายและไม่มีหมายเหตุ) วงเงินรวม ${money(sum(notCommitted, r => r.allocated))} หรือร้อยละ ${fmtPct(pct(sum(notCommitted, r => r.allocated), alloc))} ของงบทั้งหมด — ควรเร่งจัดทำ TOR/ราคากลางและเริ่มกระบวนการจัดซื้อจัดจ้าง`
        : `มี ${notCommitted.length} รายการจัดซื้อจัดจ้างที่ยังไม่ก่อหนี้ผูกพัน วงเงินรวม ${money(sum(notCommitted, r => r.allocated))} — ควรเร่งดำเนินการตามแผนจัดซื้อจัดจ้าง`);
    }
    if (inProgress.length) {
      alerts.push(`มี ${inProgress.length} รายการอยู่ระหว่างขั้นตอนจัดซื้อจัดจ้าง วงเงินคงเหลือ ${money(sum(inProgress, r => r.allocated - r.disbursed))} — ควรติดตามให้ลงนามสัญญาได้ตามแผน`);
    }
    if (top5Share >= 50 && rows.length > 8) {
      alerts.push(`งบประมาณกระจุกตัวใน 5 รายการใหญ่ (ร้อยละ ${fmtPct(top5Share)}) — ความล่าช้าของรายการเหล่านี้กระทบผลเบิกจ่ายภาพรวมมาก`);
    }
    if (comm > 0) {
      alerts.push(`มีงบก่อหนี้ผูกพันรอเบิกจ่าย ${money(comm)} — ควรติดตามการตรวจรับและส่งเบิกให้เร็วขึ้น`);
    }
    if (greenDepts.length && deptStatus.length > 1) {
      highlights.push(`${groupLabel}ที่เบิกจ่ายตามเป้าหมาย ${greenDepts.length} กลุ่ม เช่น ${greenDepts.slice(0, 3).map(d => d.name).join(', ')}`);
    }
    if (fullyPaid.length) {
      highlights.push(`เบิกจ่ายครบตามวงเงินแล้ว ${fullyPaid.length} รายการ รวม ${money(sum(fullyPaid, r => r.disbursed))}`);
    }
    const topUsedCat = byCategory.filter(c => c.allocated > 0).sort((a, b) => b.usedPct - a.usedPct)[0];
    if (topUsedCat && byCategory.length > 1) {
      highlights.push(`${topUsedCat.name} มีการใช้งบ (เบิกจ่าย + ผูกพัน) สูงสุด ร้อยละ ${fmtPct(topUsedCat.usedPct)}`);
    }

    const scopeName = investOnly ? 'งบลงทุน' : 'งบประมาณ';
    const narrative = [
      `ปีงบประมาณ ${fy} ${store.settings.orgName} ได้รับ${scopeName}รวม ${money(alloc)} (${formatNumber(rows.length)} รายการ) ณ สิ้นไตรมาสที่ ${quarter} เบิกจ่ายแล้ว ${money(disb)} คิดเป็นร้อยละ ${fmtPct(disbPct)}`,
      disbPct >= target
        ? `สูงกว่า${targetLabel} (ร้อยละ ${fmtPct(target)}) ${fmtPct(disbPct - target)} จุด`
        : `ต่ำกว่า${targetLabel} (ร้อยละ ${fmtPct(target)}) ${fmtPct(target - disbPct)} จุด`,
      comm > 0 ? `ก่อหนี้ผูกพันแล้วอีก ${money(comm)} รวมใช้งบแล้วร้อยละ ${fmtPct(usedPct)}` : '',
      `คงเหลือ ${money(remain)}`
    ].filter(Boolean).join(' ') + '.' +
      (byCategory.length > 1 ? ` แยกตาม${categoryTitle}: ${byCategory.map(c => `${c.name} ${money(c.allocated)} เบิกจ่ายร้อยละ ${fmtPct(c.disbPct)}`).join(', ')}.` : '') +
      (hasStatus ? ` มีรายการที่ยังไม่เริ่มดำเนินการ ${notStarted.length} รายการ (${money(sum(notStarted, r => r.allocated))}) และอยู่ระหว่างขั้นตอนจัดซื้อจัดจ้าง ${inProgress.length} รายการ.` : '') +
      (invest && !investOnly ? ` สำหรับงบลงทุนเบิกจ่ายร้อยละ ${fmtPct(invest.disbPct)} (เป้าหมายร้อยละ ${fmtPct(investTarget)}).` : '') +
      (hasDept ? (redDepts.length ? ` หน่วยงานที่ควรเร่งรัด ได้แก่ ${redDepts.slice(0, 3).map(d => d.name).join(', ')}.` : ' ทุกหน่วยงานเบิกจ่ายอยู่ในเกณฑ์ที่ดี.') : '');

    return {
      fy, years, quarter, target, targetLabel, investTarget, investOnly, margin, hasQuarters,
      rows, alloc, disb, comm, remain, disbPct, usedPct,
      byCategory, categoryTitle, byDept: deptStatus, groupLabel, hasDept, bySource, byMethod, invest, investStatus, overall,
      trend, notCommitted, alerts, highlights, narrative,
      hasStatus, byStatus, notStarted, inProgress, inconsistent, topItems, top5Share,
      deptCount: byDept.length
    };
  }

  // ---------------------------------------------------------------
  // Asset analytics
  // ---------------------------------------------------------------
  function filteredAssets() {
    const f = ui.filters.assets;
    return store.assets.records.filter(r =>
      (f.dept === 'all' || r.dept === f.dept) &&
      (f.source === 'all' || r.source === f.source) &&
      (f.type === 'all' || r.type === f.type));
  }

  function analyzeAssets() {
    const s = store.settings;
    const asOf = currentYearBE();
    const salvage = Number(s.salvage) || 0;
    const rows = filteredAssets().map(r => {
      const life = r.life || Number(s.defaultLife) || 5;
      const age = r.acquiredYear ? Math.max(0, asOf - r.acquiredYear) : null;
      const annual = Math.max(0, r.cost - salvage) / life;
      const acc = age === null ? 0 : Math.min(age, life) * annual;
      const nbvUnit = Math.max(salvage, r.cost - acc);
      const endOfLife = age !== null && age >= life;
      const bad = BAD_CONDITIONS.includes(r.condition);
      return { ...r, life, age, total: r.cost * r.qty, nbv: nbvUnit * r.qty, endOfLife, bad };
    });

    const items = sum(rows, r => r.qty);
    const totalCost = sum(rows, r => r.total);
    const totalNbv = sum(rows, r => r.nbv);
    const goodQty = sum(rows.filter(r => r.condition === 'ใช้งานได้'), r => r.qty);
    const eol = rows.filter(r => r.endOfLife);
    const eolValue = sum(eol, r => r.total);
    const replace = rows.filter(r => r.endOfLife || r.bad).sort((a, b) => b.total - a.total);

    const summarize = (keyFn) => [...groupBy(rows, keyFn).entries()].map(([name, list]) => ({
      name, total: sum(list, r => r.total), nbv: sum(list, r => r.nbv), qty: sum(list, r => r.qty),
      eolValue: sum(list.filter(r => r.endOfLife), r => r.total)
    }));
    const byType = summarize(r => r.type).sort((a, b) => b.total - a.total);
    const byDept = summarize(r => r.dept).sort((a, b) => b.total - a.total);
    const byCondition = summarize(r => r.condition).sort((a, b) => b.qty - a.qty);
    const byYear = summarize(r => r.acquiredYear || 'ไม่ระบุ').sort((a, b) => String(a.name).localeCompare(String(b.name)));

    const alerts = [];
    const highlights = [];
    const badRows = rows.filter(r => r.bad);
    if (badRows.length) {
      const byCond = BAD_CONDITIONS.map(c => [c, sum(rows.filter(r => r.condition === c), r => r.qty)]).filter(x => x[1] > 0);
      alerts.push(`พัสดุสภาพไม่พร้อมใช้งาน ${formatNumber(sum(badRows, r => r.qty))} ชิ้น (${byCond.map(([c, n]) => `${c} ${formatNumber(n)}`).join(', ')}) มูลค่าได้มา ${money(sum(badRows, r => r.total))}`);
    }
    const waiting = rows.filter(r => r.condition === 'รอจำหน่าย');
    if (waiting.length) {
      alerts.push(`มีรายการรอจำหน่าย ${waiting.length} รายการ — ควรตั้งคณะกรรมการตรวจสอบและดำเนินการจำหน่ายตามระเบียบฯ พัสดุ`);
    }
    if (eol.length) {
      alerts.push(`ครุภัณฑ์ครบอายุการใช้งานแล้ว ${eol.length} รายการ มูลค่าได้มา ${money(eolValue)} (ร้อยละ ${fmtPct(pct(eolValue, totalCost))}) — ควรบรรจุในแผนของบลงทุนทดแทน`);
    }
    const topEolDept = byDept.filter(d => d.eolValue > 0).sort((a, b) => b.eolValue - a.eolValue)[0];
    if (topEolDept) {
      alerts.push(`หน่วยงานที่มีครุภัณฑ์ครบอายุมูลค่าสูงสุด: ${topEolDept.name} (${money(topEolDept.eolValue)})`);
    }
    highlights.push(`พัสดุพร้อมใช้งานร้อยละ ${fmtPct(pct(goodQty, items))} ของจำนวนทั้งหมด ${formatNumber(items)} ชิ้น`);
    const newest = rows.filter(r => r.age !== null && r.age <= 1);
    if (newest.length) {
      highlights.push(`จัดหาครุภัณฑ์ใหม่ภายใน 1 ปี ${newest.length} รายการ มูลค่า ${money(sum(newest, r => r.total))}`);
    }
    if (byType[0]) {
      highlights.push(`ประเภทที่มีมูลค่าสูงสุด: ${byType[0].name} ${money(byType[0].total)} (ร้อยละ ${fmtPct(pct(byType[0].total, totalCost))})`);
    }

    const narrative = `ณ ปี พ.ศ. ${asOf} ${store.settings.orgName} มีพัสดุ/ครุภัณฑ์ในทะเบียน ${formatNumber(rows.length)} รายการ รวม ${formatNumber(items)} ชิ้น มูลค่าได้มารวม ${money(totalCost)} มูลค่าสุทธิตามบัญชี (หลังหักค่าเสื่อมราคาแบบเส้นตรง) ${money(totalNbv)} หรือร้อยละ ${fmtPct(pct(totalNbv, totalCost))} ของมูลค่าได้มา พร้อมใช้งานร้อยละ ${fmtPct(pct(goodQty, items))}` +
      (eol.length ? ` และมีครุภัณฑ์ครบอายุการใช้งาน ${eol.length} รายการ มูลค่า ${money(eolValue)} ที่ควรวางแผนจัดหาทดแทน.` : '.');

    return { asOf, rows, items, totalCost, totalNbv, goodQty, eol, eolValue, replace, byType, byDept, byCondition, byYear, alerts, highlights, narrative };
  }

  // ---------------------------------------------------------------
  // Rendering — shared pieces
  // ---------------------------------------------------------------
  function kpiCard({ label, value, sub, icon, accent, progress, progressColor, marker }) {
    const bar = progress === undefined ? '' : `
      <div class="bgt-progress mt-2">
        <div class="progress" style="height: 8px;">
          <div class="progress-bar" style="width:${Math.min(100, progress)}%; background:${progressColor || accent};"></div>
        </div>
        ${marker !== undefined ? `<span class="bgt-marker" style="left:${Math.min(100, marker)}%;" title="เป้าหมาย ${fmtPct(marker)}%"></span>` : ''}
      </div>`;
    return `
      <div class="col">
        <div class="bgt-kpi h-100" style="--accent:${accent};">
          <div class="d-flex align-items-start justify-content-between gap-2">
            <div class="small text-muted fw-medium">${label}</div>
            <span class="bgt-kpi-icon"><i class="bi ${icon}"></i></span>
          </div>
          <div class="bgt-kpi-value">${value}</div>
          <div class="small text-secondary">${sub}</div>
          ${bar}
        </div>
      </div>`;
  }

  function statusChip(st) {
    return `<span class="badge rounded-pill bg-${st.cls}-subtle text-${st.cls}-emphasis border border-${st.cls}-subtle"><i class="bi ${st.icon} me-1"></i>${st.label}</span>`;
  }

  function listBox(title, icon, cls, items, empty) {
    return `
      <div class="modern-card h-100 p-4">
        <h6 class="fw-bold text-${cls} mb-3 d-flex align-items-center gap-2"><i class="bi ${icon} fs-5"></i>${title}</h6>
        ${items.length ? items.map(t => `<div class="bgt-note bgt-note-${cls}">${escapeHtml(t)}</div>`).join('') : `<div class="small text-muted">${empty}</div>`}
      </div>`;
  }

  function reportHeader(title, meta, extraBadge) {
    const s = store.settings;
    return `
      <div class="bgt-report-head mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="bgt-seal"><i class="bi bi-bank2"></i></div>
          <div>
            <div class="small text-muted">${escapeHtml(s.orgParent)}</div>
            <h4 class="fw-bold mb-0">${escapeHtml(s.orgName)}</h4>
            <div class="fw-semibold text-primary">${title}</div>
          </div>
        </div>
        <div class="bgt-report-meta small">
          ${meta.sample ? '<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle mb-1">ข้อมูลตัวอย่าง — นำเข้าข้อมูลจริงได้ที่ปุ่ม "นำเข้าข้อมูล"</span><br>' : ''}
          ${extraBadge || ''}
          <div><span class="text-muted">แหล่งข้อมูล:</span> ${escapeHtml(meta.name)}</div>
          <div><span class="text-muted">หน่วยงานที่นำเข้าข้อมูล:</span> ${escapeHtml(meta.importedBy)}</div>
          <div><span class="text-muted">ผู้จัดทำรายงาน:</span> ${escapeHtml(s.reporter)} • <span class="text-muted">วันที่:</span> ${thaiDate()}</div>
        </div>
      </div>`;
  }

  function execSummaryBanner(type, localText) {
    const ai = ui.aiSummary[type];
    const text = ai || localText;
    return `
      <div class="exec-banner mb-4">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <div class="d-flex align-items-center gap-2">
            <i class="bi bi-file-earmark-bar-graph-fill fs-4"></i>
            <h5 class="mb-0 fw-bold">สรุปสำหรับผู้บริหาร (Executive Summary)</h5>
          </div>
          <span class="badge bg-white text-primary">${ai ? '<i class="bi bi-stars me-1"></i>เขียนโดย Gemini AI' : '<i class="bi bi-cpu me-1"></i>สรุปอัตโนมัติจากข้อมูล'}</span>
        </div>
        <div class="bgt-summary-text">${escapeHtml(text).replace(/\n/g, '<br>')}</div>
      </div>`;
  }

  // ---------------------------------------------------------------
  // Rendering — filters
  // ---------------------------------------------------------------
  function selectHtml(id, label, value, options, onchange) {
    return `
      <div>
        <label class="form-label small fw-semibold text-secondary mb-1" for="${id}">${label}</label>
        <select class="form-select form-select-sm rounded-3" id="${id}" onchange="${onchange}">
          ${options.map(o => `<option value="${escapeHtml(o.value)}" ${String(o.value) === String(value) ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
        </select>
      </div>`;
  }

  function renderFilters() {
    const el = document.getElementById('bgtFilters');
    if (ui.tab === 'budget') {
      const f = ui.filters.budget;
      const { years, byYear } = filteredBudget();
      const depts = [...new Set(byYear.map(r => r.dept))].sort((a, b) => a.localeCompare(b, 'th'));
      const sources = [...new Set(byYear.map(r => r.source))];
      el.innerHTML = [
        selectHtml('bgtFy', 'ปีงบประมาณ', f.fy, years.map(y => ({ value: y, label: `พ.ศ. ${y}` })), "bgtSetFilter('fy', parseInt(this.value))"),
        selectHtml('bgtQuarter', 'รายงาน ณ สิ้นไตรมาส', f.quarter, [{ value: 'auto', label: 'อัตโนมัติ (ล่าสุดที่มีข้อมูล)' }, 1, 2, 3, 4].map(q => (typeof q === 'object' ? q : { value: q, label: `ไตรมาส ${q}` })), "bgtSetFilter('quarter', this.value)"),
        selectHtml('bgtDept', 'หน่วยงาน / แผนก', f.dept, [{ value: 'all', label: 'ทุกหน่วยงาน' }, ...depts.map(d => ({ value: d, label: d }))], "bgtSetFilter('dept', this.value)"),
        selectHtml('bgtSource', 'แหล่งเงิน', f.source, [{ value: 'all', label: 'ทุกแหล่งเงิน' }, ...sources.map(d => ({ value: d, label: d }))], "bgtSetFilter('source', this.value)")
      ].join('');
    } else {
      const f = ui.filters.assets;
      const all = store.assets.records;
      const uniq = key => [...new Set(all.map(r => r[key]))].sort((a, b) => String(a).localeCompare(String(b), 'th'));
      el.innerHTML = [
        selectHtml('bgtADept', 'หน่วยงานที่รับผิดชอบ', f.dept, [{ value: 'all', label: 'ทุกหน่วยงาน' }, ...uniq('dept').map(d => ({ value: d, label: d }))], "bgtSetFilter('dept', this.value)"),
        selectHtml('bgtAType', 'ประเภทครุภัณฑ์', f.type, [{ value: 'all', label: 'ทุกประเภท' }, ...uniq('type').map(d => ({ value: d, label: d }))], "bgtSetFilter('type', this.value)"),
        selectHtml('bgtASource', 'แหล่งเงิน', f.source, [{ value: 'all', label: 'ทุกแหล่งเงิน' }, ...uniq('source').map(d => ({ value: d, label: d }))], "bgtSetFilter('source', this.value)")
      ].join('');
    }
  }

  // ---------------------------------------------------------------
  // Rendering — budget report
  // ---------------------------------------------------------------
  function renderBudgetReport() {
    const a = analyzeBudget();
    ui.lastSummary.budget = a;
    const el = document.getElementById('bgtReport');

    if (!a.rows.length) {
      el.innerHTML = reportHeader('รายงานผลการใช้จ่ายงบประมาณ', store.budget.meta) +
        '<div class="modern-card p-5 text-center text-muted">ไม่พบข้อมูลงบประมาณตามตัวกรองที่เลือก</div>';
      return;
    }

    const quarterBadge = `<span class="badge bg-primary-subtle text-primary border border-primary-subtle mb-1">${a.targetLabel}ไตรมาส ${a.quarter}: ร้อยละ ${fmtPct(a.target)}</span><br>`;
    const showSource = a.bySource.length > 1;
    const hasComm = a.comm > 0;
    const showMethod = a.byMethod.length > 0;
    const checks = (store.budget.meta.checks || []);
    const itemStatusBadge = r => {
      if (r.allocated > 0 && r.disbursed >= r.allocated) return '<span class="badge rounded-pill bg-success-subtle text-success-emphasis">เบิกจ่ายครบ</span>';
      if (r.disbursed > 0) return '<span class="badge rounded-pill bg-primary-subtle text-primary-emphasis">เบิกจ่ายบางส่วน</span>';
      if (r.status) return '<span class="badge rounded-pill bg-warning-subtle text-warning-emphasis">อยู่ระหว่างดำเนินการ</span>';
      return '<span class="badge rounded-pill bg-danger-subtle text-danger-emphasis">ยังไม่เริ่ม</span>';
    };

    el.innerHTML = `
      ${reportHeader(`รายงานผลการใช้จ่ายงบประมาณ ปีงบประมาณ ${a.fy} ณ สิ้นไตรมาสที่ ${a.quarter}`, store.budget.meta, quarterBadge)}

      <div class="row row-cols-1 row-cols-sm-2 row-cols-xl-5 g-3 mb-4">
        ${kpiCard({ label: 'งบประมาณที่ได้รับจัดสรร', value: money(a.alloc), sub: `${a.rows.length} รายการ • ${a.hasDept ? `${a.deptCount} หน่วยงาน` : `${a.byCategory.length} หมวด`}`, icon: 'bi-wallet2', accent: '#2563eb' })}
        ${kpiCard({ label: 'เบิกจ่ายแล้ว', value: money(a.disb), sub: `ร้อยละ ${fmtPct(a.disbPct)} ของงบจัดสรร`, icon: 'bi-cash-coin', accent: a.overall.color, progress: a.disbPct, marker: a.target })}
        ${(a.hasStatus && a.comm === 0)
          ? kpiCard({ label: 'ยังไม่เริ่มดำเนินการ', value: `${formatNumber(a.notStarted.length)} รายการ`, sub: `วงเงิน ${money(sum(a.notStarted, r => r.allocated))} (ร้อยละ ${fmtPct(pct(sum(a.notStarted, r => r.allocated), a.alloc))})`, icon: 'bi-hourglass-split', accent: '#ef4444', progress: pct(sum(a.notStarted, r => r.allocated), a.alloc) })
          : kpiCard({ label: 'ก่อหนี้ผูกพัน (PO / สัญญา)', value: money(a.comm), sub: `ร้อยละ ${fmtPct(pct(a.comm, a.alloc))} • รอตรวจรับ/เบิกจ่าย`, icon: 'bi-file-earmark-text', accent: '#f59e0b', progress: pct(a.comm, a.alloc) })}
        ${kpiCard({ label: a.comm > 0 ? 'คงเหลือ (ยังไม่ก่อหนี้)' : 'งบประมาณคงเหลือ', value: money(a.remain), sub: `ร้อยละ ${fmtPct(pct(a.remain, a.alloc))} ของงบจัดสรร`, icon: 'bi-piggy-bank', accent: '#8b5cf6', progress: pct(a.remain, a.alloc) })}
        ${kpiCard({ label: `ผลเทียบ${a.targetLabel} ไตรมาส ${a.quarter}`, value: `${fmtPct(a.disbPct)}%`, sub: `${statusChip(a.overall)} <span class="ms-1">เป้า ${fmtPct(a.target)}% (${a.disbPct >= a.target ? '+' : '−'}${fmtPct(Math.abs(a.disbPct - a.target))} จุด)</span>`, icon: 'bi-bullseye', accent: a.overall.color })}
      </div>

      ${execSummaryBanner('budget', a.narrative)}

      <div class="row g-4 mb-4">
        <div class="col-lg-4">
          <div class="modern-card p-4 h-100">
            <div class="fw-bold small mb-2">อัตราการเบิกจ่ายเทียบเป้าหมาย</div>
            <div class="bgt-gauge">
              <canvas id="bgtc-Gauge"></canvas>
              <div class="bgt-gauge-label">
                <div class="bgt-gauge-value" style="color:${a.overall.color};">${fmtPct(a.disbPct)}%</div>
                <div class="small text-muted">เป้าหมาย ${fmtPct(a.target)}%</div>
              </div>
            </div>
            <div class="mt-3">
              <div class="small fw-semibold mb-1">โครงสร้างการใช้งบประมาณ</div>
              <div class="bgt-stack">
                <div style="width:${Math.min(100, a.disbPct)}%; background:#2563eb;" title="เบิกจ่าย"></div>
                <div style="width:${Math.min(100, pct(a.comm, a.alloc))}%; background:#f59e0b;" title="ผูกพัน"></div>
                <span class="bgt-marker" style="left:${Math.min(100, a.target)}%;"></span>
              </div>
              <div class="d-flex flex-wrap gap-3 small text-muted mt-2">
                <span><i class="bi bi-square-fill me-1" style="color:#2563eb"></i>เบิกจ่าย</span>
                <span><i class="bi bi-square-fill me-1" style="color:#f59e0b"></i>ผูกพัน</span>
                <span><i class="bi bi-square me-1"></i>คงเหลือ</span>
                <span><i class="bi bi-dash-lg me-1 text-danger"></i>เป้าหมาย</span>
              </div>
            </div>
          </div>
        </div>
        <div class="col-lg-8">
          <div class="modern-card p-4 h-100">
            <div class="fw-bold small mb-2">ผลการเบิกจ่ายสะสมรายไตรมาส เทียบเป้าหมาย (ร้อยละ)</div>
            ${a.hasQuarters ? '' : '<div class="small text-muted mb-2"><i class="bi bi-info-circle me-1"></i>ข้อมูลไม่มีคอลัมน์เบิกจ่ายรายไตรมาส จึงแสดงเฉพาะยอดสะสม ณ ไตรมาสที่รายงาน</div>'}
            <div class="chart-container" style="height:280px;"><canvas id="bgtc-Trend"></canvas></div>
          </div>
        </div>
      </div>

      <div class="row g-4 mb-4">
        <div class="${showSource || showMethod ? 'col-lg-6' : (a.hasStatus ? 'col-lg-5' : 'col-12')}">
          <div class="modern-card p-4 h-100">
            <div class="fw-bold small mb-2">งบจัดสรร / เบิกจ่าย${a.comm > 0 ? ' / ผูกพัน' : ''} แยกตาม${a.categoryTitle} (ล้านบาท)</div>
            <div class="chart-container" style="height:280px;"><canvas id="bgtc-Category"></canvas></div>
          </div>
        </div>
        ${showSource ? `
        <div class="col-md-6 col-lg-3">
          <div class="modern-card p-4 h-100">
            <div class="fw-bold small mb-2">สัดส่วนแหล่งเงิน</div>
            <div class="chart-container" style="height:260px;"><canvas id="bgtc-Source"></canvas></div>
          </div>
        </div>` : ''}
        ${showMethod ? `
        <div class="col-md-6 col-lg-3">
          <div class="modern-card p-4 h-100">
            <div class="fw-bold small mb-2">วงเงินตามวิธีจัดซื้อจัดจ้าง</div>
            <div class="chart-container" style="height:260px;"><canvas id="bgtc-Method"></canvas></div>
          </div>
        </div>` : ''}
        ${a.hasStatus ? `
        <div class="${showSource || showMethod ? 'col-12' : 'col-lg-7'}">
          <div class="modern-card p-4 h-100">
            <div class="fw-bold small mb-1">สถานะ / ขั้นตอนการจัดซื้อจัดจ้าง (ตามหมายเหตุ)</div>
            <div class="small text-muted mb-2">วงเงิน (ล้านบาท) และจำนวนรายการในแต่ละสถานะ</div>
            <div class="chart-container" style="height:${Math.max(260, a.byStatus.length * 40)}px;"><canvas id="bgtc-Status"></canvas></div>
          </div>
        </div>` : ''}
      </div>

      ${a.rows.length > 5 ? `
      <div class="modern-card p-4 mb-4">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <div class="fw-bold small">รายการวงเงินสูงสุด 10 อันดับ — เบิกจ่ายแล้ว / คงเหลือ (ล้านบาท)</div>
          <span class="badge bg-light text-dark border">5 อันดับแรกรวมร้อยละ ${fmtPct(a.top5Share)} ของงบทั้งหมด</span>
        </div>
        <div class="chart-container" style="height:${Math.max(300, a.topItems.length * 34)}px;"><canvas id="bgtc-Top"></canvas></div>
      </div>` : ''}

      <div class="modern-card p-4 mb-4">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h6 class="fw-bold mb-0"><i class="bi ${a.hasDept ? 'bi-building' : 'bi-diagram-3'} me-2 text-primary"></i>ผลการเบิกจ่ายราย${a.groupLabel}</h6>
          <div class="small text-muted"><span class="bgt-dot" style="background:#10b981"></span>ตามเป้า <span class="bgt-dot ms-2" style="background:#f59e0b"></span>ใกล้เป้า (ไม่เกิน ${fmtPct(a.margin)} จุด) <span class="bgt-dot ms-2" style="background:#ef4444"></span>ต่ำกว่าเป้า</div>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle small mb-0 bgt-table">
            <thead class="table-light">
              <tr>
                <th style="min-width:160px;">${a.groupLabel}</th>
                <th class="text-end">งบจัดสรร</th>
${hasComm ? `<th class="text-end">ผูกพัน</th>` : ''}
                <th class="text-end">เบิกจ่าย</th>
                <th style="min-width:180px;">ร้อยละเบิกจ่าย</th>
${hasComm ? `<th class="text-end">ใช้ไป (รวมผูกพัน)</th>` : ''}
                <th class="text-center">สถานะ</th>
              </tr>
            </thead>
            <tbody>
              ${a.byDept.map(d => `
                <tr>
                  <td class="fw-medium">${escapeHtml(d.name)}<div class="text-muted" style="font-size:0.72rem;">${d.count} รายการ</div></td>
                  <td class="text-end">${formatNumber(d.allocated)}</td>
${hasComm ? `<td class="text-end">${formatNumber(d.committed)}</td>` : ''}
                  <td class="text-end">${formatNumber(d.disbursed)}</td>
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <div class="bgt-progress flex-grow-1">
                        <div class="progress" style="height:8px;"><div class="progress-bar" style="width:${Math.min(100, d.disbPct)}%; background:${d.status.color};"></div></div>
                        <span class="bgt-marker" style="left:${Math.min(100, a.target)}%;"></span>
                      </div>
                      <span class="fw-semibold" style="width:48px; text-align:right;">${fmtPct(d.disbPct)}%</span>
                    </div>
                  </td>
${hasComm ? `<td class="text-end">${fmtPct(d.usedPct)}%</td>` : ''}
                  <td class="text-center">${statusChip(d.status)}</td>
                </tr>`).join('')}
            </tbody>
            <tfoot class="table-light fw-bold">
              <tr>
                <td>รวมทั้งสิ้น</td>
                <td class="text-end">${formatNumber(a.alloc)}</td>
${hasComm ? `<td class="text-end">${formatNumber(a.comm)}</td>` : ''}
                <td class="text-end">${formatNumber(a.disb)}</td>
                <td>${fmtPct(a.disbPct)}%</td>
${hasComm ? `<td class="text-end">${fmtPct(a.usedPct)}%</td>` : ''}
                <td class="text-center">${statusChip(a.overall)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div class="row g-4 mb-4">
        <div class="col-lg-6">${listBox('ประเด็นที่ต้องเร่งรัด / ความเสี่ยง', 'bi-exclamation-triangle-fill', 'danger', a.alerts, 'ไม่พบประเด็นที่ต้องเร่งรัด')}</div>
        <div class="col-lg-6">${listBox('จุดเด่น / ผลการดำเนินงานที่ดี', 'bi-trophy-fill', 'success', a.highlights, '-')}</div>
      </div>

      ${a.notCommitted.length ? `
      <div class="modern-card p-4 mb-4">
        <h6 class="fw-bold mb-1"><i class="bi bi-hourglass-split me-2 text-danger"></i>${a.hasStatus ? 'รายการที่ยังไม่เริ่มดำเนินการ (ควรเร่งรัด)' : 'รายการจัดซื้อจัดจ้างที่ยังไม่ก่อหนี้ผูกพัน (ควรเร่งดำเนินการ)'}</h6>
        <div class="small text-muted mb-3">ไม่มีการเบิกจ่าย${a.hasStatus ? ' และไม่มีหมายเหตุความคืบหน้า' : ' และยังไม่ก่อหนี้ผูกพัน'} เรียงตามวงเงิน — รวม ${a.notCommitted.length} รายการ ${money(sum(a.notCommitted, r => r.allocated))}</div>
        <div class="table-responsive">
          <table class="table table-sm align-middle small mb-0">
            <thead class="table-light"><tr><th class="text-center">ที่</th>${a.hasDept ? '<th>หน่วยงาน</th>' : ''}<th>โครงการ / รายการ</th><th>${a.hasDept ? 'หมวดงบ' : 'ประเภทรายจ่าย'}</th>${showMethod ? '<th>วิธีจัดซื้อจัดจ้าง</th>' : ''}<th class="text-end">วงเงิน (บาท)</th><th class="text-end">สัดส่วน</th></tr></thead>
            <tbody>
              ${a.notCommitted.slice(0, 10).map(r => `<tr>
                <td class="text-center text-muted">${escapeHtml(r.code || '-')}</td>
                ${a.hasDept ? `<td>${escapeHtml(r.dept)}</td>` : ''}
                <td>${escapeHtml(r.project)}</td>
                <td>${escapeHtml(r.subCategory || r.category)}</td>
                ${showMethod ? `<td>${escapeHtml(r.method)}</td>` : ''}
                <td class="text-end fw-semibold">${formatNumber(r.allocated)}</td>
                <td class="text-end">${fmtPct(pct(r.allocated, a.alloc))}%</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
        ${a.notCommitted.length > 10 ? `<div class="small text-muted mt-2">และอีก ${a.notCommitted.length - 10} รายการ (ดูทั้งหมดในตารางรายละเอียดด้านล่าง)</div>` : ''}
      </div>` : ''}

      ${(checks.length || a.inconsistent.length) ? `
      <div class="modern-card p-4 mb-4 no-print-break">
        <h6 class="fw-bold mb-3"><i class="bi bi-shield-check me-2 text-primary"></i>ตรวจสอบความถูกต้องของข้อมูล</h6>
        ${checks.map(c => `<div class="small mb-1"><i class="bi ${c.ok ? 'bi-check-circle-fill text-success' : 'bi-x-circle-fill text-danger'} me-2"></i>${escapeHtml(c.text)}</div>`).join('')}
        ${a.inconsistent.length ? `
          <div class="alert alert-warning small mt-3 mb-0">
            <div class="fw-semibold mb-1"><i class="bi bi-exclamation-triangle me-1"></i>ควรตรวจทาน ${a.inconsistent.length} รายการ: บันทึกเบิกจ่ายครบร้อยละ 100 แต่หมายเหตุยังอยู่ระหว่างขั้นตอนจัดซื้อจัดจ้าง</div>
            <ul class="mb-0 ps-3">${a.inconsistent.map(r => `<li>${r.code ? `ข้อ ${escapeHtml(r.code)} ` : ''}${escapeHtml(r.project)} — เบิกจ่าย ${formatNumber(r.disbursed)} บาท / หมายเหตุ: "${escapeHtml(r.status)}"</li>`).join('')}</ul>
            <div class="mt-1 text-muted">หากยอดนี้เป็นวงเงินที่ "อยู่ระหว่างจัดซื้อจัดจ้าง/กันเงินไว้" มากกว่าการเบิกจ่ายจริง ผลเบิกจ่ายในรายงานจะสูงกว่าความเป็นจริง</div>
          </div>` : ''}
      </div>` : ''}

      <div class="modern-card p-4 mb-4 bgt-detail-card">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h6 class="fw-bold mb-0"><i class="bi bi-list-ul me-2 text-primary"></i>รายละเอียดทุกรายการ (${formatNumber(a.rows.length)} รายการ)</h6>
          <input type="search" class="form-control form-control-sm rounded-pill px-3 no-print" style="max-width:240px;" placeholder="ค้นหารายการ..." oninput="bgtFilterItems(this.value)">
        </div>
        <div class="table-responsive bgt-detail-scroll">
          <table class="table table-sm table-hover align-middle small mb-0" id="bgtItemTable">
            <thead class="table-light sticky-top">
              <tr><th class="text-center">ที่</th><th>รายการ</th><th>${a.hasDept ? 'หน่วยงาน' : 'ประเภท'}</th><th class="text-end">วงเงิน</th><th class="text-end">เบิกจ่าย</th><th style="min-width:130px;">ร้อยละ</th><th class="text-end">คงเหลือ</th><th>สถานะ / หมายเหตุ</th></tr>
            </thead>
            <tbody>
              ${[...a.rows].sort((x, y) => (x.subCategory || x.category).localeCompare(y.subCategory || y.category, 'th') || 0).map(r => {
                const p = pct(r.disbursed, r.allocated);
                return `<tr data-search="${escapeHtml(norm(r.project + ' ' + r.status + ' ' + r.dept))}">
                  <td class="text-center text-muted">${escapeHtml(r.code || '-')}</td>
                  <td>${escapeHtml(r.project)}${r.details && r.details.length ? `<div class="text-muted" style="font-size:0.72rem;">${r.details.map(d => `└ ${escapeHtml(d.name)}${d.disbursed ? ` ${formatNumber(d.disbursed)} บาท` : ''}`).join('<br>')}</div>` : ''}</td>
                  <td>${escapeHtml(a.hasDept ? r.dept : (r.subCategory || r.category))}</td>
                  <td class="text-end">${formatNumber(r.allocated)}</td>
                  <td class="text-end">${formatNumber(r.disbursed)}</td>
                  <td><div class="d-flex align-items-center gap-2"><div class="progress flex-grow-1" style="height:6px;"><div class="progress-bar" style="width:${Math.min(100, p)}%;"></div></div><span style="width:42px; text-align:right;">${fmtPct(p)}%</span></div></td>
                  <td class="text-end">${formatNumber(Math.max(0, r.allocated - r.disbursed - r.committed))}</td>
                  <td>${itemStatusBadge(r)}${r.status ? `<div class="text-muted" style="font-size:0.72rem;">${escapeHtml(r.status)}</div>` : ''}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="bgt-signature d-none d-print-flex">
        <div>ลงชื่อ ................................................ ผู้จัดทำรายงาน<br>(${escapeHtml(store.settings.reporter)})</div>
        <div>ลงชื่อ ................................................ ผู้บริหารสถานศึกษา</div>
      </div>
    `;

    // ---- Charts ----
    makeChart('bgtGauge', {
      type: 'doughnut',
      data: {
        labels: ['เบิกจ่ายแล้ว', 'คงเหลือ'],
        datasets: [{ data: [Math.min(100, a.disbPct), Math.max(0, 100 - a.disbPct)], backgroundColor: [a.overall.color, '#e2e8f0'], borderWidth: 0 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, rotation: -90, circumference: 180, cutout: '74%',
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => `${ctx.label}: ${fmtPct(ctx.raw)}%` } } }
      }
    });

    const trendActual = a.hasQuarters ? a.trend : [1, 2, 3, 4].map(q => (q === a.quarter ? a.disbPct : null));
    makeChart('bgtTrend', {
      type: 'line',
      data: {
        labels: ['ไตรมาส 1', 'ไตรมาส 2', 'ไตรมาส 3', 'ไตรมาส 4'],
        datasets: [
          { label: 'ผลเบิกจ่ายสะสม', data: trendActual, borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,0.12)', fill: true, tension: 0.3, pointRadius: 5, pointBackgroundColor: '#2563eb' },
          ...(a.investOnly ? [] : [{ label: 'เป้าหมายภาพรวม', data: store.settings.targets.map(Number), borderColor: '#ef4444', borderDash: [6, 4], pointRadius: 3, fill: false }]),
          ...(a.invest ? [{ label: 'เป้าหมายงบลงทุน', data: store.settings.investTargets.map(Number), borderColor: a.investOnly ? '#ef4444' : '#f59e0b', borderDash: a.investOnly ? [6, 4] : [3, 3], pointRadius: a.investOnly ? 3 : 2, fill: false }] : [])
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${ctx.raw === null ? '-' : fmtPct(ctx.raw) + '%'}` } } },
        scales: { y: { beginAtZero: true, max: 100, ticks: { callback: v => v + '%' }, grid: { color: '#f1f5f9' } }, x: { grid: { display: false } } }
      }
    });

    makeChart('bgtCategory', {
      type: 'bar',
      data: {
        labels: a.byCategory.map(c => c.name),
        datasets: [
          { label: 'งบจัดสรร', data: a.byCategory.map(c => c.allocated), backgroundColor: 'rgba(148,163,184,0.45)', borderRadius: 6, stack: 'alloc' },
          { label: 'เบิกจ่ายแล้ว', data: a.byCategory.map(c => c.disbursed), backgroundColor: '#2563eb', borderRadius: 6, stack: 'used' },
          ...(a.comm > 0 ? [{ label: 'ผูกพัน', data: a.byCategory.map(c => c.committed), backgroundColor: '#f59e0b', borderRadius: 6, stack: 'used' }] : [])
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: moneyTooltip } } },
        scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true, ticks: { callback: millionsTick }, grid: { color: '#f1f5f9' } } }
      }
    });

    const doughnut = (id, list) => makeChart(id, {
      type: 'doughnut',
      data: { labels: list.map(x => x.name), datasets: [{ data: list.map(x => x.allocated), backgroundColor: PALETTE, borderColor: '#fff', borderWidth: 2 }] },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '58%',
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } }, tooltip: { callbacks: { label: ctx => `${ctx.label}: ${money(ctx.raw)}` } } }
      }
    });
    if (showSource) doughnut("bgtSource", a.bySource);
    if (showMethod) doughnut("bgtMethod", a.byMethod);

    if (a.hasStatus) {
      const stageColor = name => {
        const rank = stageRank(name);
        if (/ครบ/.test(name)) return '#10b981';
        if (/ยังไม่เริ่ม/.test(name)) return '#ef4444';
        if (rank <= 2) return '#f97316';
        if (rank <= 4) return '#f59e0b';
        if (rank < 50) return '#0ea5e9';
        return '#64748b';
      };
      makeChart('bgtStatus', {
        type: 'bar',
        data: {
          labels: a.byStatus.map(st => `${st.name} (${st.count})`),
          datasets: [{ label: 'วงเงิน', data: a.byStatus.map(st => st.allocated), backgroundColor: a.byStatus.map(st => stageColor(st.name)), borderRadius: 5 }]
        },
        options: {
          indexAxis: 'y', responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: ctx => `วงเงิน ${money(ctx.raw)} • ${a.byStatus[ctx.dataIndex].count} รายการ • เบิกจ่ายแล้ว ${money(a.byStatus[ctx.dataIndex].disbursed)}` } }
          },
          scales: { x: { beginAtZero: true, ticks: { callback: millionsTick }, grid: { color: '#f1f5f9' } }, y: { grid: { display: false }, ticks: { font: { size: 11 } } } }
        }
      });
    }

    if (a.rows.length > 5) {
      const shortName = t => (t.length > 42 ? t.slice(0, 41) + '…' : t);
      makeChart('bgtTop', {
        type: 'bar',
        data: {
          labels: a.topItems.map(r => shortName(`${r.code ? r.code + '. ' : ''}${r.project}`)),
          datasets: [
            { label: 'เบิกจ่ายแล้ว', data: a.topItems.map(r => r.disbursed), backgroundColor: '#2563eb', borderRadius: 4, stack: 's' },
            ...(a.comm > 0 ? [{ label: 'ผูกพัน', data: a.topItems.map(r => r.committed), backgroundColor: '#f59e0b', borderRadius: 4, stack: 's' }] : []),
            { label: 'คงเหลือ', data: a.topItems.map(r => Math.max(0, r.allocated - r.disbursed - r.committed)), backgroundColor: 'rgba(148,163,184,0.45)', borderRadius: 4, stack: 's' }
          ]
        },
        options: {
          indexAxis: 'y', responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom' },
            tooltip: { callbacks: { title: items => a.topItems[items[0].dataIndex].project, label: moneyTooltip } }
          },
          scales: { x: { stacked: true, beginAtZero: true, ticks: { callback: millionsTick }, grid: { color: '#f1f5f9' } }, y: { stacked: true, grid: { display: false }, ticks: { font: { size: 11 } } } }
        }
      });
    }
  }

  window.bgtFilterItems = function (q) {
    const k = norm(q);
    document.querySelectorAll('#bgtItemTable tbody tr').forEach(tr => {
      tr.style.display = !k || (tr.dataset.search || '').includes(k) ? '' : 'none';
    });
  };

  // ---------------------------------------------------------------
  // Rendering — asset report
  // ---------------------------------------------------------------
  function renderAssetReport() {
    const a = analyzeAssets();
    ui.lastSummary.assets = a;
    const el = document.getElementById('bgtReport');

    if (!a.rows.length) {
      el.innerHTML = reportHeader('รายงานสถานะพัสดุ / ครุภัณฑ์ของราชการ', store.assets.meta) +
        '<div class="modern-card p-5 text-center text-muted">ไม่พบข้อมูลพัสดุตามตัวกรองที่เลือก</div>';
      return;
    }

    const goodPct = pct(a.goodQty, a.items);
    const goodStatus = goodPct >= 90 ? statusOf(1, 0, 0) : (goodPct >= 75 ? statusOf(0, 1, 5) : statusOf(0, 100, 0));

    el.innerHTML = `
      ${reportHeader(`รายงานสถานะพัสดุ / ครุภัณฑ์ของราชการ ณ ปี พ.ศ. ${a.asOf}`, store.assets.meta)}

      <div class="row row-cols-1 row-cols-sm-2 row-cols-xl-5 g-3 mb-4">
        ${kpiCard({ label: 'จำนวนพัสดุในทะเบียน', value: `${formatNumber(a.items)} ชิ้น`, sub: `${formatNumber(a.rows.length)} รายการ • ${a.byType.length} ประเภท`, icon: 'bi-box-seam', accent: '#2563eb' })}
        ${kpiCard({ label: 'มูลค่าได้มา (ราคาทุน)', value: money(a.totalCost), sub: `เฉลี่ย ${money(a.totalCost / Math.max(1, a.items))} / ชิ้น`, icon: 'bi-cash-stack', accent: '#0ea5e9' })}
        ${kpiCard({ label: 'มูลค่าสุทธิตามบัญชี', value: money(a.totalNbv), sub: `ร้อยละ ${fmtPct(pct(a.totalNbv, a.totalCost))} ของราคาทุน (หักค่าเสื่อมแล้ว)`, icon: 'bi-graph-down-arrow', accent: '#8b5cf6', progress: pct(a.totalNbv, a.totalCost) })}
        ${kpiCard({ label: 'พร้อมใช้งาน', value: `${fmtPct(goodPct)}%`, sub: `${statusChip(goodStatus)} <span class="ms-1">${formatNumber(a.goodQty)} จาก ${formatNumber(a.items)} ชิ้น</span>`, icon: 'bi-check2-circle', accent: goodStatus.color, progress: goodPct })}
        ${kpiCard({ label: 'ครบอายุการใช้งาน', value: `${formatNumber(a.eol.length)} รายการ`, sub: `มูลค่า ${money(a.eolValue)} • ควรวางแผนทดแทน`, icon: 'bi-arrow-repeat', accent: '#ef4444', progress: pct(a.eolValue, a.totalCost) })}
      </div>

      ${execSummaryBanner('assets', a.narrative)}

      <div class="row g-4 mb-4">
        <div class="col-lg-7">
          <div class="modern-card p-4 h-100">
            <div class="fw-bold small mb-2">มูลค่าได้มา / มูลค่าสุทธิ แยกตามประเภทครุภัณฑ์ (ล้านบาท)</div>
            <div class="chart-container" style="height:${Math.max(260, a.byType.length * 38)}px;"><canvas id="bgtc-AType"></canvas></div>
          </div>
        </div>
        <div class="col-lg-5">
          <div class="modern-card p-4 h-100">
            <div class="fw-bold small mb-2">สภาพพัสดุ (จำนวนชิ้น)</div>
            <div class="chart-container" style="height:260px;"><canvas id="bgtc-ACond"></canvas></div>
          </div>
        </div>
      </div>

      <div class="row g-4 mb-4">
        <div class="col-lg-6">
          <div class="modern-card p-4 h-100">
            <div class="fw-bold small mb-2">มูลค่าครุภัณฑ์แยกตามหน่วยงาน (ล้านบาท)</div>
            <div class="chart-container" style="height:${Math.max(260, a.byDept.length * 34)}px;"><canvas id="bgtc-ADept"></canvas></div>
          </div>
        </div>
        <div class="col-lg-6">
          <div class="modern-card p-4 h-100">
            <div class="fw-bold small mb-2">มูลค่าการจัดหาตามปีที่ได้มา (ล้านบาท)</div>
            <div class="chart-container" style="height:260px;"><canvas id="bgtc-AYear"></canvas></div>
          </div>
        </div>
      </div>

      <div class="row g-4 mb-4">
        <div class="col-lg-6">${listBox('ประเด็นที่ต้องดำเนินการ / ความเสี่ยง', 'bi-exclamation-triangle-fill', 'danger', a.alerts, 'ไม่พบประเด็นที่ต้องดำเนินการ')}</div>
        <div class="col-lg-6">${listBox('จุดเด่น', 'bi-trophy-fill', 'success', a.highlights, '-')}</div>
      </div>

      <div class="modern-card p-4 mb-4">
        <h6 class="fw-bold mb-1"><i class="bi bi-clipboard2-check me-2 text-primary"></i>รายการที่ควรวางแผนจัดหาทดแทน / ซ่อม / จำหน่าย</h6>
        <div class="small text-muted mb-3">ครุภัณฑ์ที่ครบอายุการใช้งาน หรือมีสภาพชำรุด / เสื่อมสภาพ / รอจำหน่าย / สูญหาย เรียงตามมูลค่าได้มา (แสดง 12 รายการแรก)</div>
        <div class="table-responsive">
          <table class="table table-sm table-hover align-middle small mb-0">
            <thead class="table-light">
              <tr><th>รหัส</th><th>รายการ</th><th>หน่วยงาน</th><th class="text-center">ปีที่ได้มา</th><th class="text-center">อายุ / อายุใช้งาน</th><th class="text-end">จำนวน</th><th class="text-end">มูลค่าได้มา</th><th class="text-end">มูลค่าสุทธิ</th><th class="text-center">สภาพ</th><th>ข้อเสนอ</th></tr>
            </thead>
            <tbody>
              ${a.replace.slice(0, 12).map(r => {
                const condCls = r.condition === 'ใช้งานได้' ? 'success' : (r.condition === 'รอจำหน่าย' || r.condition === 'สูญหาย' ? 'secondary' : 'danger');
                const advice = r.condition === 'รอจำหน่าย' ? 'ดำเนินการจำหน่าย'
                  : r.condition === 'สูญหาย' ? 'ตรวจสอบหาผู้รับผิดชอบ'
                  : r.bad && !r.endOfLife ? 'ประเมินค่าซ่อม'
                  : 'ของบลงทุนทดแทน';
                return `<tr>
                  <td class="text-muted">${escapeHtml(r.code)}</td>
                  <td class="fw-medium">${escapeHtml(r.name)}<div class="text-muted" style="font-size:0.72rem;">${escapeHtml(r.type)}</div></td>
                  <td>${escapeHtml(r.dept)}</td>
                  <td class="text-center">${r.acquiredYear || '-'}</td>
                  <td class="text-center ${r.endOfLife ? 'text-danger fw-semibold' : ''}">${r.age === null ? '-' : r.age} / ${r.life} ปี</td>
                  <td class="text-end">${formatNumber(r.qty)}</td>
                  <td class="text-end">${formatNumber(r.total)}</td>
                  <td class="text-end">${formatNumber(Math.round(r.nbv))}</td>
                  <td class="text-center"><span class="badge rounded-pill bg-${condCls}-subtle text-${condCls}-emphasis">${escapeHtml(r.condition)}</span></td>
                  <td>${advice}</td>
                </tr>`;
              }).join('') || '<tr><td colspan="10" class="text-center text-muted py-3">ไม่มีรายการ</td></tr>'}
            </tbody>
          </table>
        </div>
        <div class="small text-muted mt-2"><i class="bi bi-info-circle me-1"></i>ค่าเสื่อมราคาคำนวณแบบเส้นตรง ราคาซาก ${formatNumber(store.settings.salvage)} บาท/หน่วย อายุการใช้งานเริ่มต้น ${store.settings.defaultLife} ปี (กรณีข้อมูลไม่ระบุ) ปรับได้ที่ "ตั้งค่ารายงาน"</div>
      </div>

      <div class="bgt-signature d-none d-print-flex">
        <div>ลงชื่อ ................................................ เจ้าหน้าที่พัสดุ<br>(${escapeHtml(store.settings.reporter)})</div>
        <div>ลงชื่อ ................................................ ผู้บริหารสถานศึกษา</div>
      </div>
    `;

    const hBar = (id, list, field2) => makeChart(id, {
      type: 'bar',
      data: {
        labels: list.map(x => x.name),
        datasets: [
          { label: 'มูลค่าได้มา', data: list.map(x => x.total), backgroundColor: '#2563eb', borderRadius: 5 },
          ...(field2 ? [{ label: 'มูลค่าสุทธิตามบัญชี', data: list.map(x => x.nbv), backgroundColor: '#93c5fd', borderRadius: 5 }] : [])
        ]
      },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: !!field2, position: 'bottom' }, tooltip: { callbacks: { label: moneyTooltip } } },
        scales: { x: { beginAtZero: true, ticks: { callback: millionsTick }, grid: { color: '#f1f5f9' } }, y: { grid: { display: false }, ticks: { font: { size: 11 } } } }
      }
    });
    hBar('bgtAType', a.byType, true);
    hBar('bgtADept', a.byDept, false);

    const condColors = { 'ใช้งานได้': '#10b981', 'ชำรุด': '#ef4444', 'เสื่อมสภาพ': '#f59e0b', 'รอจำหน่าย': '#64748b', 'สูญหาย': '#1e293b' };
    makeChart('bgtACond', {
      type: 'doughnut',
      data: { labels: a.byCondition.map(c => c.name), datasets: [{ data: a.byCondition.map(c => c.qty), backgroundColor: a.byCondition.map((c, i) => condColors[c.name] || PALETTE[i % PALETTE.length]), borderColor: '#fff', borderWidth: 2 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '58%', plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: ctx => `${ctx.label}: ${formatNumber(ctx.raw)} ชิ้น` } } } }
    });

    makeChart('bgtAYear', {
      type: 'bar',
      data: { labels: a.byYear.map(y => y.name), datasets: [{ label: 'มูลค่าได้มา', data: a.byYear.map(y => y.total), backgroundColor: a.byYear.map(y => (typeof y.name === 'number' && a.asOf - y.name >= store.settings.defaultLife ? '#f59e0b' : '#2563eb')), borderRadius: 5 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: moneyTooltip } } },
        scales: { y: { beginAtZero: true, ticks: { callback: millionsTick }, grid: { color: '#f1f5f9' } }, x: { grid: { display: false } } }
      }
    });
  }

  // ---------------------------------------------------------------
  // Public: render, tabs, filters
  // ---------------------------------------------------------------
  function renderBudgetModule() {
    if (document.getElementById('view-budget').classList.contains('d-none')) return;
    destroyCharts();
    document.querySelectorAll('[id^="bgtTab-"]').forEach(b => b.classList.toggle('active', b.id === `bgtTab-${ui.tab}`));
    renderFilters();
    if (ui.tab === 'budget') renderBudgetReport();
    else renderAssetReport();
  }

  window.renderBudgetModule = renderBudgetModule;
  // exposed for testing / reuse
  window.bgtParseStructuredBudget = parseStructuredBudget;
  // read-only helpers for the 16:9 TV / slide export (js/budget-tv.js)
  window.bgtInternals = {
    get store() { return store; },
    get tab() { return ui.tab; },
    get aiSummary() { return ui.aiSummary; },
    analyzeBudget, analyzeAssets, money, fmtPct, pct, sum, thaiDate, stageRank
  };

  window.bgtSwitchTab = function (tab) {
    ui.tab = tab;
    renderBudgetModule();
  };

  window.bgtSetFilter = function (key, value) {
    ui.filters[ui.tab][key] = value;
    ui.aiSummary[ui.tab] = null;
    renderBudgetModule();
  };

  // ---------------------------------------------------------------
  // AI executive summary (Gemini) with local fallback
  // ---------------------------------------------------------------
  function compactSummary(type) {
    const a = ui.lastSummary[type];
    if (!a) return null;
    if (type === 'budget') {
      return {
        สถานศึกษา: store.settings.orgName,
        ปีงบประมาณ: a.fy,
        รายงานณสิ้นไตรมาส: a.quarter,
        เป้าหมายเบิกจ่ายภาพรวม_ร้อยละ: a.target,
        เป้าหมายงบลงทุน_ร้อยละ: a.investTarget,
        งบจัดสรร_บาท: a.alloc,
        เบิกจ่าย_บาท: a.disb,
        เบิกจ่าย_ร้อยละ: Number(a.disbPct.toFixed(1)),
        ผูกพัน_บาท: a.comm,
        คงเหลือ_บาท: a.remain,
        แยกตามหมวดงบ: a.byCategory.map(c => ({ หมวด: c.name, จัดสรร: c.allocated, เบิกจ่าย: c.disbursed, ผูกพัน: c.committed, ร้อยละเบิกจ่าย: Number(c.disbPct.toFixed(1)) })),
        [`แยกตาม${a.groupLabel}`]: a.byDept.map(d => ({ ชื่อ: d.name, จัดสรร: d.allocated, เบิกจ่าย: d.disbursed, ผูกพัน: d.committed, ร้อยละเบิกจ่าย: Number(d.disbPct.toFixed(1)), สถานะ: d.status.label })),
        รายการวงเงินสูงสุด: a.topItems.slice(0, 8).map(r => ({ รายการ: r.project, วงเงิน: r.allocated, เบิกจ่าย: r.disbursed, หมายเหตุ: r.status || '-' })),
        ห้ารายการแรกคิดเป็นร้อยละของงบ: Number(a.top5Share.toFixed(1)),
        ...(a.hasStatus ? {
          สถานะจัดซื้อจัดจ้าง: a.byStatus.map(st => ({ สถานะ: st.name, จำนวนรายการ: st.count, วงเงิน: st.allocated, เบิกจ่าย: st.disbursed })),
          รายการยังไม่เริ่มดำเนินการ: a.notStarted.slice(0, 10).map(r => ({ รายการ: r.project, วงเงิน: r.allocated })),
          รายการที่ควรตรวจทานข้อมูล: a.inconsistent.map(r => ({ รายการ: r.project, เบิกจ่าย: r.disbursed, หมายเหตุ: r.status }))
        } : {
          รายการยังไม่ก่อหนี้: a.notCommitted.slice(0, 8).map(r => ({ หน่วยงาน: r.dept, รายการ: r.project, วงเงิน: r.allocated }))
        })
      };
    }
    return {
      สถานศึกษา: store.settings.orgName,
      ณปีพศ: a.asOf,
      จำนวนชิ้น: a.items,
      จำนวนรายการ: a.rows.length,
      มูลค่าได้มา_บาท: a.totalCost,
      มูลค่าสุทธิตามบัญชี_บาท: Math.round(a.totalNbv),
      พร้อมใช้งาน_ร้อยละ: Number(pct(a.goodQty, a.items).toFixed(1)),
      ครบอายุใช้งาน_รายการ: a.eol.length,
      ครบอายุใช้งาน_มูลค่า: a.eolValue,
      แยกตามประเภท: a.byType.map(t => ({ ประเภท: t.name, มูลค่า: t.total, ชิ้น: t.qty })),
      แยกตามสภาพ: a.byCondition.map(c => ({ สภาพ: c.name, ชิ้น: c.qty })),
      รายการควรทดแทน: a.replace.slice(0, 10).map(r => ({ รายการ: r.name, หน่วยงาน: r.dept, ปีที่ได้มา: r.acquiredYear, สภาพ: r.condition, มูลค่า: r.total }))
    };
  }

  window.bgtGenerateAiSummary = async function () {
    const type = ui.tab;
    const data = compactSummary(type);
    if (!data) return;
    const btn = document.getElementById('bgtAiBtn');
    btn.disabled = true;
    const original = btn.innerHTML;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>กำลังเขียนบทสรุป...';

    const topic = type === 'budget' ? 'ผลการใช้จ่ายงบประมาณที่ได้รับจัดสรร' : 'สถานะพัสดุและครุภัณฑ์ของราชการ';
    const payload = {
      systemInstruction: {
        parts: [{
          text: `คุณคือที่ปรึกษาด้านการบริหารงบประมาณและพัสดุภาครัฐของสถานศึกษาอาชีวศึกษา
เขียนบทสรุปสำหรับผู้บริหาร (Executive Summary) เรื่อง${topic} เป็นภาษาไทยแบบทางการ กระชับ อ่านเข้าใจใน 1 นาที
โครงสร้าง 3 ย่อหน้า: (1) ภาพรวมพร้อมตัวเลขสำคัญ (2) ประเด็นที่ต้องเร่งรัดหรือความเสี่ยง ระบุชื่อหน่วยงาน/รายการ (3) ข้อเสนอแนะเชิงปฏิบัติ 2-3 ข้อ
ใช้เฉพาะตัวเลขจากข้อมูลที่ให้เท่านั้น ห้ามแต่งตัวเลขเพิ่ม เขียนจำนวนเงินเป็น "ล้านบาท" เมื่อเกิน 1 ล้าน ความยาวไม่เกิน 220 คำ ไม่ใช้ markdown`
        }]
      },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(data) }] }],
      generationConfig: { temperature: 0.3 }
    };

    try {
      const res = await fetchGeminiWithBackoff(payload);
      const text = res?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
      if (!text) throw new Error('ไม่ได้รับข้อความจากโมเดล');
      ui.aiSummary[type] = text;
      renderBudgetModule();
      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Gemini AI เขียนบทสรุปผู้บริหารแล้ว', showConfirmButton: false, timer: 2500 });
    } catch (err) {
      Swal.fire({
        icon: 'info',
        title: 'ใช้บทสรุปอัตโนมัติจากข้อมูลแทน',
        html: `เรียก Gemini AI ไม่สำเร็จ (${escapeHtml(err.message)})<br><span class="small text-muted">ตรวจสอบ API Key ในหน้า "ตั้งค่า & เชื่อมต่อ" และการเชื่อมต่ออินเทอร์เน็ต</span>`
      });
    } finally {
      btn.disabled = false;
      btn.innerHTML = original;
    }
  };

  // ---------------------------------------------------------------
  // Import: read source → auto-map columns → preview → import
  // ---------------------------------------------------------------
  function importModal() {
    return bootstrap.Modal.getOrCreateInstance(document.getElementById('bgtImportModal'));
  }

  window.bgtOpenImport = function () {
    document.getElementById('bgtImpType').value = ui.tab;
    const sel = document.getElementById('bgtImpExisting');
    sel.innerHTML = '<option value="">— ไม่ใช้ —</option>' + Object.keys(datasets).map(k =>
      `<option value="${escapeHtml(k)}">${escapeHtml(datasets[k].name)} (${Math.max(0, datasets[k].rows.length - 1)} แถว)</option>`).join('');
    document.getElementById('bgtImpFile').value = '';
    document.getElementById('bgtImpPaste').value = '';
    document.getElementById('bgtImpName').value = '';
    window.bgtResetMapping();
    importModal().show();
  };

  window.bgtResetMapping = function () {
    ui.pendingImport = null;
    document.getElementById('bgtMappingArea').classList.add('d-none');
    document.getElementById('bgtMappingArea').innerHTML = '';
    document.getElementById('bgtImpConfirm').disabled = true;
  };

  function readFileText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => resolve(String(e.target.result).replace(/^\uFEFF/, ''));
      reader.onerror = () => reject(new Error('อ่านไฟล์ไม่สำเร็จ'));
      reader.readAsText(file, 'UTF-8');
    });
  }

  // SheetJS is ~900 KB, so it is loaded only when an Excel file is imported (cached by the service worker)
  let xlsxLoading = null;
  function ensureXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (!xlsxLoading) {
      xlsxLoading = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'vendor/xlsx/xlsx.full.min.js';
        s.onload = () => resolve(window.XLSX);
        s.onerror = () => {
          xlsxLoading = null;
          reject(new Error('โหลดตัวอ่านไฟล์ Excel ไม่สำเร็จ'));
        };
        document.head.appendChild(s);
      });
    }
    return xlsxLoading;
  }

  function sheetRows(wb, sheetName) {
    return XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '', raw: true })
      .filter(r => r.some(c => String(c).trim() !== ''));
  }

  async function readWorkbook(file) {
    const XL = await ensureXlsx();
    const buf = await file.arrayBuffer();
    return XL.read(buf, { type: 'array', cellDates: true });
  }

  const isExcel = file => /\.(xlsx|xlsm|xls)$/i.test(file.name);

  window.bgtSelectSheet = function (sheetName) {
    const p = ui.pendingImport;
    if (!p || !p.workbook) return;
    prepareImport(p.type, sheetRows(p.workbook, sheetName), p.sourceName, p.workbook, sheetName);
  };

  function prepareImport(type, rows, sourceName, workbook, sheetName) {
    if (!rows || rows.length < 2) {
      Swal.fire('ไม่พบข้อมูล', 'ชีตหรือไฟล์นี้ไม่มีข้อมูลเพียงพอ (ต้องมีหัวตารางและข้อมูลอย่างน้อย 1 แถว)', 'warning');
      return;
    }
    // 1) Government-style budget report with group rows → import directly, no mapping needed
    const structured = parseStructuredBudget(rows);
    if (structured) {
      document.getElementById('bgtImpType').value = 'budget';
      ui.pendingImport = { type: 'budget', structured, records: structured.records, sourceName, workbook, sheetName };
      if (!document.getElementById('bgtImpName').value.trim()) {
        document.getElementById('bgtImpName').value = structured.title || sourceName;
      }
      renderStructuredPreview();
      return;
    }
    // 2) Plain table → detect the header row, then map columns
    const table = normalizeTable(rows);
    const headers = table[0].map(h => String(h));
    ui.pendingImport = { type, rows: table, headers, map: autoMap(headers, type), sourceName, workbook, sheetName };
    if (!document.getElementById('bgtImpName').value.trim()) {
      document.getElementById('bgtImpName').value = sourceName;
    }
    renderMapping();
  }

  function sheetPicker(p) {
    if (!p.workbook || p.workbook.SheetNames.length < 2) return '';
    return `
      <div class="mb-3 d-flex flex-wrap align-items-center gap-2">
        <label class="small fw-semibold" for="bgtSheetSel"><i class="bi bi-file-earmark-excel text-success me-1"></i>เลือกชีต:</label>
        <select id="bgtSheetSel" class="form-select form-select-sm rounded-3 w-auto" onchange="bgtSelectSheet(this.value)">
          ${p.workbook.SheetNames.map(n => `<option value="${escapeHtml(n)}" ${n === p.sheetName ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('')}
        </select>
      </div>`;
  }

  function renderStructuredPreview() {
    const p = ui.pendingImport;
    const st = p.structured;
    const area = document.getElementById('bgtMappingArea');
    const recs = st.records;
    const alloc = sum(recs, r => r.allocated);
    const disb = sum(recs, r => r.disbursedTotal);
    const subs = [...groupBy(recs, r => r.subCategory || r.category).entries()];
    area.innerHTML = `
      ${sheetPicker(p)}
      <div class="alert alert-success small d-flex gap-2 align-items-start">
        <i class="bi bi-magic fs-5"></i>
        <div>
          <div class="fw-semibold">ตรวจพบรูปแบบรายงานงบประมาณแบบแบ่งหมวด — นำเข้าได้ทันทีโดยไม่ต้องจับคู่คอลัมน์</div>
          <div>${escapeHtml(st.title || p.sourceName)} • ปีงบประมาณ ${st.fy} • ${formatNumber(recs.length)} รายการ${st.detailCount ? ` (+ รายละเอียดย่อย ${st.detailCount} บรรทัด ไม่นับซ้ำ)` : ''}</div>
        </div>
      </div>
      <div class="row g-2 mb-3">
        <div class="col-sm-4"><div class="p-2 px-3 rounded-3 bg-light border small"><div class="text-muted">วงเงินรวม</div><div class="fw-bold">${formatNumber(alloc)} บาท</div></div></div>
        <div class="col-sm-4"><div class="p-2 px-3 rounded-3 bg-light border small"><div class="text-muted">เบิกจ่ายรวม</div><div class="fw-bold">${formatNumber(disb)} บาท (${fmtPct(pct(disb, alloc))}%)</div></div></div>
        <div class="col-sm-4"><div class="p-2 px-3 rounded-3 bg-light border small"><div class="text-muted">หมวด</div><div class="fw-bold">${subs.map(([k, v]) => `${escapeHtml(k)} (${v.length})`).join(', ')}</div></div></div>
      </div>
      ${st.checks.map(c => `<div class="small mb-1"><i class="bi ${c.ok ? 'bi-check-circle-fill text-success' : 'bi-x-circle-fill text-danger'} me-2"></i>${escapeHtml(c.text)}</div>`).join('')}
      <div class="small fw-semibold mt-3 mb-1">ตัวอย่างรายการ (5 แถวแรก)</div>
      <div class="table-responsive border rounded-3">
        <table class="table table-sm small mb-0">
          <thead class="table-light"><tr><th>ที่</th><th>รายการ</th><th>หมวด</th><th class="text-end">ประมาณการ</th><th class="text-end">เบิกจ่าย</th><th>หมายเหตุ</th></tr></thead>
          <tbody>${recs.slice(0, 5).map(r => `<tr><td>${escapeHtml(r.code)}</td><td>${escapeHtml(r.project)}</td><td>${escapeHtml(r.subCategory || r.category)}</td><td class="text-end">${formatNumber(r.allocated)}</td><td class="text-end">${formatNumber(r.disbursedTotal)}</td><td>${escapeHtml(r.status || '-')}</td></tr>`).join('')}</tbody>
        </table>
      </div>`;
    area.classList.remove('d-none');
    document.getElementById('bgtImpConfirm').disabled = false;
  }

  window.bgtReadSource = async function () {
    const type = document.getElementById('bgtImpType').value;
    const file = document.getElementById('bgtImpFile').files[0];
    const pasted = document.getElementById('bgtImpPaste').value.trim();
    const existingKey = document.getElementById('bgtImpExisting').value;

    let rows = null;
    let sourceName = '';
    try {
      if (file && isExcel(file)) {
        const wb = await readWorkbook(file);
        const first = wb.SheetNames.find(n => sheetRows(wb, n).length >= 2) || wb.SheetNames[0];
        prepareImport(type, sheetRows(wb, first), file.name.replace(/\.(xlsx|xlsm|xls)$/i, ''), wb, first);
        return;
      } else if (file) {
        rows = parseDelimitedText(await readFileText(file), ',');
        sourceName = file.name.replace(/\.csv$/i, '');
      } else if (pasted) {
        rows = parseDelimitedText(pasted, pasted.includes('\t') ? '\t' : ',');
        sourceName = 'ข้อมูลที่วาง';
      } else if (existingKey && datasets[existingKey]) {
        rows = datasets[existingKey].rows.map(r => r.slice());
        sourceName = datasets[existingKey].name;
      }
    } catch (err) {
      Swal.fire('อ่านข้อมูลไม่สำเร็จ', escapeHtml(err.message), 'error');
      return;
    }

    if (!rows || rows.length < 2) {
      Swal.fire('ยังไม่มีข้อมูล', 'เลือกไฟล์ Excel / CSV วางข้อมูล หรือเลือกชุดข้อมูลในระบบ (ต้องมีหัวตารางและข้อมูลอย่างน้อย 1 แถว)', 'warning');
      return;
    }
    prepareImport(type, rows, sourceName, null, null);
  };

  window.bgtRemap = function (key, value) {
    if (!ui.pendingImport) return;
    if (value === '') delete ui.pendingImport.map[key];
    else ui.pendingImport.map[key] = parseInt(value, 10);
    renderMapping();
  };

  function renderMapping() {
    const p = ui.pendingImport;
    const def = FIELD_DEFS[p.type];
    const area = document.getElementById('bgtMappingArea');
    const missing = def.fields.filter(f => f.req && p.map[f.key] === undefined);
    const records = missing.length ? [] : (p.type === 'budget' ? toBudgetRecords(p.rows, p.map) : toAssetRecords(p.rows, p.map));

    const fieldRows = def.fields.map(f => `
      <div class="col-md-6 col-xl-4">
        <label class="form-label small mb-1 ${f.req ? 'fw-semibold' : ''}">${f.label}${f.req ? ' <span class="text-danger">*</span>' : ''}</label>
        <select class="form-select form-select-sm rounded-3 ${f.req && p.map[f.key] === undefined ? 'is-invalid' : (p.map[f.key] !== undefined ? 'border-success' : '')}" onchange="bgtRemap('${f.key}', this.value)">
          <option value="">— ไม่มีคอลัมน์นี้ —</option>
          ${p.headers.map((h, i) => `<option value="${i}" ${p.map[f.key] === i ? 'selected' : ''}>${escapeHtml(h || `คอลัมน์ ${i + 1}`)}</option>`).join('')}
        </select>
      </div>`).join('');

    const previewCols = p.type === 'budget'
      ? [['dept', 'หน่วยงาน'], ['project', 'รายการ'], ['category', 'หมวดงบ'], ['source', 'แหล่งเงิน'], ['allocated', 'จัดสรร'], ['committed', 'ผูกพัน'], ['_disb', 'เบิกจ่าย']]
      : [['code', 'รหัส'], ['name', 'รายการ'], ['type', 'ประเภท'], ['dept', 'หน่วยงาน'], ['acquiredYear', 'ปีที่ได้มา'], ['cost', 'ราคา'], ['qty', 'จำนวน'], ['condition', 'สภาพ']];
    const cellVal = (r, k) => {
      if (k === '_disb') return formatNumber(r.q.some(v => v !== null) ? r.q.reduce((a, v) => a + (v || 0), 0) : (r.disbursedTotal || 0));
      const v = r[k];
      return typeof v === 'number' ? formatNumber(v) : escapeHtml(v ?? '-');
    };

    const mappedCount = Object.keys(p.map).length;
    area.innerHTML = `
      ${sheetPicker(p)}
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <h6 class="fw-bold mb-0"><i class="bi bi-diagram-3 me-2 text-primary"></i>จับคู่คอลัมน์ (${TYPE_LABEL[p.type]})</h6>
        <span class="badge bg-success-subtle text-success-emphasis">จับคู่อัตโนมัติได้ ${mappedCount} จาก ${def.fields.length} ช่อง</span>
      </div>
      <div class="small text-muted mb-3">ตรวจสอบว่าแต่ละช่องตรงกับคอลัมน์ในไฟล์ของคุณ แก้ไขได้จากรายการเลือก (ช่องที่มี <span class="text-danger">*</span> จำเป็นต้องมี)
        ${p.type === 'budget' ? '<br>ถ้ามีคอลัมน์เบิกจ่ายรายไตรมาส ระบบจะใช้ทำกราฟแนวโน้มเทียบเป้าหมาย ถ้าไม่มีจะใช้ยอด "เบิกจ่ายแล้ว (รวม)"' : '<br>ปีที่ได้มารองรับ พ.ศ. / ค.ศ. / วันที่ เช่น 15/03/2562 ระบบแปลงเป็น พ.ศ. ให้อัตโนมัติ'}
      </div>
      <div class="row g-2 mb-3">${fieldRows}</div>
      ${missing.length
        ? `<div class="alert alert-danger small py-2 mb-0"><i class="bi bi-x-circle me-1"></i>ยังไม่ได้เลือกคอลัมน์: ${missing.map(f => f.label).join(', ')}</div>`
        : `<div class="small fw-semibold mb-1">ตัวอย่างข้อมูลหลังแปลง (5 แถวแรกจาก ${formatNumber(records.length)} แถว)</div>
           <div class="table-responsive border rounded-3">
             <table class="table table-sm small mb-0">
               <thead class="table-light"><tr>${previewCols.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead>
               <tbody>${records.slice(0, 5).map(r => `<tr>${previewCols.map(c => `<td>${cellVal(r, c[0])}</td>`).join('')}</tr>`).join('')}</tbody>
             </table>
           </div>`}
    `;
    area.classList.remove('d-none');
    p.records = records;
    document.getElementById('bgtImpConfirm').disabled = !!missing.length || !records.length;
  }

  window.bgtConfirmImport = function () {
    const p = ui.pendingImport;
    if (!p || !p.records || !p.records.length) return;
    const mode = document.querySelector('input[name="bgtImpMode"]:checked').value;
    const importedBy = document.getElementById('bgtImpBy').value.trim() || 'ไม่ระบุ';
    const name = document.getElementById('bgtImpName').value.trim() || p.sourceName;
    const target = store[p.type];

    target.records = (mode === 'append' && !target.meta.sample) ? target.records.concat(p.records) : p.records;
    target.meta = {
      name,
      importedBy,
      importedAt: new Date().toISOString(),
      sample: false,
      checks: p.structured && mode !== 'append' ? p.structured.checks : []
    };
    saveStore();

    ui.tab = p.type;
    ui.filters.budget = { fy: null, dept: 'all', source: 'all', quarter: 'auto' };
    ui.filters.assets = { dept: 'all', source: 'all', type: 'all' };
    ui.aiSummary[p.type] = null;
    importModal().hide();
    renderBudgetModule();
    Swal.fire('นำเข้าสำเร็จ!', `นำเข้า "${escapeHtml(name)}" จำนวน ${formatNumber(p.records.length)} รายการ<br><span class="small text-muted">หน่วยงานที่นำเข้า: ${escapeHtml(importedBy)}</span>`, 'success');
  };

  window.bgtDownloadTemplate = function (type) {
    const rows = type === 'budget'
      ? [
        ['ปีงบประมาณ', 'หน่วยงาน', 'โครงการ/รายการ', 'หมวดงบ', 'แหล่งเงิน', 'วิธีจัดซื้อจัดจ้าง', 'งบจัดสรร (บาท)', 'ก่อหนี้ผูกพัน PO/สัญญา (บาท)', 'เบิกจ่ายไตรมาส 1', 'เบิกจ่ายไตรมาส 2', 'เบิกจ่ายไตรมาส 3', 'เบิกจ่ายไตรมาส 4'],
        ...SAMPLE_BUDGET_ROWS.slice(1, 4)
      ]
      : SAMPLE_ASSET_ROWS.slice(0, 4);
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = type === 'budget' ? 'แม่แบบ_งบประมาณ.csv' : 'แม่แบบ_ทะเบียนครุภัณฑ์.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // ---------------------------------------------------------------
  // Report settings
  // ---------------------------------------------------------------
  window.bgtOpenSettings = function () {
    const s = store.settings;
    document.getElementById('bgtSetOrg').value = s.orgName;
    document.getElementById('bgtSetParent').value = s.orgParent;
    document.getElementById('bgtSetReporter').value = s.reporter;
    [0, 1, 2, 3].forEach(i => {
      document.getElementById(`bgtSetT${i + 1}`).value = s.targets[i];
      document.getElementById(`bgtSetI${i + 1}`).value = s.investTargets[i];
    });
    document.getElementById('bgtSetMargin').value = s.margin;
    document.getElementById('bgtSetSalvage').value = s.salvage;
    document.getElementById('bgtSetLife').value = s.defaultLife;
    bootstrap.Modal.getOrCreateInstance(document.getElementById('bgtSettingsModal')).show();
  };

  window.bgtSaveSettings = function (e) {
    e.preventDefault();
    const num = (id, fallback) => {
      const v = parseFloat(document.getElementById(id).value);
      return isNaN(v) ? fallback : v;
    };
    const s = store.settings;
    store.settings = {
      orgName: document.getElementById('bgtSetOrg').value.trim() || DEFAULT_SETTINGS.orgName,
      orgParent: document.getElementById('bgtSetParent').value.trim(),
      reporter: document.getElementById('bgtSetReporter').value.trim(),
      targets: [1, 2, 3, 4].map(i => num(`bgtSetT${i}`, s.targets[i - 1])),
      investTargets: [1, 2, 3, 4].map(i => num(`bgtSetI${i}`, s.investTargets[i - 1])),
      margin: num('bgtSetMargin', s.margin),
      salvage: num('bgtSetSalvage', s.salvage),
      defaultLife: Math.max(1, num('bgtSetLife', s.defaultLife))
    };
    saveStore();
    ui.aiSummary = { budget: null, assets: null };
    bootstrap.Modal.getOrCreateInstance(document.getElementById('bgtSettingsModal')).hide();
    renderBudgetModule();
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'บันทึกการตั้งค่ารายงานแล้ว', showConfirmButton: false, timer: 2000 });
  };

  window.bgtResetSample = function () {
    Swal.fire({
      title: 'คืนค่าข้อมูลตัวอย่าง?',
      text: 'ข้อมูลงบประมาณและทะเบียนพัสดุที่นำเข้าไว้จะถูกแทนที่ด้วยข้อมูลตัวอย่าง (การตั้งค่ารายงานยังคงเดิม)',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'คืนค่าข้อมูลตัวอย่าง',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#dc2626'
    }).then(res => {
      if (!res.isConfirmed) return;
      store = buildSampleStore(store.settings);
      saveStore();
      ui.aiSummary = { budget: null, assets: null };
      ui.filters.budget = { fy: null, dept: 'all', source: 'all', quarter: 'auto' };
      ui.filters.assets = { dept: 'all', source: 'all', type: 'all' };
      bootstrap.Modal.getOrCreateInstance(document.getElementById('bgtSettingsModal')).hide();
      renderBudgetModule();
    });
  };

  // Re-draw charts at print size so the printed report is not cut off
  window.addEventListener('beforeprint', () => charts.forEach(c => c.resize()));
  window.addEventListener('afterprint', () => charts.forEach(c => c.resize()));
})();
