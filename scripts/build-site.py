"""Build the static Surge payload without publishing production source images."""
import argparse
import json
import re
from pathlib import Path
import shutil
import subprocess

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('destination', type=Path)
args = parser.parse_args()
target = args.destination.resolve()
if target == root or any(target.is_relative_to(root / folder) for folder in ('assets', 'audio', 'vendor', 'licenses')):
    raise SystemExit('Destination cannot overwrite source folders.')
if target.exists() and any(target.iterdir()):
    raise SystemExit('Destination must be empty; existing files were preserved.')
target.mkdir(parents=True, exist_ok=True)
for pattern in ('*.html', '*.css', '*.js'):
    for source in root.glob(pattern):
        shutil.copy2(source, target / source.name)
# All browser-delivered art uses WebP, SVG and the WOFF2 subset. Preserve the
# original PNG/JPEG/TTF production files in Git; they are not browser resources.
for source in (root / 'assets').rglob('*'):
    if source.is_file() and source.suffix.lower() in {'.webp', '.svg', '.woff2', '.json'}:
        output = target / source.relative_to(root)
        output.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, output)
for folder in ('audio', 'vendor', 'licenses'):
    shutil.copytree(root / folder, target / folder)
(target / 'CNAME').write_text('leafwindow-storybook.surge.sh\n')
commit = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip()
(target / 'deployment.json').write_text(json.dumps({'commit': commit, 'host': 'leafwindow-storybook.surge.sh'}) + '\n')
# Fail before publication if a future change introduces an omitted runtime file.
references = re.findall(r'url\([\'\"]?([^\)\'\"]+)', (root / 'style.css').read_text())
references += re.findall(r'(?:src|href)=[\'\"]([^\'\"]+)', (root / 'index.html').read_text())
missing = [value for value in references if not value.startswith(('http:', 'https:', 'data:', '#')) and not (target / value.split('?')[0]).is_file()]
manifest = json.loads((target / 'audio/manifest.json').read_text())
missing += [entry['file'] for entry in manifest.values() if not (target / entry['file']).is_file()]
for i in range(1, 15):
    page = f'assets/original/{i:02}.webp'
    if not (target / page).is_file():
        missing.append(page)
if missing:
    raise SystemExit('Missing runtime resources: ' + ', '.join(missing))
files = [path for path in target.rglob('*') if path.is_file()]
print(f'Built {len(files)} files, {sum(p.stat().st_size for p in files):,} bytes at {target}')
