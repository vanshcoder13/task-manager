from django.conf import settings
from django.db import models


class Task(models.Model):
    # Priority ke options: (database mein jaane wali value, screen par dikhne wala naam)
    PRIORITY_CHOICES = [
        ('H', 'HIGH'),
        ('M', 'MEDIUM'),
        ('L', 'LOW'),
    ]

    # Status ke options
    STATUS_CHOICES = [
        ('P', 'Pending'),
        ('C', 'Completed'),
    ]

    title = models.CharField(max_length=200)        # chhota single-line text (task ka naam)
    description = models.TextField(blank=True)      # lamba text, optional (blank=True)
    deadline = models.DateTimeField()
    priority = models.CharField(max_length=1, choices=PRIORITY_CHOICES, default='M')
    status = models.CharField(max_length=1, choices=STATUS_CHOICES, default='P')

    # Har task ka ek owner hota hai (zaroori field)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,   # Django ka user model (seedha User import nahi karte, best practice)
        on_delete=models.CASCADE,   # user delete ho to uske tasks bhi delete ho jayein
        related_name='tasks',       # user.tasks.all() se uske saare tasks mil jayenge
    )

    def __str__(self):
        return self.title           # admin/shell mein task ka naam dikhega