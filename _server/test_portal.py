import secrets
from django.test import TestCase, Client

class PortalTests(TestCase):
    def test_signup(self):
        password = secrets.token_urlsafe(22)
        data = dict(username="demo", password1=password,password2=password)
        self.assertEqual(self.client.post("/signup/",data).status_code,200)
        self.assertEqual(self.client.get("/").status_code,302)
        data["adult"]="on"
        self.assertRedirects(self.client.post("/signup/",data),"/")
        self.assertContains(self.client.get("/"),"demo")
        self.assertEqual(Client().get("/").status_code,302)
        self.assertEqual(Client(enforce_csrf_checks=True).post("/signup/",data).status_code,403)
        self.assertEqual(self.client.get("/logout/").status_code,405)
        self.client.post("/logout/")
        self.assertEqual(self.client.get("/").status_code,302)
        self.assertEqual(self.client.post("/signup/",data).status_code,200)
        self.assertRedirects(self.client.post("/login/",dict(username="demo",password=password)),"/")
