/* ===== login.js: password show/hide (sirf yahi kaam) ===== */

// Page poora load hone ke baad chalao
document.addEventListener('DOMContentLoaded', function () {

    // Saare eye buttons dhundo (class lg-toggle wale)
    var buttons = document.querySelectorAll('.lg-toggle');

    buttons.forEach(function (btn) {
        // Button par click hone par ye function chalega
        btn.addEventListener('click', function () {

            // data-target mein password input ki id likhi hai
            var input = document.getElementById(btn.dataset.target);
            // Button ke andar ka eye icon
            var icon = btn.querySelector('i');

            // true agar password abhi chhupa hua hai
            var isHidden = input.type === 'password';

            // Type badlo: chhupa hua -> text (dikhao), warna wapas password
            input.type = isHidden ? 'text' : 'password';
            // Icon badlo: dikh raha ho to "slash wali aankh"
            icon.className = isHidden ? 'bi bi-eye-slash' : 'bi bi-eye';
            // Screen reader ko batao ki ab button kya karega
            btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
        });
    });
});