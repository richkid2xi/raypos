from django import template

register = template.Library()


@register.simple_tag(takes_context=True)
def tenant_has(context, slug):
    """
    Usage: {% tenant_has "wholesale" as has_wholesale %}
           {% if has_wholesale %}...{% endif %}
    """
    request = context.get('request')
    ws = getattr(request, 'workspace', None) if request else None
    if ws is None:
        return False
    return ws.modules.filter(module__slug=slug, enabled=True).exists()


@register.filter
def is_demo(workspace):
    return bool(getattr(workspace, 'is_demo', False))