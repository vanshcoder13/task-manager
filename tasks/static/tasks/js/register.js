/* ===== register.js: password show/hide (sirf yahi kaam) ===== */

// Page poora load hone ke baad chalao
document.addEventListener('DOMContentLoaded', function () {

    // Saare eye buttons dhundo (class rg-toggle wale: password aur confirm password)
    var buttons = document.querySelectorAll('.rg-toggle');

    buttons.forEach(function (btn) {
        // Button par click hone par ye function chalega
        btn.addEventListener('click', function () {

            // data-target mein us button ke input ki id likhi hai
            var input = document.getElementById(btn.dataset.target);
            // Button ke andar ka eye icon
            var icon = btn.querySelector('i');

            // true agar password abhi chhupa hua hai
            var isHidden = input.type === 'password';

            // Type badlo: chhupa hua -> text (dikhao), warna wapas password
            input.type = isHidden ? 'text' : 'password';
            // Icon badlo
            icon.className = isHidden ? 'bi bi-eye-slash' : 'bi bi-eye';
            // Screen reader ko batao ki ab button kya karega
            btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
        });
    });
});