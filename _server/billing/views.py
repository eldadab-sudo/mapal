"""Sandbox only. No production endpoints or access grants."""
from uuid import uuid4
from urllib.parse import urlsplit
import requests
from django.conf import settings
from django.contrib.auth.decorators import login_required
from django.http import HttpResponse, Http404
from django.shortcuts import redirect, render, get_object_or_404
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST,require_http_methods
from .models import TrialOrder

API='https://api-m.sandbox.paypal.com'
PLANS={'day':'29.00','month':'99.00','year':'699.00'}

def enabled():
    return all((settings.PAYPAL_ID,settings.PAYPAL_SECRET,settings.PAYPAL_SELLER))

def call(path,body,key):
    auth=requests.post(API+'/v1/oauth2/token',auth=(settings.PAYPAL_ID,settings.PAYPAL_SECRET),
                       data={'grant_type':'client_credentials'},timeout=8,allow_redirects=False)
    auth.raise_for_status()
    headers={'Authorization':'Bearer '+auth.json()['access_token'],'PayPal-Request-Id':key,
             'Prefer':'return=representation'}
    result=requests.post(API+'/v2/checkout/orders'+path,json=body,headers=headers,
                         timeout=12,allow_redirects=False)
    result.raise_for_status()
    return result.json()

def unavailable():
    return HttpResponse('לא התקבל אישור לתשלום הבדיקה. אין הפעלת מנוי.',status=503)

@never_cache
@login_required
@require_POST
def create(request):
    plan=request.POST.get('plan')
    if not enabled() or plan not in PLANS:
        raise Http404
    unit={'amount':{'currency_code':'ILS','value':PLANS[plan]},
          'payee':{'merchant_id':settings.PAYPAL_SELLER}}
    context={'return_url':request.build_absolute_uri('/confirm/'),
             'cancel_url':request.build_absolute_uri('/'),'shipping_preference':'NO_SHIPPING'}
    try:
        data=call('',{'intent':'CAPTURE','purchase_units':[unit],
                      'payment_source':{'paypal':{'experience_context':context}}},str(uuid4()))
        link=next(x['href'] for x in data['links'] if x['rel'] in ('payer-action','approve'))
        if urlsplit(link).netloc!='www.sandbox.paypal.com' or urlsplit(link).scheme!='https':
            return unavailable()
        if not data['id'].isalnum():
            return unavailable()
        TrialOrder.objects.create(user=request.user,order=data['id'],plan=plan,price=PLANS[plan])
        return redirect(link)
    except (requests.RequestException,KeyError,TypeError,ValueError,StopIteration):
        return unavailable()

@never_cache
@login_required
@require_http_methods(['GET','POST'])
def confirm(request):
    if not enabled():
        raise Http404
    order=get_object_or_404(TrialOrder,user=request.user,order=request.GET.get('token'))
    if request.method=='POST' and not order.capture:
        try:
            data=call('/'+order.order+'/capture',{},'capture-'+order.order)
            unit,=data['purchase_units']
            payment,=unit['payments']['captures']
            if not (data['id']==order.order and data['status']==payment['status']=='COMPLETED'
                    and unit['payee']['merchant_id']==settings.PAYPAL_SELLER
                    and payment['amount']=={'currency_code':'ILS','value':str(order.price)}
                    and payment['id']):
                return unavailable()
            TrialOrder.objects.filter(pk=order.pk,capture=None).update(
                capture=payment['id'],paid_at=timezone.now())
            order.refresh_from_db()
        except (requests.RequestException,KeyError,TypeError,ValueError):
            return unavailable()
    return render(request,'confirm.html',{'order':order})
