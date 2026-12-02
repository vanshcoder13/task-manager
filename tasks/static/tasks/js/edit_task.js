/* =====================================================================
   edit_task.js - Edit Task page ki JavaScript
   Kaam: live banner (rang, naam, chips), live countdown, title counter,
         unsaved badge, Mark completed, Reset, Ctrl+S, delete popup.
   Save aur validation Django karta hai, ye sirf convenience hai.
   ===================================================================== */

   

(function () {
    'use strict';

    const $ = (id) => document.getElementById(id);   // id se element lena
    const form = $('efForm');
    if (!form) return;                               // is page pe form nahi hai to kuch mat karo

    // Django ke default ids: id_<field name>
    const title = $('id_title');
    const prio = $('id_priority');
    const status = $('id_status');
    const deadline = $('id_deadline');

    const hero = $('efHero');
    const card = $('efCard');
    const heroTitle = $('efHeroTitle');
    const heroPrio = $('efHeroPrio');
    const heroStatus = $('efHeroStatus');
    const heroDue = $('efHeroDue');
    const dueChip = $('efDueChip');
    const count = $('efCount');
    const dirtyBadge = $('efDirty');
    const doneBtn = $('efDone');
    const dialog = $('efDialog');

    const PRIO = { H: 'High', M: 'Medium', L: 'Low' };
    const STAT = { P: 'Pending', C: 'Completed' };

    // ---------- 1) Time ko "2d 3h" jaisa chhota text banana ----------
    function human(ms) {
        const mins = Math.floor(Math.abs(ms) / 60000);
        const d = Math.floor(mins / 1440);            // 1 din = 1440 minute
        const h = Math.floor((mins % 1440) / 60);
        const m = mins % 60;
        if (d > 0) return d + 'd ' + h + 'h';
        if (h > 0) return h + 'h ' + m + 'm';
        return m + 'm';
    }

    // ---------- 2) Live countdown ----------
    function renderDue() {
        let text;
        let over = false;

        if (status.value === 'C') {
            text = 'Completed';
        } else {
            const t = new Date(deadline.value);       // datetime-local ki value apne local time mein padhi jati hai
            if (!deadline.value || isNaN(t)) {
                text = 'Set a deadline';
            } else {
                const diff = t - Date.now();
                over = diff < 0;
                text = (over ? 'Overdue by ' : 'Due in ') + human(diff);
            }
        }
        heroDue.textContent = text;
        dueChip.classList.toggle('ef-over', over);
    }

    // ---------- 3) Priority ke hisaab se banner aur card ka rang ----------
    function paintPriority() {
        [hero, card].forEach((el) => {
            el.classList.remove('ef-prio-H', 'ef-prio-M', 'ef-prio-L');
            el.classList.add('ef-prio-' + prio.value);   // value H, M ya L hoti hai
        });
    }

    // ---------- 4) Sab kuch ek sath refresh (banner, chips, counter, button) ----------
    function refreshAll() {
        paintPriority();
        heroTitle.textContent = title.value.trim() || 'Untitled task';
        heroPrio.textContent = PRIO[prio.value] || '';
        heroStatus.textContent = STAT[status.value] || '';
        renderDue();

        const max = title.maxLength > 0 ? title.maxLength : 200;   // Django ka max_length yahin mil jata hai
        count.textContent = title.value.length + '/' + max;

        doneBtn.hidden = status.value === 'C';        // pehle se completed ho to button chhupao
    }

    // ---------- 5) Kuch bhi badle to: refresh + "Unsaved changes" badge ----------
    function onChange() {
        refreshAll();
        dirtyBadge.hidden = false;
    }
    form.addEventListener('input', onChange);
    form.addEventListener('change', onChange);

    // ---------- 6) Quick actions ----------
    // Mark as completed: status ko C karo (save Update dabane pe hota hai)
    doneBtn.addEventListener('click', () => {
        status.value = 'C';
        status.dispatchEvent(new Event('change', { bubbles: true }));
    });

    // Reset: page khulte waqt ki values wapas
    $('efReset').addEventListener('click', () => {
        form.reset();
        // reset ke baad values ek tick baad update hoti hain, isliye thoda ruk ke refresh
        setTimeout(() => { refreshAll(); dirtyBadge.hidden = true; }, 0);
    });

    // Ctrl + S: browser ka "page save" rokkar form submit
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
            e.preventDefault();
            if (typeof form.requestSubmit === 'function') form.requestSubmit();   // submit event bhi chalta hai (main.js lock ke liye)
            else form.submit();
        }
    });

    // ---------- 7) Delete popup ----------
    $('efDelBtn').addEventListener('click', () => {
        if (typeof dialog.showModal === 'function') {
            dialog.showModal();
        } else if (confirm('Delete this task permanently?')) {
            $('efDelForm').submit();                  // purana browser: <dialog> nahi, to confirm() se kaam chalao
        }
    });
    $('efCancel').addEventListener('click', () => dialog.close());
    // Popup ke bahar (dhundhle hisse pe) click karne se bhi band
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

    // ---------- 8) Shuruat: page khulte hi sab bharo, countdown har minute update ----------
    refreshAll();
    setInterval(renderDue, 60000);
})();