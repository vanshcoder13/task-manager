/* =====================================================================
   add_task.js - Add Task page ki JavaScript
   Kaam: live preview, character meter, quick deadline chips, shortcuts.
   Save aur validation Django karta hai, ye sirf convenience hai.
   ===================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    const $ = (id) => document.getElementById(id);

    const form = $('atCreationForm');
    if (!form) return;                                // is page pe form nahi hai to kuch mat karo

    // Django ke default ids: id_<field name>
    const titleInput = $('id_title');
    const descInput = $('id_description');
    const deadlineInput = $('id_deadline');
    const prioInput = $('id_priority');
    const statusInput = $('id_status');

    // Preview ke targets
    const pvTitle = $('pvTitle');
    const pvDesc = $('pvDesc');
    const pvDeadline = $('pvDeadline');
    const pvPrio = $('pvPrio');
    const pvStatus = $('pvStatus');
    const counter = $('atCharCount');
    const meter = $('atCharMeterBar');

    // HTML mein jo default text hai wahi yaad rakho, taaki copy badalne pe JS na badalni pade
    const DEFAULT_TITLE = pvTitle ? pvTitle.textContent : '';
    const DEFAULT_DESC = pvDesc ? pvDesc.textContent : '';
    const DEFAULT_DEADLINE = pvDeadline ? pvDeadline.innerHTML : '';   // ye hamara apna HTML hai, user ka nahi

    // ---------- 1) Title: counter, meter, preview ----------
    function syncTitle() {
      if (!titleInput) return;
      const value = titleInput.value;
      const max = titleInput.maxLength > 0 ? titleInput.maxLength : 200;   // Django ka max_length yahin mil jata hai

      if (counter) counter.textContent = value.length + ' / ' + max;

      if (meter) {
        const pct = Math.min((value.length / max) * 100, 100);
        meter.style.width = pct + '%';
        // hara -> narangi (75%+) -> laal (90%+)
        meter.style.backgroundColor = pct >= 90 ? '#dc2626' : pct >= 75 ? '#d97706' : '#10b981';
      }

      // textContent text ko text hi rakhta hai, HTML nahi samajhta (isliye XSS ka sawal nahi)
      if (pvTitle) pvTitle.textContent = value.trim() || DEFAULT_TITLE;
    }

    // ---------- 2) Description preview ----------
    function syncDesc() {
      if (!descInput || !pvDesc) return;
      pvDesc.textContent = descInput.value.trim() || DEFAULT_DESC;
    }

    // ---------- 3) Priority badge ----------
    function syncPriority() {
      if (!prioInput || !pvPrio) return;
      const option = prioInput.options[prioInput.selectedIndex];
      const label = option ? option.text : 'Medium';

      pvPrio.className = 'at-prio-badge prio-pill-' + (prioInput.value || 'M');   // CSS class se rang badalta hai
      pvPrio.textContent = '';                                                    // purana content saaf
      const icon = document.createElement('i');
      icon.className = 'bi bi-flag-fill';
      pvPrio.append(icon, ' ' + label + ' Priority');                             // icon aur text alag-alag, innerHTML nahi
    }

    // ---------- 4) Status badge ----------
    function syncStatus() {
      if (!statusInput || !pvStatus) return;
      const option = statusInput.options[statusInput.selectedIndex];
      pvStatus.textContent = option ? option.text : 'Pending';
    }

    // ---------- 5) Deadline preview ----------
    function syncDeadline() {
      if (!deadlineInput || !pvDeadline) return;
      if (!deadlineInput.value) {
        pvDeadline.innerHTML = DEFAULT_DEADLINE;
        return;
      }
      const date = new Date(deadlineInput.value);     // datetime-local ki value local time mein padhi jati hai
      if (isNaN(date.getTime())) {
        pvDeadline.textContent = 'Invalid date';
        return;
      }
      pvDeadline.textContent = date.toLocaleString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true
      });
    }

    // Sab ek sath refresh (page khulte waqt, reset ke baad)
    function syncAll() {
      syncTitle(); syncDesc(); syncPriority(); syncStatus(); syncDeadline();
    }

    // ---------- Events jodo ----------
    if (titleInput) titleInput.addEventListener('input', syncTitle);
    if (descInput) descInput.addEventListener('input', syncDesc);
    if (prioInput) prioInput.addEventListener('change', syncPriority);
    if (statusInput) statusInput.addEventListener('change', syncStatus);
    if (deadlineInput) deadlineInput.addEventListener('input', syncDeadline);

    // Reset (Alt+R se): values wapas aane ke baad preview bhi wapas
    form.addEventListener('reset', () => setTimeout(syncAll, 0));

    // Page khulte hi sync: validation error ke baad ya browser ne values restore ki hon to bhi sahi dikhe
    syncAll();

    // ---------- 6) Quick deadline chips ----------
    const pad = (n) => String(n).padStart(2, '0');
    // Date ko datetime-local ke format mein badalna: YYYY-MM-DDTHH:MM (local time)
    const toLocalValue = (d) =>
      d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());

    // Har chip ka kaam: ek function jo date deta hai
    const presets = {
      today_evening() {
        const d = new Date();
        d.setHours(18, 0, 0, 0);
        if (d <= new Date()) d.setDate(d.getDate() + 1);   // 6 baj chuke hon to kal shaam 6
        return d;
      },
      tomorrow_morning() {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        d.setHours(9, 0, 0, 0);
        return d;
      },
      in_48_hours() {
        return new Date(Date.now() + 48 * 60 * 60 * 1000); // exact 48 ghante (minute round nahi kiya)
      },
      next_week() {
        const d = new Date();
        d.setDate(d.getDate() + 7);
        d.setHours(17, 0, 0, 0);
        return d;
      }
    };

    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const make = presets[btn.dataset.preset];
        if (!make || !deadlineInput) return;
        deadlineInput.value = toLocalValue(make());
        // input event bhejna: preview aur "unsaved changes" wali script ko pata chale
        deadlineInput.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });

    // ---------- 7) Double submit guard (Ctrl+Enter dabaye rakhne par bhi ek hi request) ----------
    form.addEventListener('submit', (e) => {
      if (form.dataset.sent === '1') { e.preventDefault(); return; }   // pehle se bhej chuke ho to rok do
      form.dataset.sent = '1';
      setTimeout(() => { delete form.dataset.sent; }, 5000);           // safety: kisi wajah se submit ruk jaye to user atka na rahe
    });

    // ---------- 8) Shortcuts ----------
    document.addEventListener('keydown', (e) => {
      // Ctrl + Enter: form submit (requestSubmit se submit event chalta hai, to lock bhi lagta hai)
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.repeat) {   // e.repeat: key dabaye rakhne wale repeat ko ignore
        e.preventDefault();
        form.requestSubmit();
      }
      // Alt + R: form reset
      if (e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        form.reset();                                  // 'reset' event upar syncAll chala dega
      }
    });
  }
})();