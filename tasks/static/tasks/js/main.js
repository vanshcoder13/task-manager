// 1. Back-Forward Cache (bfcache) Fix
window.addEventListener('pageshow', function (event) {
    if (event.persisted) {
        window.location.reload();
    }
});

// 2. Double-Submit Protection
document.addEventListener('submit', function (event) {
    const form = event.target;
    if (form.hasAttribute('data-lock-submit')) {
        const button = form.querySelector('button[type="submit"]');
        if (button) {
            button.disabled = true;
            button.textContent = 'Saving...';
        }
    }
});

// 3. Reliable Bi-Directional Theme Engine
(function () {
    function getStoredTheme() {
        return localStorage.getItem('tm_theme') || 
               (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    }

    function renderTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.setAttribute('data-bs-theme', theme);
        localStorage.setItem('tm_theme', theme);

        const icon = document.getElementById('globalThemeIcon');
        const text = document.getElementById('globalThemeText');

        if (icon && text) {
            if (theme === 'dark') {
                icon.className = 'bi bi-sun-fill text-warning';
                text.textContent = 'Light Mode';
            } else {
                icon.className = 'bi bi-moon-stars-fill text-primary';
                text.textContent = 'Dark Mode';
            }
        }
    }

    // Run immediately when DOM is interactive
    document.addEventListener('DOMContentLoaded', function () {
        const currentTheme = getStoredTheme();
        renderTheme(currentTheme);

        const btn = document.getElementById('globalThemeToggle');
        if (btn) {
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                // Check currently rendered theme directly from DOM
                const active = document.documentElement.getAttribute('data-theme') || 'light';
                const next = (active === 'dark') ? 'light' : 'dark';
                renderTheme(next);
            });
        }
    });
})();