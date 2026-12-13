"""Fail the package build if offline assets, permissions, version, or size diverge."""
import hashlib
import json
import re
from pathlib import Path
import zipfile

BUDGET = 8_000_000  # bytes; the web sources alone compress to about 5.4 MB (December 2026)
out = Path('android-artifacts')
apk = next(out.glob('*.apk'))
web = Path('web')
manifest = []
with zipfile.ZipFile(apk) as archive:
    assert not any(p.startswith('lib/') for p in archive.namelist()), 'Unexpected native libraries'
    for source in sorted(p for p in web.rglob('*') if p.is_file()):
        packed = archive.read('assets/' + source.relative_to(web).as_posix())
        assert packed == source.read_bytes(), f'Asset mismatch: {source}'
        manifest.append({'path': source.as_posix(), 'bytes': len(packed), 'sha256': hashlib.sha256(packed).hexdigest()})
assert apk.stat().st_size < BUDGET, f'APK exceeds {BUDGET} byte budget: {apk.stat().st_size}'
version = re.search(r'^export const VERSION = "(.*)";$', (web / 'core.js').read_text(encoding='utf-8'), re.M).group(1)
metadata = (out / 'apk-metadata.txt').read_text()
assert f"versionName='{version}'" in metadata, f'APK versionName differs from web {version}'
permissions = (out / 'apk-permissions.txt').read_text()
expected_permissions = {"android.permission.INTERNET", "android.permission.ACCESS_NETWORK_STATE"}
assert set(re.findall(r"uses-permission[^:]*: name='([^']+)'", permissions)) == expected_permissions, permissions
(out / 'apk-assets.json').write_text(json.dumps(manifest, indent=2) + '\n')
print(f'APK {version}: {apk.stat().st_size} bytes; {len(manifest)} exact web assets; permissions: {", ".join(sorted(expected_permissions))}; no native libraries')
