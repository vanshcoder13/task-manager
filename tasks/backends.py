from django.contrib.auth import get_user_model
from django.contrib.auth.backends import ModelBackend

# Project ka User model (Django ka default User)
UserModel = get_user_model()


class EmailOrUsernameBackend(ModelBackend):
    """
    Login username se ya email se.
    - Pehle username try hota hai (Django ka normal tareeka).
    - Phir, agar input mein '@' hai, to email try hota hai.
    - Ek email par ek se zyada users hon to login refuse hota hai.
    """

    def authenticate(self, request, username=None, password=None, **kwargs):
        # Kuch khaali ho to seedha "pehchaan nahi paya"
        if username is None or password is None:
            return None

        # 1. Normal tareeka: username + password (ModelBackend ka apna kaam)
        user = super().authenticate(request, username=username, password=password, **kwargs)
        if user is not None:
            return user

        # 2. Email sirf tab try karo jab '@' ho (warna wo email ho hi nahi sakta)
        if '@' not in username:
            return None

        # Email chhota/bada akshar ignore karke dhundo. [:2] se ek hi query mein
        # sirf 2 users aate hain, hume bas itna jaanna hai ki 0, 1 ya zyada hain
        users = list(UserModel.objects.filter(email__iexact=username.strip())[:2])

        # 0 ya 2+ users: login refuse (2+ mein pata nahi kaun sa asli user hai)
        if len(users) != 1:
            # Dummy hash: "email mila ya nahi" response time se pata na chale
            UserModel().set_password(password)
            return None

        user = users[0]

        # Password sahi ho aur account active ho (is_active=True), tabhi login
        if user.check_password(password) and self.user_can_authenticate(user):
            return user

        return None