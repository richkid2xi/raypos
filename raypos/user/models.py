from django.db import models
from django.contrib.auth.models import User

# Create your models here.

class Role(models.Model):
    title = models.CharField(max_length=100)

    def __str__(self):
        return f'{self.title}'



class Profile(models.Model):
    customer = models.OneToOneField(User, on_delete=models.CASCADE)
    full_name = models.CharField(max_length=100, default='First Family')
    role = models.ForeignKey(Role, on_delete=models.CASCADE, null=True)
    is_Admin = models.BooleanField(default=False)
    address = models.CharField(max_length=200)
    phone = models.CharField(max_length=50)
    image = models.ImageField(default='default.png',
                              upload_to='profile_images')

    def __str__(self):
        return f'{self.customer.username}-Profile'
