from django import forms
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User

from tenants.models import Workspace


RESERVED_SLUGS = {
    'admin', 'app', 'api', 'welcome', 'modules', 'static', 'media',
    'register', 'login', 'logout', 'sales-point', 'cart', 'order',
    'products', 'customers', 'invoice', 'receipt', 'financial-report',
    'onboarding', 'demo', 'convert', 'profile',
}


class OnboardingBusinessForm(UserCreationForm):
    """
    Step 1 — creates the User; the Workspace is created in the view.

    Uses the built-in UserCreationForm so the existing Profile post_save
    signal in user/signals.py fires (same as user.register does today).
    """
    business_name = forms.CharField(
        max_length=120,
        widget=forms.TextInput(attrs={
            'autocomplete': 'organization',
            'placeholder': 'GreenCross Pharmacy',
        }),
    )
    slug = forms.SlugField(
        max_length=80,
        label='Workspace URL',
        help_text='Lowercase letters, numbers, and hyphens only.',
        widget=forms.TextInput(attrs={
            'placeholder': 'greencross',
            'autocomplete': 'off',
        }),
    )
    email = forms.EmailField(
        widget=forms.EmailInput(attrs={
            'autocomplete': 'email',
            'placeholder': 'you@example.com',
        }),
    )

    class Meta:
        model = User
        fields = ['username', 'email', 'password1', 'password2']
        widgets = {
            'username': forms.TextInput(attrs={
                'autocomplete': 'username',
                'placeholder': 'your-username',
            }),
        }

    def clean_slug(self):
        slug = (self.cleaned_data.get('slug') or '').lower()
        if slug in RESERVED_SLUGS:
            raise forms.ValidationError('That workspace URL is reserved. Pick another.')
        if Workspace.objects.filter(slug=slug).exists():
            raise forms.ValidationError('That workspace URL is already taken.')
        return slug

    def clean_username(self):
        username = self.cleaned_data.get('username') or ''
        if User.objects.filter(username__iexact=username).exists():
            raise forms.ValidationError('That username is already taken.')
        return username