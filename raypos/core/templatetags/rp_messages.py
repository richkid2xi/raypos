# core/templatetags/rp_messages.py
import json
from django import template

register = template.Library()


@register.filter
def as_json_messages(messages):
    """Serialize Django messages to a JSON string of [level, text, tags] triples."""
    if not messages:
        return '[]'
    data = []
    for m in messages:
        data.append([m.level, str(m.message), m.tags or ''])
    return json.dumps(data)