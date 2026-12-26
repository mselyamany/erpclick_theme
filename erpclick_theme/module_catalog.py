"""Presentation grouping for native, already permission-filtered Workspaces."""
from collections import OrderedDict

# Names are actual Workspace aliases seen in ERPNext / HRMS v16. They carry
# no authorization: the caller only passes Workspaces returned by Frappe.
GROUP_LABELS = {
    "hr": ("HR Setup", "Tenure", "Recruitment", "Shift & Attendance", "Shift and Attendance",
           "Attendance", "Leaves", "Leave", "Performance", "Employee Lifecycle", "Employee",
           "Human Resources Setup", "Onboarding", "Training"),
    "payroll": ("Tax & Benefits", "Tax and Benefits", "Salary", "Salary Structure", "Payroll Setup"),
    "accounting": ("Invoicing", "Payments", "Financial Reports", "Expenses", "Banking",
                   "Accounting Setup", "Accounts Setup", "Taxes", "Dunning", "Cost Center"),
    "build": ("Flow", "Automation", "Printing", "Print", "Customization", "Workflows", "Workflow",
              "Developer", "Customizations"),
    "settings": ("ERPNext Settings", "System", "System Settings", "Integrations", "Email",
                 "Email Settings", "Setup", "Data Import", "System Setup"),
    "sales": ("Sales Setup", "Selling Setup"),
    "buying": ("Buying Setup", "Purchasing Setup"),
    "stock": ("Stock Setup", "Inventory Setup", "Warehouse"),
    "manufacturing": ("Manufacturing Setup",),
    "projects": ("Projects Setup",),
    "crm": ("CRM Setup", "Lead Management"),
    "users": ("Permissions", "User Permissions", "Roles", "Role Permissions"),
}

# These exact module names are safe grouping hints when Frappe flattens a
# child's parent_page in its native sidebar payload.
MODULE_PARENT = {
    "hr": "hr", "human resources": "hr",
    "payroll": "payroll", "accounts": "accounting", "accounting": "accounting",
    "selling": "sales", "sales": "sales", "buying": "buying", "purchasing": "buying",
    "stock": "stock", "inventory": "stock", "manufacturing": "manufacturing",
    "projects": "projects", "crm": "crm", "maintenance": "maintenance",
    "healthcare": "healthcare", "setup": "settings", "core": "settings",
    "automation": "build", "printing": "build", "integrations": "settings", "email": "settings",
}

# Localized labels for the v16/HRMS Workspace names that frequently lack an
# Arabic translation in upstream installations. Preserve real routes.
LABELS = {
    "flow": ("سير العمل", "Workflow"),
    "hr setup": ("إعدادات الموارد البشرية", "HR Setup"),
    "tenure": ("مدة الخدمة الوظيفية", "Tenure"),
    "invoicing": ("الفوترة", "Invoicing"),
    "payments": ("المدفوعات", "Payments"),
    "recruitment": ("التوظيف", "Recruitment"),
    "shift & attendance": ("الورديات والحضور", "Shift & Attendance"),
    "shift and attendance": ("الورديات والحضور", "Shift & Attendance"),
    "attendance": ("الحضور والانصراف", "Attendance"),
    "leaves": ("الإجازات", "Leaves"),
    "leave": ("الإجازات", "Leave"),
    "financial reports": ("التقارير المالية", "Financial Reports"),
    "expenses": ("المصروفات", "Expenses"),
    "performance": ("تقييم الأداء", "Performance"),
    "quality": ("إدارة الجودة", "Quality"),
    "quality management": ("إدارة الجودة", "Quality Management"),
    "tax & benefits": ("الضرائب والمزايا", "Tax & Benefits"),
    "tax and benefits": ("الضرائب والمزايا", "Tax & Benefits"),
    "support": ("الدعم الفني", "Support"),
    "website": ("الموقع الإلكتروني", "Website"),
    "erpnext settings": ("إعدادات ERPClick", "ERPClick Settings"),
    "integrations": ("التكاملات", "Integrations"),
    "automation": ("الأتمتة", "Automation"),
    "printing": ("الطباعة", "Printing"),
    "system": ("النظام", "System"),
    "email": ("البريد الإلكتروني", "Email"),
    "assets": ("الأصول الثابتة", "Assets"),
    "banking": ("البنوك", "Banking"),
    "employee lifecycle": ("دورة حياة الموظف", "Employee Lifecycle"),
    "training": ("التدريب", "Training"),
    "onboarding": ("تهيئة الموظفين", "Onboarding"),
    "salary structure": ("هيكل الرواتب", "Salary Structure"),
    "data import": ("استيراد البيانات", "Data Import"),
    "roles": ("الأدوار والصلاحيات", "Roles"),
    "permissions": ("الصلاحيات", "Permissions"),
    "employee": ("الموظفون", "Employees"),
    "human resources setup": ("إعدادات الموارد البشرية", "Human Resources Setup"),
    "salary": ("الراتب", "Salary"),
    "payroll setup": ("إعدادات الرواتب", "Payroll Setup"),
    "accounting setup": ("إعدادات المحاسبة", "Accounting Setup"),
    "accounts setup": ("إعدادات المحاسبة", "Accounts Setup"),
    "taxes": ("الضرائب", "Taxes"),
    "cost center": ("مراكز التكلفة", "Cost Center"),
    "dunning": ("المطالبة بالسداد", "Dunning"),
    "workflow": ("سير العمل", "Workflow"),
    "workflows": ("سير العمل", "Workflows"),
    "print": ("الطباعة", "Print"),
    "customization": ("التخصيص", "Customization"),
    "customizations": ("التخصيصات", "Customizations"),
    "developer": ("أدوات المطور", "Developer"),
    "system settings": ("إعدادات النظام", "System Settings"),
    "email settings": ("إعدادات البريد الإلكتروني", "Email Settings"),
    "setup": ("الإعدادات", "Setup"),
    "system setup": ("إعداد النظام", "System Setup"),
    "sales setup": ("إعدادات المبيعات", "Sales Setup"),
    "selling setup": ("إعدادات المبيعات", "Selling Setup"),
    "buying setup": ("إعدادات المشتريات", "Buying Setup"),
    "purchasing setup": ("إعدادات المشتريات", "Purchasing Setup"),
    "stock setup": ("إعدادات المخزون", "Stock Setup"),
    "inventory setup": ("إعدادات المخزون", "Inventory Setup"),
    "warehouse": ("المستودعات", "Warehouse"),
    "manufacturing setup": ("إعدادات التصنيع", "Manufacturing Setup"),
    "projects setup": ("إعدادات المشاريع", "Projects Setup"),
    "crm setup": ("إعدادات علاقات العملاء", "CRM Setup"),
    "lead management": ("إدارة العملاء المحتملين", "Lead Management"),
    "user permissions": ("صلاحيات المستخدمين", "User Permissions"),
    "role permissions": ("صلاحيات الأدوار", "Role Permissions"),
}

