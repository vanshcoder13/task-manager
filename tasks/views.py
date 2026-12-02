# ---------- Imports ----------
from django.contrib import messages
from django.contrib.auth import get_user_model, logout, update_session_auth_hash
from django.contrib.auth.decorators import login_required
from django.urls import reverse       
from django.contrib.sessions.models import Session
from django.db.models import Q
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST

from .forms import ProfileUpdateForm, StyledPasswordChangeForm, TaskForm
from .models import Task


# ---------- Home (Landing Gatekeeper) ----------
@never_cache
def home(request):
    """
    Gatekeeper:
    - Logged-in user -> Dashboard (URL ke NAAM se redirect)
    - Guest / Logged-out -> Landing Page
    """
    if request.user.is_authenticated:
        # redirect() ko URL ka NAAM dena hai ('dashboard'), template ka path nahi
        return redirect('dashboard')
    return render(request, 'tasks/root.html')


# ---------- Dashboard (Command Center) ----------
@login_required   # logged-out user ko /login/?next=... par bhej deta hai
@never_cache      # back button se purana cached page na dikhe
def dashboard(request):
    return render(request, 'tasks/home.html')


# ---------- Task list ----------
@login_required
@never_cache
def task_list(request):
    # Sirf IS user ke tasks (doosre users ke kabhi nahi aayenge)
    user_tasks = Task.objects.filter(user=request.user)

    # Search/filter ke liye alag list; counts ke liye user_tasks wahi rehta hai
    tasks = user_tasks.order_by('deadline')

    # GET parameters (?q=...&status=...&priority=...)
    query = request.GET.get('q', '').strip()
    status = request.GET.get('status', '')
    priority = request.GET.get('priority', '')

    # Text search: title ya description mein
    if query:
        tasks = tasks.filter(
            Q(title__icontains=query) | Q(description__icontains=query)
        )

    # Sirf valid values hi filter mein jaayein
    if status in ('P', 'C'):
        tasks = tasks.filter(status=status)
    if priority in ('H', 'M', 'L'):
        tasks = tasks.filter(priority=priority)

    now = timezone.now()
    context = {
        'tasks': tasks,
        'now': now,
        # Counts bhi sirf is user ke tasks ke (filter se pehle wali list se)
        'total': user_tasks.count(),
        'pending': user_tasks.filter(status='P').count(),
        'completed': user_tasks.filter(status='C').count(),
        'overdue': user_tasks.filter(status='P', deadline__lt=now).count(),
        'query': query,
        'selected_status': status,
        'selected_priority': priority,
    }
    return render(request, 'tasks/task_list.html', context)


# ---------- Add task ----------
@login_required
@never_cache
def add_task(request):
    if request.method == 'POST':
        form = TaskForm(request.POST)
        if form.is_valid():
            # commit=False: task banao par abhi database mein mat daalo
            task = form.save(commit=False)
            # Owner server khud lagata hai, user form se nahi chun sakta
            task.user = request.user
            task.save()
            messages.success(request, 'Task created successfully.')
            return redirect('task_list')
    else:
        form = TaskForm()
    return render(request, 'tasks/add_task.html', {'form': form})


# ---------- Edit task ----------
@login_required
@never_cache
def edit_task(request, id):
    # user=request.user: doosre ka task ho to 404 (kuch leak nahi hota)
    task = get_object_or_404(Task, id=id, user=request.user)
    if request.method == 'POST':
        form = TaskForm(request.POST, instance=task)
        if form.is_valid():
            form.save()
            messages.success(request, 'Task updated successfully.')
            return redirect('task_list')
    else:
        form = TaskForm(instance=task)
    return render(request, 'tasks/edit_task.html', {'form': form})


# ---------- Delete task ----------
@login_required
@require_POST   # delete sirf POST se, link khulne se nahi
@never_cache
def delete_task(request, id):
    # Sirf apna task milta hai; doosre ka ya na-maujood task -> None
    task = Task.objects.filter(id=id, user=request.user).first()

    if task is None:
        messages.info(request, 'That task was already deleted.')
        return redirect('task_list')

    task.delete()
    messages.success(request, 'Task deleted successfully.')
    return redirect('task_list')


