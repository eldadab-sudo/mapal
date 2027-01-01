from django.db import models
from django.conf import settings

class TrialOrder(models.Model):
    live=models.BooleanField(default=False)
    user=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE)
    order=models.CharField(max_length=64,unique=True)
    plan=models.CharField(max_length=12)
    price=models.DecimalField(max_digits=8,decimal_places=2)
    capture=models.CharField(max_length=64,unique=True,null=True)
    capture_requested_at=models.DateTimeField(null=True)
    void_verified_at=models.DateTimeField(null=True)
    paid_at=models.DateTimeField(null=True)
    refund_verified_at=models.DateTimeField(null=True)


class RecoveryCode(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    digest = models.CharField(max_length=64, unique=True)
