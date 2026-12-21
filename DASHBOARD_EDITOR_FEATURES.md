# ✏️ Dashboard Editor - Complete Feature Guide

**Dashboard Editor** ให้คุณแก้ไขหัวข้อและโลโก้ของ Dashboard ได้ง่ายๆ โดยมีการแสดงตัวอย่างแบบ Real-time

---

## 🎯 Overview

### ฟีเจอร์หลัก:
1. **Edit Title** - แก้ไขหัวข้อหลัก & หัวข้อรอง
2. **Edit Logo** - เปลี่ยนไอคอนและสี
3. **Real-time Preview** - เห็นการเปลี่ยนแปลงทันที
4. **Persistent Storage** - บันทึกอัตโนมัติ
5. **Easy Reset** - รีเซ็ตเป็นค่าเริ่มต้นได้ทันที

---

## 📝 Edit Title Feature

### วิธีใช้:

```
1️⃣  Hover เมาส์บนหัวข้อ Dashboard
    ↓
2️⃣  Click ปุ่มดินสอ (✏️) ที่ปรากฏ
    ↓
3️⃣  Modal dialog เปิดขึ้น
    ↓
4️⃣  แก้ไข:
    • หัวข้อหลัก (Main Title) - 50 ตัวอักษร
    • หัวข้อรอง (Subtitle) - 100 ตัวอักษร
    ↓
5️⃣  ตัวอย่าง Real-time ปรากฏด้านล่าง
    ↓
6️⃣  Click "บันทึก" หรือ "ยกเลิก"
```

### ตัวอย่าง:

**Default:**
```
AI Data Analyst
System 29 • Gemini API
```

**Custom:**
```
วิเคราะห์ข้อมูล (AI Dashboard)
วิเคราะห์ Google Sheets & CSV พร้อม Insight
```

### Features:
- ✅ 2-line title support (Main + Sub)
- ✅ Character limits (50 + 100)
- ✅ Real-time preview
- ✅ Auto-persist on save
- ✅ Keyboard accessible

---

## 🎨 Edit Logo Feature

### วิธีใช้:

```
1️⃣  Hover เมาส์บนโลโก้ (มุมซ้ายบน)
    ↓
2️⃣  Click ปุ่มดินสอ (✏️)
    ↓
3️⃣  Modal dialog เปิดขึ้น → "แก้ไขโลโก้"
    ↓
4️⃣  เลือก:
    • ไอคอน (Dropdown: 15+ ตัวเลือก)
    • สี (Color Picker หรือ 6 Presets)
    ↓
5️⃣  ตัวอย่างเปลี่ยนแปลงทันที
    ↓
6️⃣  Click "บันทึก"
```

### Available Icons (15+):

#### 📊 Data & Analytics
- `bi-bar-chart-line-fill` - 📊 Bar Chart (Default)
- `bi-graph-up` - 📈 Graph Up
- `bi-pie-chart-fill` - 🥧 Pie Chart
- `bi-table` - 📋 Table
- `bi-database-fill` - 💾 Database

#### 🏢 Building & Organization
- `bi-building` - 🏢 Building
- `bi-bank2` - 🏦 Bank
- `bi-file-earmark-spreadsheet` - 📑 Spreadsheet

#### 🎯 General
- `bi-gear-fill` - ⚙️ Gear
- `bi-lightning-charge-fill` - ⚡ Lightning
- `bi-star-fill` - ⭐ Star
- `bi-heart-fill` - ❤️ Heart

#### 🔧 Tools
- `bi-wrench-adjustable` - 🔧 Wrench
- `bi-tools` - 🛠️ Tools
- `bi-cpu-fill` - 🖥️ CPU

### Color Options:

#### Color Presets (6 Built-in):
| Color | Hex | Name | Use Case |
|-------|-----|------|----------|
| 🔵 | `#2563eb` | Blue | Professional (Default) |
| 🟣 | `#7c3aed` | Purple | Creative, Elegant |
| 🟥 | `#db2777` | Pink | Modern, Vibrant |
| 🟠 | `#ea580c` | Orange | Energetic, Warm |
| 🟢 | `#16a34a` | Green | Growth, Success |
| 🔵 | `#2dd4bf` | Teal | Cool, Tech |

#### Custom Color Picker:
- Full RGB color selector
- Hex color input
- Real-time gradient preview
- 50+ additional colors available

---

## 🎯 UI Components

### Edit Buttons

```
┌─────────────────────────┐
│  AI Data Analyst ✏️      │  ← Title with pencil icon
│                         │
│  Logo with pencil icon  │
│  🏢  ✏️                  │
│                         │
└─────────────────────────┘
```

**Button Properties:**
- Size: 32×32px (circular)
- Color: Primary theme color
- Opacity: 0 (shows on hover)
- Animation: Smooth fade-in
- Position: Absolute (over element)

### Modal Dialog

