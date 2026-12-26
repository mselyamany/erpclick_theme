import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "erpclick_theme"
PUBLIC = ROOT / "public"
class ReleaseAssets(unittest.TestCase):
    def test_bundles_and_hooks(self):
        files = {
            "js/erpclick_desk.v1.12.4.js": ["icons", "launcher", "module_panel", "module_rail", "invoice_form", "print_toolbar", "interior", "desk_entry"],
            "css/launcher.v1.12.4.css": ["launcher", "interior", "design_system", "invoice_form"],
        }
        for bundle, names in files.items():
            folder, ext = bundle.split("/")[0], bundle.split(".")[-1]
            self.assertEqual((PUBLIC / bundle).read_bytes(), b"".join((PUBLIC / folder / (n + "." + ext)).read_bytes() for n in names))
            self.assertIn(bundle, (ROOT / "hooks.py").read_text())
            self.assertIn(bundle, (PUBLIC / "js/native_desktop.js").read_text())
            self.assertIn(bundle, (ROOT / "diagnostics.py").read_text())
    def test_reference_sizes_and_local_fonts(self):
        css = (PUBLIC / "css/launcher.css").read_text()
        self.assertIn("width:80px;height:80px", css)
        self.assertIn("font-size:15px;font-weight:700", css)
        self.assertIn("font-size:12px;line-height:1.5", css)
        self.assertIn("width:min(100%,925px)", css)
        for weight in ["Regular", "SemiBold", "Bold"]:
            name = f"IBMPlexSansArabic-{weight}.ttf"
            self.assertGreater((PUBLIC / "fonts" / name).stat().st_size, 10000)
            self.assertIn(name, css)
        self.assertTrue((ROOT.parent / "licenses/IBMPlexSansArabic-OFL.txt").is_file())
