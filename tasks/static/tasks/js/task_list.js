/* =====================================================================
   task_list.js - sirf Task List page ki JavaScript
   Kaam: greeting, count-up, quick find, sort, view toggle, delete popup,
         keyboard shortcuts, back-to-top.
   Server (Django) ka filter alag hai, ye sab browser mein hota hai.
   ===================================================================== */

(function () {
    'use strict';                                    // galtiyan jaldi pakadne ke liye

    // ---------- Chhote helpers ----------
    const $ = (id) => document.getElementById(id);   // id se element lena
    const root = $('tl');
    if (!root) return;                               // is page pe list nahi hai to kuch mat karo

    const stack = $('tlStack');
    const shownEl = $('tlShown');
    const noMatch = $('tlNoMatch');
    const dialog = $('tlDialog');
    let onlyOverdue = false;                         // overdue filter chalu hai ya nahi

    // localStorage kabhi block ho sakta hai (private mode), isliye try/catch
    const save = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* ignore */ } };
    const load = (key) => { try { return localStorage.getItem(key); } catch (e) { return null; } };

    // Saare task cards ek array mein (sort aur filter ke liye)
    const items = () => Array.from(stack.querySelectorAll('.tl-item'));

    // ---------- 1) Greeting: user ke apne time ke hisaab se ----------
    const hour = new Date().getHours();
    $('tlGreet').textContent =
        (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening') + '!';
    $('tlDate').textContent = new Date().toLocaleDateString(undefined, {
        weekday: 'long', day: 'numeric', month: 'long'
    });

    // ---------- 2) Stat numbers 0 se upar tak ginte hain ----------
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) {
        document.querySelectorAll('[data-count]').forEach((el) => {
            const end = Number(el.dataset.count) || 0;
            const start = performance.now();
            (function step(now) {
                const progress = Math.min((now - start) / 700, 1);   // 0 se 1, 700ms mein
                el.textContent = Math.round(end * progress);
                if (progress < 1) requestAnimationFrame(step);       // abhi pura nahi hua to agla frame
            })(start);
        });
    }

    // ---------- 3) Quick find + overdue filter ----------
    function applyFilters() {
        const query = $('tlFind').value.trim().toLowerCase();
        let visible = 0;

        items().forEach((el) => {
            const textOk = !query || (el.dataset.title + ' ' + el.dataset.desc).includes(query);
            const overdueOk = !onlyOverdue || el.dataset.overdue === '1';
            el.hidden = !(textOk && overdueOk);
            if (!el.hidden) visible++;
        });

        shownEl.textContent = visible;
        noMatch.hidden = !(visible === 0 && items().length > 0);   // sirf tab jab tasks hain par match nahi
    }
    $('tlFind').addEventListener('input', applyFilters);

    // Overdue button aur Overdue tile dono ek hi cheez karte hain
    function setOverdue(value) {
        onlyOverdue = value;
        $('tlOver').setAttribute('aria-pressed', String(value));
        $('tlOver').classList.toggle('active', value);
        $('tlOverTile').classList.toggle('on', value);
        applyFilters();
    }
    $('tlOver').addEventListener('click', () => setOverdue(!onlyOverdue));
    $('tlOverTile').addEventListener('click', () => setOverdue(!onlyOverdue));

    // ---------- 4) Sorting: cards ko naye order mein lagana ----------
    const sorters = {
        default: (a, b) => a.dataset.idx - b.dataset.idx,                      // server wala order
        soon:    (a, b) => a.dataset.deadline - b.dataset.deadline,            // nazdeek deadline pehle
        late:    (a, b) => b.dataset.deadline - a.dataset.deadline,            // door deadline pehle
        prio:    (a, b) => b.dataset.prio - a.dataset.prio,                    // High (3) pehle
        az:      (a, b) => a.dataset.title.localeCompare(b.dataset.title)      // A se Z
    };
    function sortBy(mode) {
        const compare = sorters[mode] || sorters.default;
        items().sort(compare).forEach((el) => stack.appendChild(el));         // appendChild purani jagah se hata ke naye order mein lagata hai
        save('tl-sort', mode);
    }
    $('tlSort').addEventListener('change', (e) => sortBy(e.target.value));

    // ---------- 5) List / Grid view (yaad rakhta hai) ----------
    function setView(view) {
        stack.classList.toggle('grid', view === 'grid');
        $('tlGrid').classList.toggle('on', view === 'grid');
        $('tlList').classList.toggle('on', view !== 'grid');
        save('tl-view', view);
    }
    $('tlList').addEventListener('click', () => setView('list'));
    $('tlGrid').addEventListener('click', () => setView('grid'));

    // Page khulte hi pichhli pasand lagao
    setView(load('tl-view') || 'list');
    const savedSort = load('tl-sort');
    if (savedSort && sorters[savedSort]) {
        $('tlSort').value = savedSort;
        sortBy(savedSort);
    }

    // ---------- 6) Delete popup ----------
    // Click delegation: ek hi listener sab delete buttons ke liye
    document.addEventListener('click', (e) => {
        const button = e.target.closest('.tl-del');
        if (!button) return;                         // delete button nahi tha

        const url = button.dataset.url;
        const title = button.dataset.title;

        if (typeof dialog.showModal === 'function') {
            $('tlDelForm').action = url;             // form ka POST address
            $('tlDlgTitle').textContent = title;
            dialog.showModal();
        } else if (confirm('Delete "' + title + '"?')) {
            // Purana browser: <dialog> nahi, to confirm() se kaam chalao
            $('tlDelForm').action = url;
            $('tlDelForm').submit();
        }
    });
    $('tlCancel').addEventListener('click', () => dialog.close());
    // Popup ke bahar (dhundhle hisse pe) click karne se bhi band
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

    // ---------- 7) Keyboard shortcuts: "/" quick find, "n" naya task ----------
    document.addEventListener('keydown', (e) => {
        const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
        if (typing || dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;   // typing ya popup mein shortcut band

        if (e.key === '/') { e.preventDefault(); $('tlFind').focus(); }
        if (e.key === 'n') { window.location.href = root.dataset.addUrl; }
    });

    // ---------- 8) Back-to-top button: 400px scroll ke baad dikhe ----------
    const topBtn = $('tlTop');
    window.addEventListener('scroll', () => { topBtn.hidden = window.scrollY < 400; }, { passive: true });
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();