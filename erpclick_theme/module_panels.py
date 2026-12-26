"""Presentation metadata for native module centers.

Only include real, readable native resources. This module never queries
transactions or changes permissions, workflows, DocTypes or business records.
"""
# (Native DocType, Arabic label, English label, icon). Values are display
# labels only; every destination is independently checked by the caller.
LINKS = {
    "accounting": (
        ("Journal Entry", "القيود اليومية", "Journal Entries", "BookOpen"),
        ("Payment Entry", "سندات الدفع", "Payment Entries", "Wallet"),
        ("Account", "دليل الحسابات", "Chart of Accounts", "List"),
        ("Sales Invoice", "فواتير المبيعات", "Sales Invoices", "FileText"),
        ("Purchase Invoice", "فواتير المشتريات", "Purchase Invoices", "Receipt"),
        ("Cost Center", "مراكز التكلفة", "Cost Centers", "Building2"),
        ("Bank Account", "الحسابات البنكية", "Bank Accounts", "Wallet"),
    ),
    "sales": (
        ("Sales Invoice", "فواتير المبيعات", "Sales Invoices", "FileText"),
        ("Customer", "العملاء", "Customers", "Users"),
        ("Sales Order", "طلبات المبيعات", "Sales Orders", "ShoppingBag"),
        ("Quotation", "عروض الأسعار", "Quotations", "ClipboardList"),
        ("Customer Group", "مجموعات العملاء", "Customer Groups", "Users"),
        ("Price List", "قوائم الأسعار", "Price Lists", "Tags"),
        ("Delivery Note", "إشعارات التسليم", "Delivery Notes", "Truck"),
    ),
    "pos": (
        ("POS Invoice", "فواتير نقاط البيع", "POS Invoices", "FileText"),
        ("POS Profile", "إعدادات نقاط البيع", "POS Profiles", "Settings"),
        ("POS Opening Entry", "فتح الورديات", "POS Opening Entries", "Clock"),
        ("POS Closing Entry", "إغلاق الورديات", "POS Closing Entries", "Receipt"),
    ),
    "buying": (
        ("Purchase Invoice", "فواتير المشتريات", "Purchase Invoices", "Receipt"),
        ("Supplier", "الموردون", "Suppliers", "Users"),
        ("Purchase Order", "طلبات الشراء", "Purchase Orders", "ShoppingBag"),
        ("Supplier Quotation", "عروض أسعار الموردين", "Supplier Quotations", "FileText"),
        ("Purchase Receipt", "إيصالات الاستلام", "Purchase Receipts", "Box"),
        ("Material Request", "طلبات المواد", "Material Requests", "ClipboardList"),
    ),
    "stock": (
        ("Item", "الأصناف", "Items", "Box"),
        ("Warehouse", "المستودعات", "Warehouses", "Building2"),
        ("Stock Entry", "حركات المخزون", "Stock Entries", "ClipboardList"),
        ("Stock Reconciliation", "تسوية المخزون", "Stock Reconciliations", "PackageCheck"),
        ("Item Group", "مجموعات الأصناف", "Item Groups", "Folder"),
        ("Delivery Note", "إشعارات التسليم", "Delivery Notes", "Truck"),
        ("Purchase Receipt", "إيصالات الاستلام", "Purchase Receipts", "Receipt"),
    ),
    "hr": (
        ("Employee", "الموظفون", "Employees", "Users"),
        ("Attendance", "الحضور والانصراف", "Attendance", "CalendarClock"),
        ("Leave Application", "طلبات الإجازة", "Leave Applications", "CalendarDays"),
        ("Job Applicant", "المتقدمون للوظائف", "Job Applicants", "UserRoundSearch"),
        ("Department", "الأقسام", "Departments", "Building2"),
        ("Shift Type", "أنواع الورديات", "Shift Types", "Clock"),
    ),
    "payroll": (
        ("Salary Slip", "قسائم الرواتب", "Salary Slips", "CreditCard"),
        ("Payroll Entry", "مسيرات الرواتب", "Payroll Entries", "Receipt"),
        ("Salary Structure", "هياكل الرواتب", "Salary Structures", "FileText"),
        ("Salary Structure Assignment", "تعيين هياكل الرواتب", "Salary Assignments", "ClipboardList"),
        ("Salary Component", "مكونات الرواتب", "Salary Components", "Wallet"),
    ),
    "crm": (
        ("Lead", "العملاء المحتملون", "Leads", "UserRoundSearch"),
        ("Opportunity", "الفرص", "Opportunities", "TrendingUp"),
        ("Customer", "العملاء", "Customers", "Users"),
        ("Contact", "جهات الاتصال", "Contacts", "UserRound"),
        ("Campaign", "الحملات", "Campaigns", "MessagesSquare"),
    ),
    "manufacturing": (
        ("Work Order", "أوامر التصنيع", "Work Orders", "Factory"),
        ("BOM", "قوائم المواد", "Bills of Materials", "ClipboardList"),
        ("Job Card", "بطاقات التشغيل", "Job Cards", "FileText"),
        ("Production Plan", "خطط الإنتاج", "Production Plans", "CalendarDays"),
        ("Workstation", "محطات العمل", "Workstations", "Wrench"),
    ),
    "projects": (
        ("Project", "المشاريع", "Projects", "FolderKanban"),
        ("Task", "المهام", "Tasks", "ClipboardList"),
        ("Timesheet", "جداول الوقت", "Timesheets", "Clock"),
        ("Project Type", "أنواع المشاريع", "Project Types", "Folder"),
    ),
    "maintenance": (
        ("Maintenance Schedule", "جداول الصيانة", "Maintenance Schedules", "CalendarDays"),
        ("Maintenance Visit", "زيارات الصيانة", "Maintenance Visits", "Wrench"),
        ("Asset Maintenance", "صيانة الأصول", "Asset Maintenance", "PackageCheck"),
    ),
    "healthcare": (
        ("Patient Appointment", "المواعيد", "Appointments", "CalendarDays"),
        ("Patient", "المرضى", "Patients", "Users"),
        ("Patient Encounter", "الزيارات الطبية", "Patient Encounters", "Stethoscope"),
        ("Lab Test", "التحاليل الطبية", "Lab Tests", "FileText"),
        ("Healthcare Practitioner", "الأطباء", "Practitioners", "UserCheck"),
    ),
    "messaging": (),
    "zatca": (
        ("Zatca ERPClick Setting", "إعدادات الفوترة الإلكترونية", "E-invoicing Settings", "Settings"),
        ("ZK ERP Click Setting", "إعدادات الفوترة الإلكترونية", "E-invoicing Settings", "Settings"),
        ("ZK ERP Click Success Log", "سجل الفواتير الناجحة", "Success Log", "PackageCheck"),
        ("ZK ERP Click Event Log", "سجل الأحداث", "Event Log", "FileText"),
    ),
    "users": (
        ("User", "المستخدمون", "Users", "Users"),
        ("Role", "الأدوار", "Roles", "ShieldCheck"),
        ("User Permission", "صلاحيات المستخدم", "User Permissions", "UserCog"),
        ("Role Profile", "ملفات الأدوار", "Role Profiles", "Folder"),
    ),
    "build": (
        ("DocType", "أنواع المستندات", "DocTypes", "FileText"),
        ("Custom Field", "الحقول المخصصة", "Custom Fields", "Settings"),
        ("Print Format", "قوالب الطباعة", "Print Formats", "Printer"),
        ("Workflow", "سير العمل", "Workflows", "Workflow"),
        ("Client Script", "برمجة الواجهة", "Client Scripts", "Hammer"),
        ("Server Script", "برمجة الخادم", "Server Scripts", "Hammer"),
    ),
    "settings": (
        ("System Settings", "إعدادات النظام", "System Settings", "Settings"),
        ("Company", "الشركات", "Companies", "Building2"),
        ("Email Account", "حسابات البريد", "Email Accounts", "Mail"),
        ("Property Setter", "خصائص الحقول", "Property Setters", "Settings"),
    ),
}
# These modules open a work list first, rather than a blank dashboard. Native
# workspace is always retained. POS uses its accessible work list as its
# module center; the actual cashier is a tab and retains the native layout.
LIST_FIRST = {"sales", "pos", "buying", "stock", "hr", "payroll", "crm", "manufacturing", "projects"}
METRIC_MODULES = {"accounting", "sales", "pos", "buying", "stock", "hr", "payroll", "crm",
                  "manufacturing", "projects", "maintenance", "healthcare", "users"}


