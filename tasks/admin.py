from django.contrib import admin
from .models import Task  #!  same app se model import
admin.site.register(Task) #! model ko admin panel mein enable krna
# Register your models here.
