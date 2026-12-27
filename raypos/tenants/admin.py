from django.contrib import admin
from .models import Module, Workspace, WorkspaceModule


@admin.register(Module)
class ModuleAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'is_core', 'order')
    list_filter = ('is_core',)
    search_fields = ('name', 'slug')
    ordering = ('order', 'name')
    prepopulated_fields = {'slug': ('name',)}


class WorkspaceModuleInline(admin.TabularInline):
    model = WorkspaceModule
    extra = 0
    autocomplete_fields = ('module',)
    readonly_fields = ('enabled_at',)


@admin.register(Workspace)
class WorkspaceAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'owner', 'is_demo', 'created_at', 'demo_expires_at')
    list_filter = ('is_demo', 'created_at')
    search_fields = ('name', 'slug', 'owner__username', 'owner__email')
    readonly_fields = ('created_at',)
    inlines = [WorkspaceModuleInline]
    autocomplete_fields = ('owner',)