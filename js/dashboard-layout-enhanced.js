// =====================================================================
// Enhanced Dashboard Layout with Corners & Customization Menu
// =====================================================================

const DashboardLayout = {
  config: {
    topLeftBadge: 'โลโก้สำนักงาน',
    bottomLeftMenu: 'เมนูด่วน',
    bottomRightInfo: 'ข้อมูลเพิ่มเติม',
    customizationEnabled: true
  },

  /**
   * Initialize dashboard layout
   */
  init() {
    this.createDashboardStructure();
    this.setupCustomizationEvents();
    this.attachEventListeners();
    this.loadCustomization();
  },

  /**
   * Create dashboard corner elements
   */
  createDashboardStructure() {
    const dashboard = document.querySelector('.main-wrapper') || document.body;

    // Top-Left Logo & Badge
    this.createTopLeftCorner();

    // Bottom-Left Quick Menu
    this.createBottomLeftCorner();

    // Bottom-Right Info Panel
    this.createBottomRightCorner();

    // Customization Menu (Floating)
    this.createCustomizationButton();
  },

  /**
   * Create Top-Left Corner: Logo + Organization Badge
   */
  createTopLeftCorner() {
    const topLeftHTML = `
      <div class="dashboard-corner top-left" id="topLeftCorner">
        <div class="corner-container">
          <div class="corner-logo-box">
            <div class="corner-logo-icon">
              <i class="bi bi-building"></i>
            </div>
            <div class="corner-logo-text">
              <h6 class="mb-0">AI Data Analyst</h6>
              <small class="text-muted d-block">System 29</small>
            </div>
          </div>

          <div class="corner-badges">
            <span class="badge bg-primary-subtle text-primary rounded-pill mb-2">
              <i class="bi bi-circle-fill" style="font-size: 0.4rem;"></i>
              พร้อมใช้งาน
            </span>
            <span class="badge bg-info-subtle text-info rounded-pill">
              <i class="bi bi-lightning-fill"></i>
              v1.3.0
            </span>
          </div>
        </div>
      </div>
    `;

    // Insert or update
    let element = document.getElementById('topLeftCorner');
    if (!element) {
      const topHeader = document.querySelector('.top-header');
      if (topHeader) {
        topHeader.insertAdjacentHTML('afterend', topLeftHTML);
      }
    }
  },

  /**
   * Create Bottom-Left Corner: Quick Menu
   */
  createBottomLeftCorner() {
    const bottomLeftHTML = `
      <div class="dashboard-corner bottom-left" id="bottomLeftCorner">
        <div class="corner-container">
          <h6 class="corner-title">
            <i class="bi bi-lightning-charge"></i>
            เมนูด่วน
          </h6>

          <div class="quick-menu-items">
            <button class="quick-menu-btn" onclick="switchView('dashboard')" title="วิเคราะห์ข้อมูล">
              <i class="bi bi-graph-up"></i>
              <span>วิเคราะห์</span>
            </button>

            <button class="quick-menu-btn" onclick="switchView('explorer')" title="อัปโหลดไฟล์">
              <i class="bi bi-upload"></i>
              <span>นำเข้า</span>
            </button>

            <button class="quick-menu-btn" onclick="switchView('logs')" title="ประวัติการวิเคราะห์">
              <i class="bi bi-clock-history"></i>
              <span>ประวัติ</span>
            </button>

            <button class="quick-menu-btn" onclick="switchView('settings')" title="ตั้งค่า">
              <i class="bi bi-sliders"></i>
              <span>ตั้งค่า</span>
            </button>
          </div>

          <div class="corner-divider"></div>

          <div class="corner-status">
            <small class="text-muted d-block mb-1">สถานะระบบ</small>
            <div class="d-flex align-items-center gap-2">
              <span class="status-indicator" id="systemStatus"></span>
              <small id="systemStatusText">กำลังตรวจสอบ...</small>
            </div>
          </div>
        </div>
      </div>
    `;

    let element = document.getElementById('bottomLeftCorner');
    if (!element) {
      document.body.insertAdjacentHTML('beforeend', bottomLeftHTML);
    }

    // Update system status
    this.updateSystemStatus();
  },

  /**
   * Create Bottom-Right Corner: Info Panel
   */
  createBottomRightCorner() {
    const bottomRightHTML = `
      <div class="dashboard-corner bottom-right" id="bottomRightCorner">
        <div class="corner-container">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h6 class="corner-title mb-0">
              <i class="bi bi-info-circle"></i>
              ข้อมูลเพิ่มเติม
            </h6>
            <button class="btn btn-sm btn-ghost p-0" id="toggleBottomRight" title="ซ่อน/แสดง">
              <i class="bi bi-chevron-up"></i>
            </button>
          </div>

          <div id="bottomRightContent" class="corner-content">
            <!-- Statistics Summary -->
            <div class="info-item">
              <small class="text-muted d-block mb-1">📊 ไฟล์ที่วิเคราะห์</small>
              <strong id="analysisCount">0</strong>
              <small class="text-muted d-block">ครั้ง</small>
            </div>

            <div class="info-item">
              <small class="text-muted d-block mb-1">⏱️ ตั้งแต่</small>
              <small id="lastAnalysisTime">ไม่มีประวัติ</small>
            </div>

            <div class="info-item">
              <small class="text-muted d-block mb-1">💾 ที่เก็บข้อมูล</small>
              <div class="storage-bar">
                <div class="storage-used" id="storageUsed" style="width: 0%"></div>
              </div>
              <small id="storageText">0 / 5MB</small>
            </div>

            <!-- Quick Actions -->
            <div class="corner-divider"></div>

            <div class="quick-actions">
              <button class="action-btn" onclick="clearAnalysisHistory()" title="ลบประวัติ">
                <i class="bi bi-trash"></i>
                <span>ลบประวัติ</span>
              </button>
              <button class="action-btn" onclick="exportAllData()" title="ส่งออกข้อมูล">
                <i class="bi bi-download"></i>
                <span>ส่งออก</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    let element = document.getElementById('bottomRightCorner');
    if (!element) {
      document.body.insertAdjacentHTML('beforeend', bottomRightHTML);
    }

    // Setup toggle
    const toggleBtn = document.getElementById('toggleBottomRight');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const content = document.getElementById('bottomRightContent');
        content.classList.toggle('d-none');
        toggleBtn.innerHTML = content.classList.contains('d-none')
          ? '<i class="bi bi-chevron-down"></i>'
          : '<i class="bi bi-chevron-up"></i>';
      });
    }

    this.updateInfoPanel();
  },

  /**
   * Create Customization Menu Button (Floating)
   */
  createCustomizationButton() {
    const customButtonHTML = `
      <button class="customization-fab" id="customizationFab" title="เมนูปรับแต่ง">
        <i class="bi bi-sliders"></i>
      </button>

      <!-- Customization Menu Modal -->
      <div class="customization-menu" id="customizationMenu">
        <div class="customization-header">
          <h6 class="mb-0">⚙️ เมนูปรับแต่ง</h6>
          <button class="btn-close" id="closeCustomization"></button>
        </div>

        <div class="customization-body">
          <!-- Layout Options -->
          <div class="settings-group">
            <h6 class="text-muted">🎨 ตัวเลือก Layout</h6>

            <div class="form-check form-switch">
              <input class="form-check-input" type="checkbox" id="showCorners" checked>
              <label class="form-check-label" for="showCorners">
                แสดงข้อมูลที่มุมทั้ง 4
              </label>
            </div>

            <div class="form-check form-switch">
              <input class="form-check-input" type="checkbox" id="compactMode">
              <label class="form-check-label" for="compactMode">
                โหมดกระทัดรัด (Compact)
              </label>
            </div>

            <div class="form-check form-switch">
              <input class="form-check-input" type="checkbox" id="fullscreenStats" checked>
              <label class="form-check-label" for="fullscreenStats">
                สถิติแบบเต็มจอ
              </label>
            </div>
          </div>

          <!-- Display Options -->
          <div class="settings-group">
            <h6 class="text-muted">👁️ ตัวเลือกการแสดงผล</h6>

            <label class="form-label">ขนาดฟอนต์</label>
            <div class="btn-group mb-2 w-100" role="group">
              <input type="radio" class="btn-check" name="fontSize" id="sizeSmall" value="small">
              <label class="btn btn-outline-secondary" for="sizeSmall">S</label>

              <input type="radio" class="btn-check" name="fontSize" id="sizeMedium" value="medium" checked>
              <label class="btn btn-outline-secondary" for="sizeMedium">M</label>

              <input type="radio" class="btn-check" name="fontSize" id="sizeLarge" value="large">
              <label class="btn btn-outline-secondary" for="sizeLarge">L</label>
            </div>

            <label class="form-label">ความกว้างของเนื้อหา</label>
            <div class="btn-group mb-2 w-100" role="group">
              <input type="radio" class="btn-check" name="contentWidth" id="widthNarrow" value="narrow">
              <label class="btn btn-outline-secondary" for="widthNarrow">แคบ</label>

              <input type="radio" class="btn-check" name="contentWidth" id="widthDefault" value="default" checked>
              <label class="btn btn-outline-secondary" for="widthDefault">ปกติ</label>

              <input type="radio" class="btn-check" name="contentWidth" id="widthWide" value="wide">
              <label class="btn btn-outline-secondary" for="widthWide">กว้าง</label>
            </div>
          </div>

          <!-- Statistics Options -->
          <div class="settings-group">
            <h6 class="text-muted">📊 ตัวเลือกสถิติ</h6>

            <div class="form-check form-switch">
              <input class="form-check-input" type="checkbox" id="enableAutoStats" checked>
              <label class="form-check-label" for="enableAutoStats">
                สถิติอัตโนมัติ
              </label>
            </div>

            <div class="form-check form-switch">
              <input class="form-check-input" type="checkbox" id="showCorrelation" checked>
              <label class="form-check-label" for="showCorrelation">
                แสดง Correlation Matrix
              </label>
            </div>

            <div class="form-check form-switch">
              <input class="form-check-input" type="checkbox" id="showAnomalies" checked>
              <label class="form-check-label" for="showAnomalies">
                แจ้งเตือนค่าผิดปกติ
              </label>
            </div>
          </div>

          <!-- Reset -->
          <div class="settings-group">
            <button class="btn btn-outline-danger w-100" id="resetSettings">
              <i class="bi bi-arrow-counterclockwise"></i>
              รีเซ็ตการตั้งค่า
            </button>
          </div>
        </div>
      </div>

      <!-- Overlay for menu -->
      <div class="customization-overlay" id="customizationOverlay"></div>
    `;

    let element = document.getElementById('customizationFab');
    if (!element) {
      document.body.insertAdjacentHTML('beforeend', customButtonHTML);
    }

    this.setupCustomizationEvents();
  },

  /**
   * Setup customization menu events
   */
  setupCustomizationEvents() {
    const fab = document.getElementById('customizationFab');
    const menu = document.getElementById('customizationMenu');
    const overlay = document.getElementById('customizationOverlay');
    const closeBtn = document.getElementById('closeCustomization');

    if (!fab) return;

    fab.addEventListener('click', () => {
      menu.classList.toggle('show');
      overlay.classList.toggle('show');
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        menu.classList.remove('show');
        overlay.classList.remove('show');
      });
    }

    if (overlay) {
      overlay.addEventListener('click', () => {
        menu.classList.remove('show');
        overlay.classList.remove('show');
      });
    }

    // Setup all customization toggles
    document.getElementById('showCorners')?.addEventListener('change', (e) => {
      this.toggleCorners(e.target.checked);
    });

    document.getElementById('compactMode')?.addEventListener('change', (e) => {
      this.toggleCompactMode(e.target.checked);
    });

    document.getElementById('fullscreenStats')?.addEventListener('change', (e) => {
      this.toggleFullscreenStats(e.target.checked);
    });

    // Font size
    document.querySelectorAll('input[name="fontSize"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        this.setFontSize(e.target.value);
      });
    });

    // Content width
    document.querySelectorAll('input[name="contentWidth"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        this.setContentWidth(e.target.value);
      });
    });

    // Statistics
    document.getElementById('enableAutoStats')?.addEventListener('change', (e) => {
      localStorage.setItem('enableAutoStats', e.target.checked);
    });

    document.getElementById('showCorrelation')?.addEventListener('change', (e) => {
      localStorage.setItem('showCorrelation', e.target.checked);
    });

    document.getElementById('showAnomalies')?.addEventListener('change', (e) => {
      localStorage.setItem('showAnomalies', e.target.checked);
    });

    document.getElementById('resetSettings')?.addEventListener('click', () => {
      this.resetCustomization();
    });
  },

  /**
   * Toggle corner visibility
   */
  toggleCorners(show) {
    document.getElementById('topLeftCorner')?.classList.toggle('d-none', !show);
    document.getElementById('bottomLeftCorner')?.classList.toggle('d-none', !show);
    document.getElementById('bottomRightCorner')?.classList.toggle('d-none', !show);
  },

  /**
   * Toggle compact mode
   */
  toggleCompactMode(enable) {
    if (enable) {
      document.documentElement.classList.add('compact-mode');
    } else {
      document.documentElement.classList.remove('compact-mode');
    }
    localStorage.setItem('compactMode', enable);
  },

  /**
   * Toggle fullscreen stats
   */
  toggleFullscreenStats(enable) {
    localStorage.setItem('fullscreenStats', enable);
  },

  /**
   * Set font size
   */
  setFontSize(size) {
    const root = document.documentElement;
    const sizes = {
      small: '13px',
      medium: '14px',
      large: '16px'
    };
    root.style.fontSize = sizes[size] || '14px';
    localStorage.setItem('fontSize', size);
  },

  /**
   * Set content width
   */
  setContentWidth(width) {
    const container = document.querySelector('.main-wrapper');
    if (container) {
      container.classList.remove('width-narrow', 'width-default', 'width-wide');
      container.classList.add(`width-${width}`);
    }
    localStorage.setItem('contentWidth', width);
  },

  /**
   * Update system status
   */
  updateSystemStatus() {
    const statusEl = document.getElementById('systemStatus');
    const textEl = document.getElementById('systemStatusText');

    if (!statusEl || !textEl) return;

    if (navigator.onLine) {
      statusEl.className = 'status-indicator online';
      textEl.textContent = 'ออนไลน์';
    } else {
      statusEl.className = 'status-indicator offline';
      textEl.textContent = 'ออฟไลน์ (PWA Mode)';
    }

    window.addEventListener('online', () => this.updateSystemStatus());
    window.addEventListener('offline', () => this.updateSystemStatus());
  },

  /**
   * Update info panel statistics
   */
  updateInfoPanel() {
    try {
      const logs = JSON.parse(localStorage.getItem('ai_analyst_logs_v1') || '[]');
      document.getElementById('analysisCount').textContent = logs.length || 0;

      if (logs.length > 0) {
        const latest = logs[logs.length - 1];
        document.getElementById('lastAnalysisTime').textContent = latest.timestamp || 'ไม่ระบุ';
      }

      // Update storage usage
      let totalSize = 0;
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          totalSize += localStorage[key].length + key.length;
        }
      }
      const storagePercent = Math.min((totalSize / (5 * 1024 * 1024)) * 100, 100);
      document.getElementById('storageUsed').style.width = storagePercent + '%';
      document.getElementById('storageText').textContent = `${(totalSize / 1024).toFixed(1)} / 5120 KB`;
    } catch (e) {
      /* ignore */
    }
  },

  /**
   * Reset all customizations
   */
  resetCustomization() {
    if (confirm('ต้องการรีเซ็ตการตั้งค่าทั้งหมดหรือไม่?')) {
      localStorage.removeItem('compactMode');
      localStorage.removeItem('fontSize');
      localStorage.removeItem('contentWidth');
      location.reload();
    }
  },

  /**
   * Load customization settings
   */
  loadCustomization() {
    const compactMode = localStorage.getItem('compactMode') === 'true';
    const fontSize = localStorage.getItem('fontSize') || 'medium';
    const contentWidth = localStorage.getItem('contentWidth') || 'default';

    if (compactMode) this.toggleCompactMode(true);
    this.setFontSize(fontSize);
    this.setContentWidth(contentWidth);

    // Update UI (with null checks)
    const compactCheck = document.getElementById('compactMode');
    if (compactCheck) compactCheck.checked = compactMode;

    const fontSizeEl = document.getElementById('fontSize' + fontSize.charAt(0).toUpperCase() + fontSize.slice(1));
    if (fontSizeEl) fontSizeEl.checked = true;

    const widthEl = document.getElementById('width' + contentWidth.charAt(0).toUpperCase() + contentWidth.slice(1));
    if (widthEl) widthEl.checked = true;
  },

  /**
   * Setup event listeners
   */
  attachEventListeners() {
    // Update info panel periodically
    setInterval(() => this.updateInfoPanel(), 5000);

    // Update system status
    setInterval(() => this.updateSystemStatus(), 10000);
  }
};

// Make DashboardLayout globally accessible
window.DashboardLayout = DashboardLayout;

// Initialize on document ready (or immediately if already loaded)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    DashboardLayout.init();
  });
} else {
  DashboardLayout.init();
}