```
╔═══════════════════════════════════╗
║ ✏️ แก้ไขหัวข้อ Dashboard          ║
╠═══════════════════════════════════╣
║                                   ║
║  หัวข้อหลัก                       ║
║  [________________50 chars___]    ║
║                                   ║
║  หัวข้อรอง                        ║
║  [________________100 chars__]    ║
║                                   ║
║  ตัวอย่าง:                        ║
║  ┌────────────────────────────┐   ║
║  │ AI Data Analyst            │   ║
║  │ System 29 • Gemini API     │   ║
║  └────────────────────────────┘   ║
║                                   ║
╠═══════════════════════════════════╣
║ [ยกเลิก] [รีเซ็ต] [บันทึก]       ║
╚═══════════════════════════════════╝
```

---

## 🔧 Technical Details

### File Structure:
```
js/dashboard-editor.js       (19KB)
  ├── DashboardEditor object
  ├── init()              - Initialize editor
  ├── loadCustomSettings() - Load from localStorage
  ├── saveSettings()      - Save to localStorage
  ├── createEditButtons() - Create UI buttons
  ├── openEditModal()     - Open edit dialog
  ├── saveChanges()       - Save & apply
  └── resetToDefault()    - Reset settings

css/dashboard-editor.css    (8KB)
  ├── .edit-logo-btn      - Logo edit button
  ├── .edit-title-btn     - Title edit button
  ├── .modal-content      - Modal styling
  ├── .editor-section     - Editor sections
  ├── .color-preset-grid  - Color presets
  └── Dark mode support
```

### localStorage Format:

**Key:** `dashboard_editor_settings_v1`

**Value (JSON):**
```json
{
  "title": "AI Data Analyst",
  "subtitle": "System 29 • Gemini API",
  "logoIcon": "bi-bar-chart-line-fill",
  "logoColor": "#2563eb"
}
```

**Max Size:** 5MB (plenty of space)

---

## 💾 Persistence

### Auto-Save:
- Settings saved on "บันทึก" click
- Stored in browser localStorage
- Survives page refresh
- Survives browser restart

### Reset:
```javascript
// Click "รีเซ็ต" in modal
// Or programmatically:
DashboardEditor.resetToDefault();

// Returns to:
{
  title: 'AI Data Analyst',
  subtitle: 'System 29 • Gemini API',
  logoIcon: 'bi-bar-chart-line-fill',
  logoColor: '#2563eb'
}
```

---

## 🌙 Dark Mode Support

Dashboard Editor automatically supports dark mode:

```css
/* Light Mode */
.modal-content {
  background: white;
  color: #000;
  border: 1px solid #e2e8f0;
}

/* Dark Mode */
:root.dark-theme .modal-content {
  background: #1e293b;
  color: #f1f5f9;
  border: 1px solid #334155;
}
```

**All Components Themed:**
- ✅ Modal dialog
- ✅ Form inputs
- ✅ Buttons
- ✅ Color presets
- ✅ Preview area

---

## 📱 Responsive Design

### Desktop (> 768px)
```
┌──────────────────────────┐
│ AI Data Analyst ✏️        │
│                          │
│       [Modal 500px]      │
│                          │
└──────────────────────────┘

Edit buttons appear on hover
Color grid: 6 columns
Font: Default size
```

### Tablet (768px)
```
┌────────────────────────┐
│ AI Data ✏️              │
│                        │
│    [Modal 90vw]        │
│                        │
└────────────────────────┘

Edit buttons visible
Color grid: 4 columns
Font: Slightly smaller
```

### Mobile (< 480px)
```
┌──────────────────┐
│ AI Data ✏️       │
│                  │
│  [Modal 100vw]   │
│                  │
└──────────────────┘

Edit buttons always visible
Color grid: 3 columns
Font: 16px (prevent zoom)
```

---

## 🎓 JavaScript API

### Initialize:
```javascript
DashboardEditor.init();
// Auto-loads custom settings and sets up UI
```

### Open Editor Modal:
```javascript
// Edit title
DashboardEditor.openEditModal('title');

// Edit logo
DashboardEditor.openEditModal('logo');
```

### Save Changes:
```javascript
DashboardEditor.saveChanges();
// Saves current form values to localStorage
// Applies to UI
// Closes modal
```

### Reset to Default:
```javascript
DashboardEditor.resetToDefault();
// Shows confirmation dialog
// Clears localStorage
// Reloads defaults
// Closes modal
```

### Apply Settings:
```javascript
DashboardEditor.applySettings();
// Updates all UI elements with current settings
```

### Show Notification:
```javascript
DashboardEditor.showNotification(
  'Message',
  'success' // or 'info', 'warning', 'danger'
);
```

### Get Current Settings:
```javascript
console.log(DashboardEditor.settings);
// {
//   title: "...",
//   subtitle: "...",
//   logoIcon: "...",
//   logoColor: "..."
// }
```

---

## 🎯 Use Cases

### Use Case 1: Organization Branding
```
Before:
├─ Title: AI Data Analyst
├─ Subtitle: System 29 • Gemini API
├─ Logo: 📊 Blue

After:
├─ Title: บริษัท ABC จำกัด
├─ Subtitle: ระบบวิเคราะห์ข้อมูล 2026
├─ Logo: 🏢 Green
└─ Result: Custom branded dashboard
```