ICONS = {
    "flow": "Workflow", "hr setup": "UserCog", "tenure": "Clock", "invoicing": "FileText",
    "payments": "Wallet", "recruitment": "UserRoundSearch", "shift & attendance": "CalendarClock",
    "shift and attendance": "CalendarClock", "attendance": "CalendarClock", "leaves": "CalendarDays",
    "leave": "CalendarDays", "financial reports": "ChartNoAxesCombined", "expenses": "Receipt",
    "performance": "ChartNoAxesCombined", "quality": "PackageCheck", "quality management": "PackageCheck",
    "tax & benefits": "Receipt", "tax and benefits": "Receipt", "support": "Headphones",
    "website": "Globe", "erpnext settings": "Settings", "integrations": "Plug",
    "automation": "Zap", "printing": "Printer", "system": "Settings", "email": "Mail",
    "assets": "Building2", "banking": "Wallet", "training": "GraduationCap",
    "data import": "FileUp", "permissions": "ShieldCheck",
}


def normalize(value):
    return " ".join(str(value or "").strip().casefold().split())


def build_workspace_catalog(rows, routes, candidates, translate=None):
    """Return roots and children, with every eligible route represented once.

    A card is never created from a guessed Workspace name. Categories are
    display-only groupings; each child retains its verified native route.
    """
    by_name = OrderedDict((normalize(row["name"]), row) for row in rows)
    owner = {}
    for key, route in routes.items():
        if len(route) == 2 and route[0] == "Workspaces":
            owner.setdefault(normalize(route[1]), key)
    alias_owner = {}
    for key in candidates:
        for kind, name in candidates[key]:
            if kind == "workspace":
                alias_owner.setdefault(normalize(name), key)
    for key, labels in GROUP_LABELS.items():
        for label in labels:
            alias_owner[normalize(label)] = key

    def parent_id(name, stack=()):
        if name in owner:
            return owner[name]
        if name in stack or name not in by_name:
            return None
        row = by_name[name]
        # Honor explicit semantic grouping for native root Workspace aliases.
        for token in (name, normalize(row.get("title"))):
            group = alias_owner.get(token)
            if group and group in candidates:
                return group
        parent = normalize(row.get("parent_page"))
        if parent and parent in by_name and parent != name:
            return parent_id(parent, stack + (name,)) or "workspace:" + str(by_name[parent]["name"])
        group = MODULE_PARENT.get(normalize(row.get("module")))
        if group and group in candidates:
            return group
        return "workspace:" + str(row["name"])

    def item(row):
        original_name = str(row["name"])
        title = str(row.get("title") or original_name)
        token = normalize(title)
        if token not in LABELS and normalize(original_name) in LABELS:
            token = normalize(original_name)
        label_ar, label_en = LABELS.get(token, (None, title))
        if not label_ar:
            label_ar = title
            if callable(translate):
                try:
                    label_ar = translate(title, lang="ar")
                except TypeError:
                    label_ar = translate(title)
        return {"id": "workspace:" + original_name, "title": label_en,
                "title_ar": label_ar, "route": ["Workspaces", original_name],
                "icon": ICONS.get(token, "Folder")}

    roots = []
    children = {}
    known = set(owner)
    for name, row in by_name.items():
        if name in known:
            continue
        entry = item(row)
        group = parent_id(name)
        if group == entry["id"] or not group:
            roots.append(entry)
        else:
            children.setdefault(group, []).append(entry)

    # If a parent is inaccessible or cyclical, keep every allowed route
    # reachable instead of silently dropping the orphan group.
    valid = set(candidates) | {root["id"] for root in roots}
    for group in list(children):
        if group not in valid:
            roots.extend(children.pop(group))
    return roots, children