def build_module_panels(routes, extras, grouped, resolve_doctype, custom_keys=(), workspace_targets=None):
    panels = {}
    roots = {item["id"]: item for item in extras}
    # Categories only exist if the launcher already has a verified route or
    # an independently permitted child Workspace. No phantom modules.
    available = dict.fromkeys([*routes, *roots, *grouped])
    resolved = {}
    for key in available:
        root = roots.get(key)
        main = routes.get(key) or (root or {}).get("route")
        links = []
        seen = set()

        def add(route, ar, en, icon, metric=False):
            if not route or tuple(route) in seen:
                return
            seen.add(tuple(route))
            links.append({"route": route, "ar": ar, "en": en, "icon": icon,
                          "metric": bool(metric and route[0] == "List")})

        # Keep all permitted action destinations from the existing launcher.
        if main:
            if root:
                add(main, root["title_ar"], root["title"], root["icon"])
            elif main[0] == "Workspaces":
                add(main, "نظرة عامة وتقارير", "Overview & Reports", "LayoutDashboard")
        first_list = None
        for doctype, ar, en, icon in LINKS.get(key, ()):
            if doctype not in resolved:
                resolved[doctype] = resolve_doctype(doctype)
            route = resolved[doctype]
            add(route, ar, en, icon, key in METRIC_MODULES)
            if not first_list and route and route[0] == "List":
                first_list = route
        # If main is a native page or a fallback List/Form, preserve it
        # without inventing a duplicate with a different display label.
        if main and tuple(main) not in seen:
            if key == "pos" and len(main) == 1:
                add(main, "فتح نقطة البيع", "Open Point of Sale", "Store")
            else:
                add(main, "فتح الوحدة الرئيسية", "Open Main Module", "LayoutDashboard")
        for entry in grouped.get(key, ()):
            add(entry["route"], entry["title_ar"], entry["title"], entry["icon"])
        # Custom/less common modules have their own configured Workspace
        # screens instead of guessed names. Use only native allowed targets,
        # and keep the Overview link for the rest of the Workspace content.
        if callable(workspace_targets):
            native_workspaces = [link["route"] for link in links if link["route"][0] == "Workspaces"]
            for route in native_workspaces:
                for target in workspace_targets(route):
                    add(target["route"], target["ar"], target["en"], target["icon"])
        if not links:
            continue
        entry = main or links[0]["route"]
        if key in LIST_FIRST and key not in custom_keys and first_list:
            entry = first_list
        panels[key] = {
            "id": key, "entry_route": entry, "links": links,
            "title_ar": root["title_ar"] if root else None,
            "title": root["title"] if root else None,
            "icon": root["icon"] if root else None,
        }
    return panels