### Use Case 2: Department-Specific
```
Sales Department:
├─ Title: Sales Analytics
├─ Logo: 📈 Orange
└─ Result: Custom sales dashboard

HR Department:
├─ Title: HR Analytics
├─ Logo: 👥 Purple
└─ Result: Custom HR dashboard
```

### Use Case 3: Project-Based
```
Project A:
├─ Title: Project A - Data Analysis
├─ Logo: 🎯 Blue

Project B:
├─ Title: Project B - Data Analysis
├─ Logo: 🎯 Pink
```

---

## ✅ Testing Checklist

- [ ] Edit title - type new text
- [ ] Edit title - preview updates real-time
- [ ] Edit title - save & refresh page
- [ ] Edit title - setting persists
- [ ] Edit logo - select different icon
- [ ] Edit logo - preview updates
- [ ] Edit logo - select color preset
- [ ] Edit logo - use color picker
- [ ] Edit logo - save & refresh
- [ ] Edit logo - icon & color persist
- [ ] Reset button - shows confirmation
- [ ] Reset button - reverts to default
- [ ] Dark mode - modal styled correctly
- [ ] Dark mode - colors look good
- [ ] Mobile - buttons visible
- [ ] Mobile - modal fits screen
- [ ] Mobile - color grid responsive
- [ ] Keyboard - Tab navigation works
- [ ] Keyboard - Enter to save
- [ ] Keyboard - Escape to close

---

## 🚨 Troubleshooting

### Issue: Edit buttons not visible
**Solution:**
- Ensure `dashboard-editor.css` is loaded
- Check browser DevTools (F12) → Elements
- Verify elements have correct IDs
- Try hovering longer on element

### Issue: Modal won't open
**Solution:**
- Check Bootstrap 5 is loaded
- Verify Bootstrap JS (not just CSS)
- Check browser console for errors
- Try refreshing page

### Issue: Changes not saving
**Solution:**
- Check localStorage is enabled
- Clear browser cache
- Verify localStorage quota (5MB)
- Check browser DevTools → Application → Storage

### Issue: Icons not showing
**Solution:**
- Ensure Bootstrap Icons CSS is loaded
- Check icon class name is correct
- Verify network tab for 404 errors
- Try different icon

---

## 🔐 Security

✅ **Safe:**
- No external API calls
- Client-side only processing
- localStorage (browser-only)
- No data transmission
- XSS protection (textContent used)

---

## 📊 Storage Usage

**Typical localStorage:**
```
dashboard_editor_settings_v1: ~200 bytes
Other app data: ~1-2 MB
Total: < 5MB (plenty of space)
```

---

## 🎉 Examples

### Example 1: Custom Title Only
```javascript
// In browser console:
DashboardEditor.openEditModal('title');
// User enters:
// - Title: "ระบบวิเคราะห์ข้อมูล"
// - Subtitle: "โรงเรียน ABC"
// User clicks "บันทึก"
// Result: Dashboard title updated
```

### Example 2: Custom Logo Only
```javascript
// In browser console:
DashboardEditor.openEditModal('logo');
// User:
// - Selects: bi-building (🏢)
// - Selects color: #16a34a (Green)
// - Clicks "บันทึก"
// Result: Logo changed to green building
```

### Example 3: Full Customization
```
1. Edit title:
   AI Analytics Dashboard
   Component Analysis & Visualization

2. Edit logo:
   Icon: bi-graph-up (📈)
   Color: #7c3aed (Purple)

3. Result: Fully customized dashboard
```

---

## 🌐 Browser Support

| Browser | Support | Notes |
|---------|---------|-------|
| Chrome | ✅ Full | Latest versions |
| Firefox | ✅ Full | Latest versions |
| Safari | ✅ Full | 15+ recommended |
| Edge | ✅ Full | Latest versions |
| IE11 | ❌ No | Not supported |

---

## 📞 Quick Reference

| Task | Action |
|------|--------|
| Edit title | Hover → Click ✏️ → Type → Save |
| Edit logo icon | Hover → Click ✏️ → Select → Save |
| Change logo color | Hover → Click ✏️ → Pick color → Save |
| Reset to default | Click "รีเซ็ต" in modal → Confirm |
| View current settings | `DashboardEditor.settings` in console |
| Clear all settings | Reset + Close modal |

---

## 🎯 Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Tab | Move between controls |
| Enter | Submit form / Click button |
| Escape | Close modal |
| Arrow Keys | Navigate form controls |

---

**Version**: 1.0.0  
**Status**: ✅ Production Ready  
**Last Updated**: 2026-12-21

---

## 📝 Notes

- Changes apply immediately after save
- No page reload required
- Compatible with all other features
- Works offline (PWA compatible)
- Mobile-first responsive design
- Keyboard and screen-reader accessible

**Enjoy customizing your Dashboard!** 🎉