# ---------- Settings: ek hi page (tabs: Profile / Password / Sessions) ----------
# ---------- Settings: ek hi page (tabs: Profile / Password / Sessions / Delete) ----------
@login_required
@never_cache
def account_settings(request):
    # request.user ki ALAG copy: galat data par navbar/hero ka naam na badle
    profile_user = get_user_model().objects.get(pk=request.user.pk)

    profile_form = ProfileUpdateForm(instance=profile_user)
    password_form = StyledPasswordChangeForm(request.user)
    delete_error = ''

    # Kaunsa tab khula dikhe: galti aaye to wahi tab, warna Profile
    active_tab = 'profile'

    if request.method == 'POST':
        form_type = request.POST.get('form_type')

        if form_type == 'profile':
            profile_form = ProfileUpdateForm(request.POST, instance=profile_user)
            if profile_form.is_valid():
                profile_form.save()
                messages.success(request, 'Profile updated.')
                return redirect(f"{reverse('account_settings')}#profile")

        elif form_type == 'password':
            active_tab = 'password'
            password_form = StyledPasswordChangeForm(request.user, request.POST)
            if password_form.is_valid():
                user = password_form.save()
                # Password badalne par session invalid hota hai, ye login bacha leta hai
                update_session_auth_hash(request, user)
                messages.success(request, 'Password changed.')
                return redirect(f"{reverse('account_settings')}#password")

        elif form_type == 'delete':
            active_tab = 'delete'
            # Sirf sahi password par hi account delete hoga
            if request.user.check_password(request.POST.get('confirm_password', '')):
                user = request.user      # logout se pehle user pakad lo
                logout(request)          # session saaf
                user.delete()            # user + uske tasks (CASCADE) delete
                messages.info(request, 'Your account has been deleted.')
                return redirect('login')
            delete_error = 'Incorrect password. Account was not deleted.'

    context = {
        'profile_form': profile_form,
        'password_form': password_form,
        'delete_error': delete_error,
        'active_tab': active_tab,
        'task_count': Task.objects.filter(user=request.user).count(),
        'session_expires': request.session.get_expiry_date(),
    }
    return render(request, 'tasks/settings_home.html', context)

# ---------- Settings: Password (purana alag page, Step 5 mein hatega) ----------
@login_required
@never_cache
def change_password(request):
    if request.method == 'POST':
        form = StyledPasswordChangeForm(request.user, request.POST)
        if form.is_valid():
            user = form.save()
            # Password badalne par session invalid hota hai, ye usse bacha leta hai
            update_session_auth_hash(request, user)
            messages.success(request, 'Password changed.')
            return redirect('change_password')
    else:
        form = StyledPasswordChangeForm(request.user)
    return render(request, 'tasks/settings_password.html', {'form': form})


# ---------- Settings: Sessions (purana alag page, Step 5 mein hatega) ----------
@login_required
@never_cache
def sessions_page(request):
    return render(request, 'tasks/settings_sessions.html', {
        'session_expires': request.session.get_expiry_date(),
    })


@login_required
@require_POST   # logout sirf POST se
def logout_all(request):
    """Is user ke saare active sessions delete: har device se logout."""
    user_id = str(request.user.pk)
    for session in Session.objects.filter(expire_date__gte=timezone.now()):
        if session.get_decoded().get('_auth_user_id') == user_id:
            session.delete()
    logout(request)   # current request ko bhi saaf karo
    messages.info(request, 'You have been signed out on all devices.')
    return redirect('login')

# ---------- Mark task complete / pending (toggle) ----------
@login_required
@require_POST   # status badalna POST se hi, link khulne se nahi
@never_cache
def toggle_task(request, id):
    # user=request.user: doosre ka task ho to 404
    task = get_object_or_404(Task, id=id, user=request.user)

    # Complete hai to wapas pending, warna complete
    task.status = 'P' if task.status == 'C' else 'C'
    task.save(update_fields=['status'])   # sirf status column update, baaki chhua nahi

    if task.status == 'C':
        messages.success(request, 'Task marked as completed.')
    else:
        messages.info(request, 'Task moved back to pending.')
    return redirect('task_list')