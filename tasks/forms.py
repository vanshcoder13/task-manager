from django import forms
from django.contrib.auth import get_user_model
from django.contrib.auth.forms import PasswordChangeForm, UserCreationForm
from django.utils import timezone

from .models import Task

# Project ka User model (settings.AUTH_USER_MODEL wala)
User = get_user_model()


# ==============================================================================
# 1. REGISTRATION FORM
# ==============================================================================
class RegisterForm(UserCreationForm):
    """
    Signup form (Django ke UserCreationForm par bana).
    Email OPTIONAL hai. Bhara ho to wo unique hona chahiye, taaki email se
    login mein kabhi do accounts ka confusion na ho.
    """
    email = forms.EmailField(
        required=False,
        widget=forms.EmailInput(attrs={'autocomplete': 'email'}),
    )

    class Meta(UserCreationForm.Meta):
        model = User
        fields = ('username', 'email')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        for field in self.fields.values():
            field.widget.attrs.setdefault('class', 'form-control')

    def clean_email(self):
        """
        - Khaali email allowed hai.
        - Email lowercase mein save hota hai.
        - Bhara hua email pehle se kisi aur ka ho to reject.
        """
        email = (self.cleaned_data.get('email') or '').strip().lower()

        if email and User.objects.filter(email__iexact=email).exists():
            raise forms.ValidationError('This email address is already registered.')

        return email


# ==============================================================================
# 2. PROFILE / SETTINGS UPDATE FORM
# ==============================================================================
class ProfileUpdateForm(forms.ModelForm):
    """
    Settings page par username, first name, last name aur email update karne ke liye.
    Email OPTIONAL hai (signup jaisa), taaki bina email wala user bhi
    sirf naam badal sake.
    """
    email = forms.EmailField(
        required=False,
        widget=forms.EmailInput(attrs={
            'class': 'form-control',
            'placeholder': 'name@example.com',
            'autocomplete': 'email',
        }),
    )

    class Meta:
        model = User
        fields = ['username', 'first_name', 'last_name', 'email']
        widgets = {
            'username': forms.TextInput(attrs={
                'class': 'form-control',
                'autocomplete': 'username',
            }),
            'first_name': forms.TextInput(attrs={
                'class': 'form-control',
                'placeholder': 'Enter first name',
                'autocomplete': 'given-name',
            }),
            'last_name': forms.TextInput(attrs={
                'class': 'form-control',
                'placeholder': 'Enter last name',
                'autocomplete': 'family-name',
            }),
        }

    def clean_username(self):
        """
        Chhota/bada akshar ignore karke duplicate check ('Vansh' aur 'vansh'
        alag account na ban jayein). Apna naam exclude hota hai, warna bina
        badlaav ke save par bhi error aata.
        """
        username = self.cleaned_data['username'].strip()

        if User.objects.filter(username__iexact=username).exclude(pk=self.instance.pk).exists():
            raise forms.ValidationError('This username is already taken.')

        return username

    def clean_email(self):
        """
        - Khaali email allowed hai.
        - Lowercase mein save hota hai.
        - Kisi AUR user ka email ho to reject (apna purana email ignore).
        """
        email = (self.cleaned_data.get('email') or '').strip().lower()

        if email and User.objects.filter(email__iexact=email).exclude(pk=self.instance.pk).exists():
            raise forms.ValidationError('This email is already associated with another account.')

        return email


# ==============================================================================
# 3. PASSWORD CHANGE FORM (settings page)
# ==============================================================================
class StyledPasswordChangeForm(PasswordChangeForm):
    """
    Django ka password change form (purana password puchhta hai, aur
    settings.py ke password rules lagata hai). Bas Bootstrap class jodi hai.
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        for field in self.fields.values():
            field.widget.attrs['class'] = 'form-control'


# ==============================================================================
# 4. TASK FORM (add + edit dono)
# ==============================================================================
class TaskForm(forms.ModelForm):
    """
    Task add/edit form. 'user' field jaanbujhkar nahi hai: view use
    request.user se khud set karta hai, user form se kisi aur ko nahi chun sakta.
    """
    class Meta:
        model = Task
        fields = ['title', 'description', 'deadline', 'priority', 'status']
        widgets = {
            'title': forms.TextInput(attrs={
                'class': 'form-control',
                'placeholder': 'e.g. Finish DSA assignment',
                'maxlength': '200',
                'autocomplete': 'off',
            }),
            'description': forms.Textarea(attrs={
                'class': 'form-control',
                'rows': 4,
                'placeholder': 'Optional details and task notes...',
            }),
            'deadline': forms.DateTimeInput(
                attrs={'type': 'datetime-local', 'class': 'form-control'},
                format='%Y-%m-%dT%H:%M',
            ),
            'priority': forms.Select(attrs={'class': 'form-select'}),
            'status': forms.Select(attrs={'class': 'form-select'}),
        }

    def clean_deadline(self):
        """
        Past deadline sirf tab reject hoti hai jab deadline NAYI di gayi ho.
        Isse overdue task ko edit karke 'Completed' mark karna block nahi hota.
        """
        deadline = self.cleaned_data.get('deadline')

        if deadline and 'deadline' in self.changed_data and deadline < timezone.now():
            raise forms.ValidationError('The deadline cannot be in the past.')

        return deadline