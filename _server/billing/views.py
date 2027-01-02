from uuid import uuid4
from urllib.parse import urlsplit, parse_qs, quote
from django.db import IntegrityError
import requests
from django.conf import settings
from django.contrib.auth.decorators import login_required
from django.http import HttpResponse, Http404
from django.shortcuts import redirect, render, get_object_or_404
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST,require_http_methods
from .models import TrialOrder

def api():
    return 'https://api-m.paypal.com' if settings.LIVE else 'https://api-m.sandbox.paypal.com'

PLANS={'day':'29.00','month':'99.00','year':'699.00'}

def enabled():
    if settings.LIVE and not (settings.TERMS_URL.startswith("https://") and
            all((settings.LESSONS / file).is_file() for file in settings.ASSETS)):
        return False
    return all((settings.PAYPAL_ID,settings.PAYPAL_SECRET,settings.PAYPAL_SELLER))

def access_token():
    auth=requests.post(api()+'/v1/oauth2/token',auth=(settings.PAYPAL_ID,settings.PAYPAL_SECRET),
                       data={'grant_type':'client_credentials'},timeout=8,allow_redirects=False)
    auth.raise_for_status()
    return auth.json()["access_token"]

def call(path,body,key):
    headers={"Authorization":"Bearer "+access_token(),'PayPal-Request-Id':key,
             'Prefer':'return=representation'}
    result=requests.post(api()+'/v2/checkout/orders'+path,json=body,headers=headers,
                         timeout=12,allow_redirects=False)
    result.raise_for_status()
    return result.json()

def lookup_order(order_id):
    response = requests.get(
        api() + "/v2/checkout/orders/" + quote(order_id, safe=""),
        headers={"Authorization": "Bearer " + access_token()},
        timeout=12, allow_redirects=False)
    if response.status_code != 200:
        raise ValueError("Order lookup failed")
    return response.json()


def unavailable():
    return HttpResponse('התשלום לא אומת. לפני ניסיון נוסף בדקו את מצב העסקה ב־PayPal.',status=503)

@never_cache
@login_required
@require_POST
def create(request):
    plan=request.POST.get('plan')
    if not enabled() or plan not in PLANS:
        raise Http404
    if settings.LIVE and request.POST.get('terms')!='accepted':
        return HttpResponse('נדרש אישור תנאי הרכישה',status=400)
    unit={'amount':{'currency_code':'ILS','value':PLANS[plan]},
          'payee':{'merchant_id':settings.PAYPAL_SELLER}}
    context={'return_url':request.build_absolute_uri('/confirm/'),
             'cancel_url':request.build_absolute_uri('/'),'shipping_preference':'NO_SHIPPING'}
    try:
        data=call('',{'intent':'CAPTURE','purchase_units':[unit],
                      'payment_source':{'paypal':{'experience_context':context}}},str(uuid4()))
        link=next(x['href'] for x in data['links'] if x['rel'] in ('payer-action','approve'))
        dest=urlsplit(link)
        host='www.paypal.com' if settings.LIVE else 'www.sandbox.paypal.com'
        if (dest.netloc!=host or dest.scheme!='https' or dest.path!='/checkoutnow'
                or parse_qs(dest.query).get('token')!=[data['id']]):
            return unavailable()
        if not isinstance(data['id'],str) or not data['id'].isalnum() or len(data['id'])>64:
            return unavailable()
        TrialOrder.objects.create(live=settings.LIVE,user=request.user,order=data['id'],plan=plan,price=PLANS[plan])
        return redirect(link)
    except (requests.RequestException,KeyError,TypeError,ValueError,StopIteration):
        return unavailable()

@never_cache
@login_required
@require_http_methods(['GET','POST'])
def confirm(request, lookup_only=False):
    if not enabled():
        raise Http404
    if lookup_only and request.method != 'POST':
        return HttpResponse(status=405)
    token = request.POST.get('order') if lookup_only else request.GET.get('token')
    order=get_object_or_404(TrialOrder,live=settings.LIVE,user=request.user,order=token)
    if lookup_only and not order.capture_requested_at:
        raise Http404
    context = {'order': order, 'live': settings.LIVE}
    if request.method=='POST' and not order.capture and not order.void_verified_at:
        action = 'lookup' if lookup_only else request.POST.get('action')
        if action not in ('capture', 'lookup') or (not lookup_only and len(request.POST.getlist('action')) != 1):
            return HttpResponse(status=400)
        if settings.LIVE and request.POST.get('order') != order.order:
            return HttpResponse('יש לאשר את ההזמנה המוצגת',status=400)
        try:
            if action == 'lookup':
                data = lookup_order(order.order)
            else:
                # Only the request that atomically records the first attempt may capture.
                claimed = TrialOrder.objects.filter(
                    pk=order.pk, capture__isnull=True, capture_requested_at__isnull=True,
                    void_verified_at__isnull=True, refund_verified_at__isnull=True,
                    paid_at__isnull=True,
                ).update(capture_requested_at=timezone.now())
                if not claimed:
                    order.refresh_from_db()
                    context['uncertain'] = True
                    return render(request, 'confirm.html', context)
                data=call('/'+order.order+'/capture',{},'capture-'+order.order)
            unit,=data['purchase_units']
            if action == 'lookup' and data['status'] == 'VOIDED':
                # A failed request or a declined attempt alone is not a voided order.
                if not (data['id'] == order.order
                        and unit['payee']['merchant_id'] == settings.PAYPAL_SELLER
                        and unit['amount'] == {'currency_code':'ILS','value':str(order.price)}
                        and unit.get('payments', {}) in ({}, {'captures': []})):
                    raise ValueError('Unverified cancellation')
                TrialOrder.objects.filter(pk=order.pk, capture=None, paid_at=None,
                    void_verified_at=None).update(void_verified_at=timezone.now())
                order.refresh_from_db()
                return render(request, 'confirm.html', context)
            payment,=unit['payments']['captures']
            if not (data['id']==order.order and data['status']==payment['status']=='COMPLETED'
                    and unit['payee']['merchant_id']==settings.PAYPAL_SELLER
                    and payment['amount']=={'currency_code':'ILS','value':str(order.price)}
                    and isinstance(payment['id'],str) and 0 < len(payment['id'].strip()) <= 64):
                raise ValueError("Unverified capture")
            TrialOrder.objects.filter(pk=order.pk,capture=None,void_verified_at=None).update(
                capture=payment['id'],paid_at=timezone.now())
            order.refresh_from_db()
        except (requests.RequestException,KeyError,TypeError,ValueError,IntegrityError):
            return render(request, 'confirm.html', {**context, 'uncertain': True}, status=503)
    return render(request,'confirm.html',context)
