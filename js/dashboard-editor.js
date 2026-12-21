// =====================================================================
// Dashboard Editor - Edit Title, Logo, and Branding
// =====================================================================

const DashboardEditor = {
  storageKeys: {
    title: 'dashboard_custom_title',
    subtitle: 'dashboard_custom_subtitle',
    logo: 'dashboard_custom_logo',
    logoColor: 'dashboard_logo_color',
    logoIcon: 'dashboard_logo_icon'
  },

  defaultSettings: {
    title: 'AI Data Analyst',
    subtitle: 'System 29 • Gemini API',
    logoIcon: 'bi-bar-chart-line-fill',
    logoColor: '#2563eb'
  },

  /**
   * Initialize editor
   */
  init() {
    this.loadCustomSettings();
    this.createEditButtons();
    this.applySettings();
  },

  /**
   * Load custom settings from localStorage
   */
  loadCustomSettings() {
    this.settings = { ...this.defaultSettings };
    try {
      const saved = localStorage.getItem('dashboard_editor_settings_v1');
      if (saved) {
        Object.assign(this.settings, JSON.parse(saved));
      }
    } catch (e) {
      /* ignore */
    }
  },

  /**
   * Save settings to localStorage
   */
  saveSettings() {
    try {
      localStorage.setItem('dashboard_editor_settings_v1', JSON.stringify(this.settings));
    } catch (e) {
      console.error('Failed to save dashboard settings');
    }
  },

  /**
   * Create edit buttons in UI
   */
  createEditButtons() {
    // Add edit button to top-left corner (logo area)
    this.addEditButtonToLogo();

    // Add edit button to page title
    this.addEditButtonToTitle();

    // Create edit modal
    this.createEditModal();
  },

  /**
   * Add edit button to logo area
   */
  addEditButtonToLogo() {
    const logoBox = document.querySelector('.corner-logo-box');
    if (!logoBox) return;

    // Check if button already exists
    if (logoBox.querySelector('.edit-logo-btn')) return;

    const editBtn = document.createElement('button');
    editBtn.className = 'edit-logo-btn';
    editBtn.innerHTML = '<i class="bi bi-pencil"></i>';
    editBtn.title = 'แก้ไขโลโก้';
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openEditModal('logo');
    });

    logoBox.appendChild(editBtn);
  },

  /**
   * Add edit button to title
   */
  addEditButtonToTitle() {
    const pageTitle = document.getElementById('pageTitle');
    if (!pageTitle) return;

    // Check if button already exists
    if (pageTitle.querySelector('.edit-title-btn')) return;

    const editBtn = document.createElement('button');
    editBtn.className = 'edit-title-btn';
    editBtn.innerHTML = '<i class="bi bi-pencil-square"></i>';
    editBtn.title = 'แก้ไขหัวข้อ';
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openEditModal('title');
    });

    pageTitle.parentElement.appendChild(editBtn);
  },

  /**
   * Create edit modal dialog
   */
  createEditModal() {
    if (document.getElementById('dashboardEditorModal')) return;

    const modalHTML = `
      <div class="modal fade" id="dashboardEditorModal" tabindex="-1">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title" id="editorModalTitle">แก้ไขหัวข้อ Dashboard</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>

            <div class="modal-body">
              <!-- Edit Title Section -->
              <div id="titleEditorSection" class="editor-section d-none">
                <div class="mb-3">
                  <label for="titleInput" class="form-label">
                    <i class="bi bi-pencil-square"></i> หัวข้อหลัก
                  </label>
                  <input type="text" class="form-control" id="titleInput"
                    placeholder="กรอกหัวข้อใหม่" maxlength="50">
                  <small class="text-muted d-block mt-1">จะแสดงเป็นหัวข้อของ Dashboard</small>
                </div>

                <div class="mb-3">
                  <label for="subtitleInput" class="form-label">
                    <i class="bi bi-info-circle"></i> หัวข้อรอง
                  </label>
                  <input type="text" class="form-control" id="subtitleInput"
                    placeholder="กรอกหัวข้อรอง" maxlength="100">
                  <small class="text-muted d-block mt-1">จะแสดงใต้หัวข้อหลัก</small>
                </div>

                <!-- Preview -->
                <div class="alert alert-info">
                  <small><strong>ตัวอย่าง:</strong></small>
                  <div id="titlePreview" class="mt-2" style="font-size: 1.2rem; font-weight: 600;">
                    AI Data Analyst
                  </div>
                  <div id="subtitlePreview" class="text-muted" style="font-size: 0.85rem;">
                    System 29 • Gemini API
                  </div>
                </div>
              </div>

              <!-- Edit Logo Section -->
              <div id="logoEditorSection" class="editor-section d-none">
                <div class="mb-3">
                  <label for="logoIconInput" class="form-label">
                    <i class="bi bi-image"></i> ไอคอนโลโก้
                  </label>
                  <select class="form-select" id="logoIconInput">
                    <optgroup label="📊 Data & Analytics">
                      <option value="bi-bar-chart-line-fill">📊 Bar Chart (ปัจจุบัน)</option>
                      <option value="bi-graph-up">📈 Graph Up</option>
                      <option value="bi-pie-chart-fill">🥧 Pie Chart</option>
                      <option value="bi-table">📋 Table</option>
                      <option value="bi-database-fill">💾 Database</option>
                    </optgroup>
                    <optgroup label="🏢 Building & Organization">
                      <option value="bi-building">🏢 Building</option>
                      <option value="bi-bank2">🏦 Bank</option>
                      <option value="bi-file-earmark-spreadsheet">📑 Spreadsheet</option>
                    </optgroup>
                    <optgroup label="🎯 General">
                      <option value="bi-gear-fill">⚙️ Gear</option>
                      <option value="bi-lightning-charge-fill">⚡ Lightning</option>
                      <option value="bi-star-fill">⭐ Star</option>
                      <option value="bi-heart-fill">❤️ Heart</option>
                    </optgroup>
                    <optgroup label="🔧 Tools">
                      <option value="bi-wrench-adjustable">🔧 Wrench</option>
                      <option value="bi-tools">🛠️ Tools</option>
                      <option value="bi-cpu-fill">🖥️ CPU</option>
                    </optgroup>
                  </select>
                  <small class="text-muted d-block mt-1">เลือกไอคอนสำหรับโลโก้</small>
                </div>

                <div class="mb-3">
                  <label for="logoColorInput" class="form-label">
                    <i class="bi bi-palette-fill"></i> สีโลโก้
                  </label>
                  <div class="d-flex gap-2 align-items-center">
                    <input type="color" class="form-control form-control-color"
                      id="logoColorInput" style="width: 60px; height: 40px;">
                    <input type="text" class="form-control" id="logoColorText"
                      placeholder="#2563eb" maxlength="7">
                  </div>
                  <small class="text-muted d-block mt-1">เลือกสีสำหรับพื้นหลังโลโก้</small>
                </div>

                <!-- Color Presets -->
                <div class="mb-3">
                  <label class="form-label">สีที่แนะนำ:</label>
                  <div class="color-preset-grid">
                    <button class="color-preset" data-color="#2563eb" style="background: #2563eb;" title="Blue"></button>
                    <button class="color-preset" data-color="#7c3aed" style="background: #7c3aed;" title="Purple"></button>
                    <button class="color-preset" data-color="#db2777" style="background: #db2777;" title="Pink"></button>
                    <button class="color-preset" data-color="#ea580c" style="background: #ea580c;" title="Orange"></button>
                    <button class="color-preset" data-color="#16a34a" style="background: #16a34a;" title="Green"></button>
                    <button class="color-preset" data-color="#2dd4bf" style="background: #2dd4bf;" title="Teal"></button>
                  </div>
                </div>

                <!-- Preview -->
                <div class="alert alert-info">
                  <small><strong>ตัวอย่าง:</strong></small>
                  <div id="logoPreview" class="mt-2" style="text-align: center;">
                    <div id="previewLogoIcon" style="
                      width: 60px;
                      height: 60px;
                      background: linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%);
                      border-radius: 10px;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                      color: white;
                      font-size: 1.8rem;
                      margin: 0 auto;
                    ">
                      <i class="bi bi-bar-chart-line-fill"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">ยกเลิก</button>
              <button type="button" class="btn btn-danger" id="resetEditorBtn">
                <i class="bi bi-arrow-counterclockwise"></i> รีเซ็ต
              </button>
              <button type="button" class="btn btn-primary" id="saveEditorBtn">
                <i class="bi bi-check-circle"></i> บันทึก
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);
    this.setupModalEvents();
  },

  /**
   * Setup modal event listeners
   */
  setupModalEvents() {
    const saveBtn = document.getElementById('saveEditorBtn');
    const resetBtn = document.getElementById('resetEditorBtn');

    if (saveBtn) {
      saveBtn.addEventListener('click', () => this.saveChanges());
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => this.resetToDefault());
    }

    // Title inputs
    const titleInput = document.getElementById('titleInput');
    const subtitleInput = document.getElementById('subtitleInput');

    if (titleInput) {
      titleInput.addEventListener('input', (e) => {
        document.getElementById('titlePreview').textContent = e.target.value || 'AI Data Analyst';
      });
    }

    if (subtitleInput) {
      subtitleInput.addEventListener('input', (e) => {
        document.getElementById('subtitlePreview').textContent = e.target.value || 'System 29 • Gemini API';
      });
    }

    // Logo inputs
    const logoIconInput = document.getElementById('logoIconInput');
    const logoColorInput = document.getElementById('logoColorInput');
    const logoColorText = document.getElementById('logoColorText');

    if (logoIconInput) {
      logoIconInput.addEventListener('change', () => this.updateLogoPreview());
    }

    if (logoColorInput) {
      logoColorInput.addEventListener('change', (e) => {
        logoColorText.value = e.target.value;
        this.updateLogoPreview();
      });
    }

    if (logoColorText) {
      logoColorText.addEventListener('input', (e) => {
        const color = e.target.value;
        if (/^#[0-9A-F]{6}$/i.test(color)) {
          logoColorInput.value = color;
          this.updateLogoPreview();
        }
      });
    }

    // Color presets
    document.querySelectorAll('.color-preset').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const color = e.target.dataset.color;
        logoColorInput.value = color;
        logoColorText.value = color;
        this.updateLogoPreview();
      });
    });
  },

  /**
   * Open edit modal for specific section
   */
  openEditModal(section) {
    const modal = new bootstrap.Modal(document.getElementById('dashboardEditorModal'));

    if (section === 'title') {
      document.getElementById('titleEditorSection').classList.remove('d-none');
      document.getElementById('logoEditorSection').classList.add('d-none');
      document.getElementById('editorModalTitle').textContent = '✏️ แก้ไขหัวข้อ Dashboard';

      document.getElementById('titleInput').value = this.settings.title;
      document.getElementById('subtitleInput').value = this.settings.subtitle;
      document.getElementById('titlePreview').textContent = this.settings.title;
      document.getElementById('subtitlePreview').textContent = this.settings.subtitle;
    } else if (section === 'logo') {
      document.getElementById('logoEditorSection').classList.remove('d-none');
      document.getElementById('titleEditorSection').classList.add('d-none');
      document.getElementById('editorModalTitle').textContent = '🎨 แก้ไขโลโก้ Dashboard';

      document.getElementById('logoIconInput').value = this.settings.logoIcon;
      document.getElementById('logoColorInput').value = this.settings.logoColor;
      document.getElementById('logoColorText').value = this.settings.logoColor;
      this.updateLogoPreview();
    }

    modal.show();
  },

  /**
   * Update logo preview
   */
  updateLogoPreview() {
    const icon = document.getElementById('logoIconInput').value;
    const color = document.getElementById('logoColorInput').value;
    const previewIcon = document.getElementById('previewLogoIcon');

    if (previewIcon) {
      previewIcon.style.background = `linear-gradient(135deg, ${color} 0%, ${this.shadeColor(color, 20)} 100%)`;
      previewIcon.innerHTML = `<i class="bi ${icon}"></i>`;
    }
  },

  /**
   * Save changes
   */
  saveChanges() {
    const titleSection = document.getElementById('titleEditorSection');

    if (!titleSection.classList.contains('d-none')) {
      // Save title changes
      this.settings.title = document.getElementById('titleInput').value || this.defaultSettings.title;
      this.settings.subtitle = document.getElementById('subtitleInput').value || this.defaultSettings.subtitle;
    } else {
      // Save logo changes
      this.settings.logoIcon = document.getElementById('logoIconInput').value;
      this.settings.logoColor = document.getElementById('logoColorInput').value;
    }

    this.saveSettings();
    this.applySettings();

    // Close modal
    bootstrap.Modal.getInstance(document.getElementById('dashboardEditorModal')).hide();

    // Show success message
    this.showNotification('✅ บันทึกการเปลี่ยนแปลงสำเร็จ!', 'success');
  },

  /**
   * Reset to default
   */
  resetToDefault() {
    if (confirm('ต้องการรีเซ็ตเป็นค่าเริ่มต้นหรือไม่?')) {
      this.settings = { ...this.defaultSettings };
      this.saveSettings();
      this.applySettings();

      bootstrap.Modal.getInstance(document.getElementById('dashboardEditorModal')).hide();
      this.showNotification('🔄 รีเซ็ตเป็นค่าเริ่มต้นแล้ว', 'info');
    }
  },

  /**
   * Apply settings to UI
   */
  applySettings() {
    // Apply title
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
      pageTitle.textContent = this.settings.title;
    }

    // Apply logo
    const logoIcon = document.querySelector('.brand-icon i');
    const logoBox = document.querySelector('.corner-logo-box');
    const logoText = document.querySelector('.corner-logo-text');

    if (logoIcon) {
      logoIcon.className = `bi ${this.settings.logoIcon}`;
    }

    if (logoBox) {
      const logoIconDiv = logoBox.querySelector('.corner-logo-icon');
      if (logoIconDiv) {
        logoIconDiv.style.background = `linear-gradient(135deg, ${this.settings.logoColor} 0%, ${this.shadeColor(this.settings.logoColor, 20)} 100%)`;
      }
    }

    if (logoText) {
      const h6 = logoText.querySelector('h6');
      if (h6) {
        h6.textContent = this.settings.title;
      }
    }

    // Apply to sidebar brand
    const sidebarBrand = document.querySelector('.sidebar-brand');
    if (sidebarBrand) {
      const title = sidebarBrand.querySelector('h6');
      if (title) {
        title.textContent = this.settings.title;
      }
    }
  },

  /**
   * Show notification
   */
  showNotification(message, type = 'info') {
    const alertHTML = `
      <div class="alert alert-${type} alert-dismissible fade show" role="alert" style="
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 9999;
        animation: slideInRight 0.3s ease;
      ">
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', alertHTML);

    // Auto remove after 3 seconds
    setTimeout(() => {
      const alert = document.querySelector('[role="alert"]');
      if (alert) {
        alert.remove();
      }
    }, 3000);
  },

  /**
   * Shade color
   */
  shadeColor(color, percent) {
    let R = parseInt(color.substring(1, 3), 16);
    let G = parseInt(color.substring(3, 5), 16);
    let B = parseInt(color.substring(5, 7), 16);

    R = parseInt(R * (100 + percent) / 100);
    G = parseInt(G * (100 + percent) / 100);
    B = parseInt(B * (100 + percent) / 100);

    R = (R < 255) ? R : 255;
    G = (G < 255) ? G : 255;
    B = (B < 255) ? B : 255;

    return '#' + [R, G, B].map(x => {
      const hex = x.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
  }
};

// Make DashboardEditor globally accessible
window.DashboardEditor = DashboardEditor;

// Initialize on document ready (or immediately if already loaded)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    DashboardEditor.init();
  });
} else {
  DashboardEditor.init();
}
