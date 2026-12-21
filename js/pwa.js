// =====================================================================
// PWA: service worker registration, install prompt, update banner, offline state
// =====================================================================
(function () {
  let deferredInstallPrompt = null;
  let waitingWorker = null;

  function toast(icon, title) {
    if (window.Swal) {
      Swal.fire({ toast: true, position: 'top-end', icon, title, showConfirmButton: false, timer: 2600 });
    }
  }

  // ---- Install prompt ----
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstallPrompt = e;
    document.getElementById('btnInstall').classList.remove('d-none');
  });

  window.installApp = async function () {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    document.getElementById('btnInstall').classList.add('d-none');
  };

  window.addEventListener('appinstalled', () => toast('success', 'ติดตั้งแอปเรียบร้อยแล้ว'));

  // ---- Online / offline state ----
  function updateOnlineStatus() {
    const online = navigator.onLine;
    const badge = document.getElementById('offlineBadge');
    badge.classList.toggle('d-none', online);
    badge.classList.toggle('d-inline-flex', !online);

    const engine = document.getElementById('engineStatusBadge');
    if (engine) {
      engine.className = online
        ? 'badge bg-success-subtle text-success rounded-pill'
        : 'badge bg-warning-subtle text-warning-emphasis rounded-pill';
      engine.innerHTML = online
        ? '<i class="bi bi-circle-fill me-1" style="font-size: 0.5rem;"></i>พร้อมใช้งาน'
        : '<i class="bi bi-circle-fill me-1" style="font-size: 0.5rem;"></i>ออฟไลน์ (คำนวณในเครื่อง)';
    }
  }
  window.addEventListener('online', () => { updateOnlineStatus(); toast('success', 'กลับมาออนไลน์แล้ว — ใช้ Gemini AI ได้'); });
  window.addEventListener('offline', () => { updateOnlineStatus(); toast('info', 'ออฟไลน์ — จะใช้ระบบคำนวณในเครื่องแทน'); });
  updateOnlineStatus();

  // ---- Service worker + update flow ----
  function showUpdateBanner(worker) {
    waitingWorker = worker;
    document.getElementById('updateBanner').classList.remove('d-none');
  }

  window.applyUpdate = function () {
    if (waitingWorker) waitingWorker.postMessage('SKIP_WAITING');
  };

  const secureContext = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if ('serviceWorker' in navigator && secureContext) {
    window.addEventListener('load', async () => {
      try {
        const reg = await navigator.serviceWorker.register('./sw.js');
        if (reg.waiting && navigator.serviceWorker.controller) showUpdateBanner(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdateBanner(nw);
          });
        });
      } catch (err) {
        console.warn('Service worker registration failed', err);
      }
    });

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      location.reload();
    });
  }
})();
