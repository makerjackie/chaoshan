"""Remove the distorted generated baskets after hero.py, before adding rigid hand props.

Run after rebuilding marketgranny or marketmom; both detail levels use the same rule.
"""
import gzip, json, struct
from pathlib import Path

root = Path(__file__).resolve().parents[1]
for name, xmax, ymin, ymax in [('marketgranny', -.18, .28, .55), ('marketmom', -.15, .23, .44)]:
    for suffix in ('', '-lo'):
        path = root / 'public' / 'models' / f'hero-{name}{suffix}.bin.gz'
        data = bytearray(gzip.decompress(path.read_bytes()))
        length = struct.unpack_from('<I', data, 4)[0]
        head = json.loads(data[8:8 + length]); part = head['parts'][0]
        payload = bytearray(data[8 + length:]); q = head['quant']
        points = [struct.unpack_from('<hhh', payload, part['position'] + i * 6) for i in range(part['vertices'])]
        indices = struct.unpack_from(f"<{part['indices']}H", payload, part['index'])
        kept = []
        for i in range(0, len(indices), 3):
            tri = indices[i:i+3]
            x = sum(points[v][0] for v in tri) * q / 3
            y = sum(points[v][1] for v in tri) * q / 3
            if not (x < xmax and ymin < y < ymax): kept.extend(tri)
        struct.pack_into(f'<{len(kept)}H', payload, part['index'], *kept)
        removed = (part['indices'] - len(kept)) // 3
        part['indices'] = len(kept)
        encoded = json.dumps(head, separators=(',', ':')).encode()
        encoded += b' ' * (-len(encoded) % 4)
        path.write_bytes(gzip.compress(b'PPL1' + struct.pack('<I', len(encoded)) + encoded + payload, compresslevel=9, mtime=0))
        print(name + suffix, 'removed basket triangles', removed)
