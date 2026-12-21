# 🎓 Dashboard Editor - Step-by-Step Tutorial

สอนการใช้งาน **Dashboard Editor** ทั้งหมด พร้อมตัวอย่างและเทคนิค

---

## 📚 Table of Contents

1. [ติดตั้ง & เปิดใช้งาน](#1-ติดตั้ง--เปิดใช้งาน)
2. [แก้ไขหัวข้อ (Title)](#2-แก้ไขหัวข้อ-title)
3. [แก้ไขโลโก้ (Logo)](#3-แก้ไขโลโก้-logo)
4. [ตัวอย่างเคส](#4-ตัวอย่างเคส)
5. [ทำเคล็ด](#5-ทำเคล็ด)
6. [แก้ปัญหา](#6-แก้ปัญหา)

---

## 1. ติดตั้ง & เปิดใช้งาน

### ✅ ตรวจสอบ:

```
1. เปิด Dashboard (URL: /index.html)
2. โลโก้ที่มุมซ้ายบน ด้านบน
3. หัวข้อ "AI Data Analyst"
```

### ✨ Features มี:

- ✅ ปุ่มแก้ไขที่หัวข้อ (✏️)
- ✅ ปุ่มแก้ไขที่โลโก้ (✏️)
- ✅ Modal dialog สวยๆ
- ✅ Color picker
- ✅ Icon selector

---

## 2. แก้ไขหัวข้อ (Title)

### 📝 ขั้นตอนที่ 1: เปิดหน้า Dashboard

```
1. ไปที่ http://localhost:3000  (หรือ URL ของ project)
2. เห็นหัวข้อ: "AI Data Analyst"
3. พร้อมแก้ไข
```

### ✏️ ขั้นตอนที่ 2: Hover บนหัวข้อ

```
1. นำเมาส์ไปที่หัวข้อ
2. รอ 0.3 วินาที
3. ปุ่มดินสอ (✏️) ปรากฏ
4. Click ปุ่มดินสอ
```

### 📋 ขั้นตอนที่ 3: Modal Opens

```
╔═══════════════════════════════════╗
║ ✏️ แก้ไขหัวข้อ Dashboard          ║
╠═══════════════════════════════════╣
║                                   ║
║ 📝 หัวข้อหลัก (Main Title)       ║
║ [┌───────────────────────────┐]   ║
║ │ AI Data Analyst            │   ║
║ └───────────────────────────┘    ║
║ ⚠️ 50 ตัวอักษร                    ║
║                                   ║
║ 📝 หัวข้อรอง (Subtitle)         ║
║ [┌───────────────────────────┐]   ║
║ │ System 29 • Gemini API     │   ║
║ └───────────────────────────┘    ║
║ ⚠️ 100 ตัวอักษร                   ║
║                                   ║
║ 👁️ ตัวอย่าง:                     ║
║ ┌─────────────────────────────┐   ║
║ │ AI Data Analyst             │   ║
║ │ System 29 • Gemini API      │   ║
║ └─────────────────────────────┘   ║
║                                   ║
╠═══════════════════════════════════╣
║ [ยกเลิก] [รีเซ็ต] [บันทึก]       ║
╚═══════════════════════════════════╝
```

### ✍️ ขั้นตอนที่ 4: แก้ไขข้อความ

```
ทำให้:
1. Clear ข้อความเดิม (Ctrl+A, Delete)
2. Type หัวข้อใหม่
3. ดูตัวอย่างด้านล่างเปลี่ยนทันที
```

### 📌 ตัวอย่าง:

**Default :** 
```
AI Data Analyst
System 29 • Gemini API
```

**ใส่:**
```
AI Data Analyst
วิเคราะห์ Google Sheets & CSV พร้อม Insights
```

**ตัวอย่าง:**
```
┌──────────────────────────────────┐
│ AI Data Analyst                  │
│ วิเคราะห์ Google Sheets & CSV    │
│ พร้อม Insights                   │
└──────────────────────────────────┘
```

### 💾 ขั้นตอนที่ 5: บันทึก

```
1. ตรวจดูตัวอย่าง ✅
2. Click "บันทึก" (เขียว)
3. Modal ปิด
4. Dashboard update ทันที
5. ตั้งค่าบันทึก (localStorage)
```

### 🔄 ขั้นตอนที่ 6: ตรวจสอบ

```
1. รีเฟรชหน้า (F5)
2. หัวข้อเดิมยังอยู่ ✅
3. บันทึก persistent ✅
```

---

## 3. แก้ไขโลโก้ (Logo)

### 🎨 ขั้นตอนที่ 1: Hover บนโลโก้

```
1. โลโก้ที่มุมซ้ายบน (สีน้ำเงิน)
2. นำเมาส์ไปที่โลโก้
3. ปุ่มดินสอ (✏️) ปรากฏ
4. Click ปุ่ม
```

### 📋 ขั้นตอนที่ 2: Modal Opens

```
╔═══════════════════════════════════╗
║ 🎨 แก้ไขโลโก้ Dashboard          ║
╠═══════════════════════════════════╣
║                                   ║
║ 📊 ไอคอนโลโก้                    ║
║ [▼ Bar Chart ◄─ ปัจจุบัน]        ║
║                                   ║
║ 🎨 สีโลโก้                        ║
║ [█ #2563eb] [Bar Chart]          ║
║                                   ║
║ สีที่แนะนำ:                       ║
║ [████] [████] [████] [████]       ║
║ [████] [████]                     ║
║                                   ║
║ 👁️ ตัวอย่าง:                     ║
║      ┌─────┐                       ║
║      │  📊 │                       ║
║      └─────┘                       ║
║   (Blue Gradient)                 ║
║                                   ║
╠═══════════════════════════════════╣
║ [ยกเลิก] [รีเซ็ต] [บันทึก]       ║
╚═══════════════════════════════════╝
```

### 🎯 ขั้นตอนที่ 3: เลือกไอคอน

```
1. Click Dropdown "ไอคอนโลโก้"
2. เลือกจากรายการ:

   📊 Data & Analytics
   ├─ Bar Chart (ปัจจุบัน)
   ├─ Graph Up
   ├─ Pie Chart
   ├─ Table
   └─ Database

   🏢 Building & Organization
   ├─ Building
   ├─ Bank
   └─ Spreadsheet

   🎯 General
   ├─ Gear
   ├─ Lightning
   ├─ Star
   └─ Heart

   🔧 Tools
   ├─ Wrench
   ├─ Tools
   └─ CPU

3. ไอคอนใหม่ปรากฏในตัวอย่าง
```

### 🎨 ขั้นตอนที่ 4: เลือกสี

#### ตัวเลือกที่ 1: Presets (ง่าย)
```
1. Click Color Preset
2. เลือกจาก 6 สี:

   🔵 Blue (#2563eb)      ← Professional
   🟣 Purple (#7c3aed)    ← Creative
   🟥 Pink (#db2777)      ← Modern
   🟠 Orange (#ea580c)    ← Energetic
   🟢 Green (#16a34a)     ← Growth
   🔵 Teal (#2dd4bf)      ← Tech

3. ตัวอย่าง update ทันที
```

#### ตัวเลือกที่ 2: Color Picker (Custom)
```
1. Click Color Input
2. Browser's color picker เปิด
3. เลือกสีที่ต้องการ
4. ตัวอย่าง update ทันที
```

#### ตัวเลือกที่ 3: Hex Code
```
1. ใส่ Hex code: #RRGGBB
2. ตัวอย่าง: #ff6b35
3. Enter หรือ Tab
4. ตัวอย่าง update
```

### 💾 ขั้นตอนที่ 5: บันทึก

```
1. ตรวจดูตัวอย่าง (Icon + Color)
2. Click "บันทึก"
3. Modal ปิด
4. โลโก้ update ทันที
5. ตั้งค่าบันทึก (localStorage)
```

---

## 4. ตัวอย่างเคส

### 🏢 Case 1: Organization Branding

**Before:**
```
┌──────────────────────────┐
│ 📊 AI Data Analyst       │
│ System 29 • Gemini API   │
└──────────────────────────┘
```

**ทำ:**
1. Click ✏️ บน Title → แก้ไข:
   ```
   บริษัท ABC จำกัด
   ระบบวิเคราะห์ข้อมูล
   ```
2. Click ✏️ บน Logo → เลือก:
   - Icon: 🏢 Building
   - Color: 🟢 Green

**After:**
```
┌──────────────────────────┐
│ 🏢 บริษัท ABC จำกัด     │
│ ระบบวิเคราะห์ข้อมูล     │
└──────────────────────────┘
   (Green Building Logo)
```

---

### 📊 Case 2: Sales Dashboard

**Before:**
```
┌──────────────────────────┐
│ 📊 AI Data Analyst       │
│ System 29 • Gemini API   │
└──────────────────────────┘
```

**ทำ:**
1. Title → "Sales Analytics"
2. Logo → 📈 Graph Up + 🟠 Orange

**After:**
```
┌──────────────────────────┐
│ 📈 Sales Analytics       │
│ Real-time Sales Data     │
└──────────────────────────┘
   (Orange Graph Logo)
```

---

### 🏥 Case 3: Medical/HR Dashboard

**Before:**
```
┌──────────────────────────┐
│ 📊 AI Data Analyst       │
│ System 29 • Gemini API   │
└──────────────────────────┘
```

**ทำ:**
1. Title → "HR Analytics Dashboard"
2. Logo → 👥 (ถ้ามี) หรือ ⚙️ Gear + 🟣 Purple

**After:**
```
┌──────────────────────────┐
│ ⚙️  HR Analytics         │
│ Employee Data Analysis   │
└──────────────────────────┘
   (Purple Gear Logo)
```

---

## 5. ทำเคล็ด

### 💡 Tip 1: Preview ก่อนบันทึก

```
✅ GOOD:
1. แก้ไขข้อความ
2. ดูตัวอย่าง
3. ตรวจสอบ
4. บันทึก

❌ BAD:
1. แก้ไขอย่างรวดเร็ว
2. บันทึกทันที
3. ไม่ดูตัวอย่าง
```

### 💡 Tip 2: Naming Convention

```
✅ ดีๆ:
- "Sales Analytics"
- "วิเคราะห์ยอดขาย 2026"
- "HR Employee Dashboard"

❌ ไม่ดี:
- "aaaa"
- "test123"
- "12345"
```

### 💡 Tip 3: สี + ไอคอนเข้ากัน

```
📊 Bar Chart + 🔵 Blue = Professional
📈 Graph Up + 🟠 Orange = Growth/Sales
⚙️ Gear + 🟣 Purple = Technical
🏢 Building + 🟢 Green = Organization
⚡ Lightning + 🟣 Purple = Energy/Speed
```

### 💡 Tip 4: Use Reset ถ้าต้องการ

```
1. Click "รีเซ็ต"
2. Confirm
3. กลับไป default ทันที
4. ไม่ต้องแก้ไขทีละอัน
```

### 💡 Tip 5: ไม่ต้องกลัว

```
✅ ไม่มีการสูญเสีย
✅ บันทึก local (localStorage)
✅ รีเซ็ตได้ทุกเวลา
✅ ไม่มี limit
✅ ทดลองได้เยอะๆ
```

---

## 6. แก้ปัญหา

### ❌ Problem 1: ปุ่มแก้ไขไม่เห็น

**วิธี:**
```
1. ตรวจสอบว่า hover ถูก
   - Hover ระยะนาน > 0.3 วินาที
   - นำเมาส์ไปที่องค์ประกอบ

2. ตรวจสอบว่า CSS โหลด
   - F12 → Network
   - ค้นหา dashboard-editor.css
   - ต้องมี status 200

3. รีเฟรชหน้า (Ctrl+F5)

4. Clear cache:
   - DevTools → Application
   - Clear Storage
   - Reload
```

---

### ❌ Problem 2: Modal ไม่เปิด

**วิธี:**
```
1. ตรวจสอบ Bootstrap
   - เปิด DevTools → Console
   - ค้นหา error message
   - ต้อง BS 5+

2. ตรวจสอบ JS:
   - เปิด DevTools → Console
   - typeof DashboardEditor === 'object'
   - ต้อง return true

3. Click ปุ่มอีกครั้ง

4. รีเฟรชหน้า
```

---

### ❌ Problem 3: บันทึกแล้วไม่เก็บ

**วิธี:**
```
1. ตรวจสอบ localStorage:
   - DevTools → Application
   - localStorage
   - ค้นหา dashboard_editor_settings_v1
   - ต้องมี value

2. ตรวจสอบ quota:
   - localStorage เต็ม?
   - Clear cache / other data

3. ตรวจสอบ browser:
   - ใช้ private/incognito window?
   - localStorage disabled?

4. ลอง browser อื่น
```

---

### ❌ Problem 4: ไอคอนไม่เปลี่ยน

**วิธี:**
```
1. ตรวจสอบ Bootstrap Icons:
   - DevTools → Network
   - ค้นหา bootstrap-icons.min.css
   - ต้อง status 200

2. ตรวจสอบ icon class:
   - Dropdown ต้องมี bi- prefix
   - ตัวอย่าง: bi-bar-chart-line-fill

3. รีเฟรชหน้า

4. Clear cache & reload
```

---

### ❌ Problem 5: สีไม่เปลี่ยน

**วิธี:**
```
1. ตรวจสอบ hex format:
   - Format: #RRGGBB
   - ตัวอย่าง: #2563eb
   - ต้อง 6 ตัวอักษร

2. ตรวจสอบ picker:
   - Browser color picker ถูก?
   - Hex input format ถูก?

3. ลอง preset color ก่อน

4. รีเฟรชหน้า
```

---

## 🎓 Quick Start

### 5-Minute Setup:

```
1️⃣  Hover บนหัวข้อ
2️⃣  Click ✏️
3️⃣  Type: "My Dashboard"
4️⃣  Click "บันทึก"
5️⃣  Hover บนโลโก้
6️⃣  Click ✏️
7️⃣  Select: 📈 Graph Up
8️⃣  Select: 🟣 Purple
9️⃣  Click "บันทึก"
🔟 Done! ✅
```

---

## 🎯 Checklist

```
📝 Edit Title
  ☐ Hover บนหัวข้อ
  ☐ Click ✏️
  ☐ Type หัวข้อใหม่
  ☐ ดูตัวอย่าง
  ☐ Click "บันทึก"

🎨 Edit Logo
  ☐ Hover บนโลโก้
  ☐ Click ✏️
  ☐ เลือกไอคอน
  ☐ เลือกสี
  ☐ ดูตัวอย่าง
  ☐ Click "บันทึก"

✅ Verify
  ☐ Dashboard update ทันที
  ☐ รีเฟรชหน้า
  ☐ ตั้งค่ายังอยู่
```

---

**Happy Customizing! 🎉**

สำหรับข้อมูลเพิ่มเติม ดู: `DASHBOARD_EDITOR_FEATURES.md`

---

**Version**: 1.0.0  
**Last Updated**: 2026-12-21  
**Status**: ✅ Ready
