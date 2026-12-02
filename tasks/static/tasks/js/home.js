/**
 * ==========================================================================
 * Project: Django Task Manager Pro - Enterprise Edition
 * File: tasks/static/tasks/js/home.js
 * Modules:
 *   1. System-Wide Dark Mode Sync (localStorage + html attribute)
 *   2. Real-Time Hardware Clock (IST/Local)
 *   3. Smooth 60fps Numerical Count-Up Animation
 * ==========================================================================
 */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', initHomeExperience);

  function initHomeExperience() {
    // -------------------------------------------------------------
    // 1. Dual-Theme Toggle Engine (Syncs Globally)
    // -------------------------------------------------------------
    const themeBtn = document.getElementById('hmThemeToggle');
    const themeIcon = document.getElementById('hmThemeIcon');
    const themeText = document.getElementById('hmThemeText');

    function syncThemeUI(theme) {
      if (!themeBtn) return;
      if (theme === 'dark') {
        if (themeIcon) themeIcon.className = 'bi bi-sun-fill text-warning';
        if (themeText) themeText.textContent = 'Light Mode';
      } else {
        if (themeIcon) themeIcon.className = 'bi bi-moon-stars-fill text-primary';
        if (themeText) themeText.textContent = 'Dark Mode';
      }
    }

    // Initialize state
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    syncThemeUI(currentTheme);

    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        const active = document.documentElement.getAttribute('data-theme') || 'light';
        const nextTheme = active === 'dark' ? 'light' : 'dark';

        document.documentElement.setAttribute('data-theme', nextTheme);
        localStorage.setItem('tm_theme', nextTheme);
        syncThemeUI(nextTheme);
      });
    }

    // -------------------------------------------------------------
    // 2. Real-time Indian/Local Time Display
    // -------------------------------------------------------------
    const clockEl = document.getElementById('hmClock');
    function updateClock() {
      if (!clockEl) return;
      const now = new Date();
      clockEl.textContent = now.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
    }
    setInterval(updateClock, 1000);
    updateClock();

    // -------------------------------------------------------------
    // 3. Dynamic Precision Greeter
    // -------------------------------------------------------------
    const greeterEl = document.getElementById('hmGreeter');
    if (greeterEl) {
      const hr = new Date().getHours();
      let msg = 'Good morning';
      if (hr >= 12 && hr < 17) msg = 'Good afternoon';
      else if (hr >= 17 && hr < 22) msg = 'Good evening';
      else if (hr >= 22 || hr < 5) msg = 'Engineering through the night';
      greeterEl.textContent = `${msg}, Vansh`;
    }

    // -------------------------------------------------------------
    // 4. Smooth 60FPS Metric Counter
    // -------------------------------------------------------------
    const counters = document.querySelectorAll('.hm-stat-counter');
    counters.forEach((counter) => {
      const target = parseFloat(counter.getAttribute('data-count')) || 0;
      const duration = 1400; // 1.4s
      const startTime = performance.now();

      function animateCount(time) {
        const elapsed = time - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Ease Out Quart algorithm
        const ease = 1 - Math.pow(1 - progress, 4);
        const current = Math.floor(ease * target);

        counter.textContent = current.toLocaleString();

        if (progress < 1) {
          requestAnimationFrame(animateCount);
        } else {
          const suffix = counter.getAttribute('data-suffix') || '';
          counter.textContent = target.toLocaleString() + suffix;
        }
      }

      requestAnimationFrame(animateCount);
    });
  }
})();