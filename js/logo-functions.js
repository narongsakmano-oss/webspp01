// =====================================================================
// Logo Function Buttons - Quick Actions & Menu
// =====================================================================

const LogoFunctions = {
  storageKey: 'logo_functions_v1',

  defaultFunctions: [
    {
      id: 'refresh',
      name: 'รีเฟรช',
      icon: 'bi-arrow-clockwise',
      color: '#3b82f6',
      action: () => location.reload()
    },
    {
      id: 'dark-toggle',
      name: 'ธีม',
      icon: 'bi-moon-fill',
      color: '#7c3aed',
      action: () => ThemeManager.toggle()
    },
    {
      id: 'fullscreen',
      name: 'เต็มจอ',
      icon: 'bi-fullscreen',
      color: '#06b6d4',
      action: () => LogoFunctions.toggleFullscreen()
    },
    {
      id: 'download',
      name: 'ดาวน์โหลด',
      icon: 'bi-download',
      color: '#10b981',
      action: () => LogoFunctions.downloadPage()
    },
    {
      id: 'info',
      name: 'ข้อมูล',
      icon: 'bi-info-circle',
      color: '#f59e0b',
      action: () => LogoFunctions.showInfo()
    }
  ],

  functions: [],

  /**
   * Initialize logo functions
   */
  init() {
    this.loadFunctions();
    this.createFunctionButtons();
    this.setupEventListeners();
  },

  /**
   * Load functions from localStorage
   */
  loadFunctions() {
    this.functions = [...this.defaultFunctions];
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (saved) {
        const customFunctions = JSON.parse(saved);
        this.functions = customFunctions;
      }
    } catch (e) {
      console.error('Failed to load logo functions');
    }
  },

  /**
   * Save functions to localStorage
   */
  saveFunctions() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.functions));
    } catch (e) {
      console.error('Failed to save logo functions');
    }
  },

  /**
   * Create function buttons on logo
   */
  createFunctionButtons() {
    const logoBox = document.querySelector('.corner-logo-box');
    if (!logoBox) return;

    // Check if already created
    if (logoBox.querySelector('.logo-functions-menu')) return;

    // Create menu container
    const menuHTML = `
      <div class="logo-functions-menu" id="logoFunctionsMenu">
        <button class="logo-function-toggle" id="logoFunctionToggle" title="เมนูฟังก์ชั่น">
          <i class="bi bi-three-dots-vertical"></i>
        </button>

        <div class="logo-functions-dropdown" id="logoFunctionsDropdown">
          <div class="functions-grid" id="functionsGrid">
            <!-- Function buttons will be inserted here -->
          </div>

          <div class="functions-footer">
            <button class="functions-customize-btn" id="customizeFunctionsBtn">
              <i class="bi bi-sliders"></i> ปรับแต่ง
            </button>
            <button class="functions-reset-btn" id="resetFunctionsBtn">
              <i class="bi bi-arrow-counterclockwise"></i> รีเซ็ต
            </button>
          </div>
        </div>
      </div>
    `;

    logoBox.insertAdjacentHTML('afterend', menuHTML);
    this.renderFunctionButtons();
  },

  /**
   * Render function buttons
   */
  renderFunctionButtons() {
    const grid = document.getElementById('functionsGrid');
    if (!grid) return;

    grid.innerHTML = this.functions.map(func => `
      <button class="function-btn"
              data-id="${func.id}"
              title="${func.name}"
              style="background-color: ${func.color};"
              onclick="LogoFunctions.executeFunction('${func.id}')">
        <i class="bi ${func.icon}"></i>
        <span>${func.name}</span>
      </button>
    `).join('');
  },

  /**
   * Execute function
   */
  executeFunction(functionId) {
    const func = this.functions.find(f => f.id === functionId);
    if (func && func.action) {
      try {
        func.action();
      } catch (error) {
        console.error(`Error executing function: ${functionId}`, error);
      }
    }
  },

  /**
   * Toggle fullscreen
   */
  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        alert(`ไม่สามารถเข้าหน้าจอเต็มได้: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  },

  /**
   * Download page as HTML
   */
  downloadPage() {
    const html = document.documentElement.outerHTML;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AI-Data-Analyst-${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  /**
   * Show info dialog
   */
  showInfo() {
    const info = {
      'ชื่อแอปพลิเคชัน': 'AI Data Analyst PWA',
      'เวอร์ชัน': '1.3.0',
      'โหมด': ThemeManager?.currentTheme || 'ไม่ระบุ',
      'เวลาโหลด': new Date().toLocaleString('th-TH'),
      'ตำแหน่ง': window.location.href,
      'ระบบปฏิบัติการ': navigator.platform,
      'เบราว์เซอร์': navigator.userAgent.split(' ').slice(-2).join(' ')
    };

    let infoHTML = '<div style="text-align: left; font-size: 0.9rem;">';
    Object.entries(info).forEach(([key, value]) => {
      infoHTML += `<div style="margin-bottom: 8px;"><strong>${key}:</strong> ${value}</div>`;
    });
    infoHTML += '</div>';

    Swal.fire({
      title: 'ข้อมูลแอปพลิเคชัน',
      html: infoHTML,
      icon: 'info',
      confirmButtonText: 'ปิด'
    });
  },

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    const toggle = document.getElementById('logoFunctionToggle');
    const dropdown = document.getElementById('logoFunctionsDropdown');
    const customize = document.getElementById('customizeFunctionsBtn');
    const reset = document.getElementById('resetFunctionsBtn');

    if (toggle && dropdown) {
      toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('show');
      });

      document.addEventListener('click', (e) => {
        if (!e.target.closest('.logo-functions-menu')) {
          dropdown.classList.remove('show');
        }
      });
    }

    if (customize) {
      customize.addEventListener('click', () => {
        this.openCustomizeModal();
      });
    }

    if (reset) {
      reset.addEventListener('click', () => {
        if (confirm('ต้องการรีเซ็ตฟังก์ชั่นทั้งหมดเป็นค่าเริ่มต้นหรือไม่?')) {
          this.functions = [...this.defaultFunctions];
          this.saveFunctions();
          this.renderFunctionButtons();
          alert('รีเซ็ตเรียบร้อยแล้ว');
        }
      });
    }
  },

  /**
   * Open customize modal
   */
  openCustomizeModal() {
    const modalHTML = `
      <div class="modal fade" id="customizeFunctionsModal" tabindex="-1">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">ปรับแต่งฟังก์ชั่น</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>

            <div class="modal-body">
              <div class="functions-list">
                ${this.functions.map((func, idx) => `
                  <div class="function-item" style="margin-bottom: 15px; padding: 10px; border: 1px solid #e2e8f0; border-radius: 8px;">
                    <div class="d-flex align-items-center gap-2 mb-2">
                      <div style="width: 30px; height: 30px; background-color: ${func.color}; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white;">
                        <i class="bi ${func.icon}"></i>
                      </div>
                      <input type="text" class="form-control form-control-sm" value="${func.name}"
                             onchange="LogoFunctions.updateFunctionName(${idx}, this.value)"
                             placeholder="ชื่อฟังก์ชั่น">
                    </div>

                    <div class="d-flex gap-2">
                      <input type="color" class="form-control form-control-color"
                             value="${func.color}"
                             onchange="LogoFunctions.updateFunctionColor(${idx}, this.value)"
                             style="width: 60px;">

                      <select class="form-select form-select-sm"
                              onchange="LogoFunctions.updateFunctionIcon(${idx}, this.value)">
                        <option value="${func.icon}" selected>${func.icon}</option>
                        <option value="bi-refresh">bi-refresh</option>
                        <option value="bi-moon-fill">bi-moon-fill</option>
                        <option value="bi-fullscreen">bi-fullscreen</option>
                        <option value="bi-download">bi-download</option>
                        <option value="bi-info-circle">bi-info-circle</option>
                        <option value="bi-gear-fill">bi-gear-fill</option>
                        <option value="bi-bookmark-fill">bi-bookmark-fill</option>
                        <option value="bi-share-fill">bi-share-fill</option>
                      </select>

                      <button class="btn btn-sm btn-danger" onclick="LogoFunctions.removeFunction(${idx})">
                        <i class="bi bi-trash"></i>
                      </button>
                    </div>
                  </div>
                `).join('')}
              </div>

              <button class="btn btn-primary w-100 mt-3" onclick="LogoFunctions.addNewFunction()">
                <i class="bi bi-plus"></i> เพิ่มฟังก์ชั่นใหม่
              </button>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">ปิด</button>
              <button type="button" class="btn btn-primary" onclick="LogoFunctions.saveAndClose()">บันทึก</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Remove old modal if exists
    const oldModal = document.getElementById('customizeFunctionsModal');
    if (oldModal) oldModal.remove();

    document.body.insertAdjacentHTML('beforeend', modalHTML);
    const modal = new bootstrap.Modal(document.getElementById('customizeFunctionsModal'));
    modal.show();
  },

  /**
   * Update function name
   */
  updateFunctionName(idx, name) {
    if (this.functions[idx]) {
      this.functions[idx].name = name;
    }
  },

  /**
   * Update function color
   */
  updateFunctionColor(idx, color) {
    if (this.functions[idx]) {
      this.functions[idx].color = color;
    }
  },

  /**
   * Update function icon
   */
  updateFunctionIcon(idx, icon) {
    if (this.functions[idx]) {
      this.functions[idx].icon = icon;
    }
  },

  /**
   * Remove function
   */
  removeFunction(idx) {
    if (confirm('ต้องการลบฟังก์ชั่นนี้หรือไม่?')) {
      this.functions.splice(idx, 1);
      this.saveFunctions();
      this.renderFunctionButtons();
      // Refresh modal
      bootstrap.Modal.getInstance(document.getElementById('customizeFunctionsModal'))?.hide();
      this.openCustomizeModal();
    }
  },

  /**
   * Add new function
   */
  addNewFunction() {
    const newFunc = {
      id: 'custom_' + Date.now(),
      name: 'ฟังก์ชั่นใหม่',
      icon: 'bi-plus',
      color: '#8b5cf6',
      action: () => alert('ฟังก์ชั่นนี้กำลังได้รับการพัฒนา')
    };
    this.functions.push(newFunc);
    this.saveFunctions();
    this.renderFunctionButtons();
    // Refresh modal
    bootstrap.Modal.getInstance(document.getElementById('customizeFunctionsModal'))?.hide();
    this.openCustomizeModal();
  },

  /**
   * Save and close
   */
  saveAndClose() {
    this.saveFunctions();
    this.renderFunctionButtons();
    bootstrap.Modal.getInstance(document.getElementById('customizeFunctionsModal'))?.hide();
    alert('บันทึกเรียบร้อยแล้ว');
  }
};

// Make LogoFunctions globally accessible
window.LogoFunctions = LogoFunctions;

// Initialize on document ready (or immediately if already loaded)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    LogoFunctions.init();
  });
} else {
  LogoFunctions.init();
}
