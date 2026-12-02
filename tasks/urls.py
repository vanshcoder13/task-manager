from django.urls import path, include
from . import views

urlpatterns = [
    # Main root: guest ko root.html, logged-in ko 'dashboard' par bhejta hai
    path('', views.home, name='home'),

    # Login ke baad ka page. Naam 'dashboard' hi redirect('dashboard') mein use hota hai
    path('home/', views.dashboard, name='dashboard'),

    # Authentication Routes (signup/, login/, logout/)
    path('', include('tasks.auth_views.auth_urls')),

    # Account settings (NAYI LINE)
    path('account/', views.account_settings, name='account_settings'),

    # Task Management Routes
    path('tasks/list/', views.task_list, name='task_list'),
    path('tasks/add/', views.add_task, name='add_task'),
    path('tasks/<int:id>/edit/', views.edit_task, name='edit_task'),
    path('tasks/<int:id>/delete/', views.delete_task, name='delete_task'),
    path('account/password/', views.change_password, name='change_password'),
    path('account/sessions/', views.sessions_page, name='account_sessions'),
    path('account/sessions/logout-all/', views.logout_all, name='logout_all'),
]