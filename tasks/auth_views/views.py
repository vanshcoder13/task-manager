from django.contrib import messages
from django.contrib.auth import login, logout
from django.contrib.auth.forms import AuthenticationForm
from django.shortcuts import redirect, render
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_http_methods, require_POST

from tasks.forms import RegisterForm


def get_safe_next_url(request):
    """
    Return the ?next= address only if it points to this same site.
    Otherwise return None. This blocks "open redirect" attacks, where a
    crafted link sends a user to a malicious site right after login.
    """
    next_url = request.POST.get('next') or request.GET.get('next')
    is_safe = next_url and url_has_allowed_host_and_scheme(
        url=next_url,
        allowed_hosts={request.get_host()},
        require_https=request.is_secure(),
    )
    return next_url if is_safe else None


@require_http_methods(['GET', 'POST'])
def register_view(request):
    # A signed-in user does not need the signup page
    if request.user.is_authenticated:
        return redirect('dashboard')

    if request.method == 'POST':
        form = RegisterForm(request.POST)
        if form.is_valid():
            user = form.save()
            # More than one auth backend is configured, so name the one to use
            login(request, user, backend='django.contrib.auth.backends.ModelBackend')
            messages.success(request, f'Welcome, {user.username}! Your account is ready.')
            return redirect('dashboard')
        # Invalid form: errors show under each field in the template,
        # so no extra flash message is needed here.
    else:
        form = RegisterForm()

    return render(request, 'tasks/signup.html', {'form': form})


@require_http_methods(['GET', 'POST'])
def login_view(request):
    # A signed-in user does not need the login page
    if request.user.is_authenticated:
        return redirect('dashboard')

    if request.method == 'POST':
        form = AuthenticationForm(request, data=request.POST)
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            messages.success(request, f'Welcome back, {user.username}!')
            # Go back to the page the user wanted, else the dashboard
            return redirect(get_safe_next_url(request) or 'dashboard')
        # Invalid form: the template shows the error inside the form.
    else:
        form = AuthenticationForm(request)

    return render(request, 'tasks/login.html', {'form': form})


@require_POST
def logout_view(request):
    # POST only: a plain link must not be able to log a user out
    logout(request)
    messages.info(request, 'You have been signed out.')
    return redirect('home')