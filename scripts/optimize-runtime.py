"""Produce smaller web delivery atlases; retain every original production image."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
output = root / 'assets/runtime'
output.mkdir(exist_ok=True)
before = after = 0
for source in sorted((root / 'assets/generated').glob('*.webp')):
    image = Image.open(source).convert('RGBA')
    limit = 1536 if source.stem == 'hills' else 1024
    image.thumbnail((limit, limit), Image.Resampling.LANCZOS)
    target = output / source.name
    image.save(target, 'WEBP', quality=85, method=6, exact=True)
    before += source.stat().st_size
    after += target.stat().st_size
print(f'Runtime atlases: {before:,} -> {after:,} bytes ({(1-after/before)*100:.1f}% smaller)')
