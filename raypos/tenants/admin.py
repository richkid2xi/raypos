from django.contrib import admin
from .models import Module, Membership, Workspace, WorkspaceModule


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


class MembershipInline(admin.TabularInline):
    model = Membership
    extra = 0
    autocomplete_fields = ('user',)
    fields = ('user', 'role', 'is_admin', 'is_active', 'joined_at')
    readonly_fields = ('is_admin', 'joined_at')
    show_change_link = True


@admin.register(Workspace)
class WorkspaceAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'owner', 'is_demo', 'created_at', 'demo_expires_at')
    list_filter = ('is_demo', 'created_at')
    search_fields = ('name', 'slug', 'owner__username', 'owner__email')
    readonly_fields = ('created_at',)
    inlines = [MembershipInline, WorkspaceModuleInline]
    autocomplete_fields = ('owner',)


@admin.register(Membership)
class MembershipAdmin(admin.ModelAdmin):
    list_display = ('user', 'workspace', 'role', 'is_admin', 'is_active', 'joined_at')
    list_filter = ('role', 'is_admin', 'is_active', 'workspace')
    search_fields = ('user__username', 'user__email', 'workspace__name', 'workspace__slug')
    autocomplete_fields = ('user', 'workspace')
    readonly_fields = ('is_admin', 'joined_at')
    fields = ('user', 'workspace', 'role', 'is_admin', 'is_active', 'joined_at')