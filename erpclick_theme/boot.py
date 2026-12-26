"""Expose the theme switch and rebrand only existing native navigation metadata."""
from erpclick_theme.branding import (
    enabled, brand_app_data, brand_desktop_icons, brand_apps,
)


def extend_bootinfo(bootinfo):
    active = enabled()
    bootinfo["erpclick_theme"] = {"replace_desktop": active}
    if "app_data" in bootinfo:
        bootinfo["app_data"] = brand_app_data(bootinfo["app_data"], active)
    if "desktop_icons" in bootinfo:
        bootinfo["desktop_icons"] = brand_desktop_icons(bootinfo["desktop_icons"], active)
    # Some v16 builds populate this after extend_bootinfo; the desk bridge
    # applies the same transformation when the client receives the full boot.
    if isinstance(bootinfo.get("apps_data"), dict):
        info = dict(bootinfo["apps_data"])
        info["apps"] = brand_apps(info.get("apps"), active)
        bootinfo["apps_data"] = info
