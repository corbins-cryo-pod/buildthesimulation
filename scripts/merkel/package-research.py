"""Package the unmodified research archive for static hosting and random access.

From the project root, pass the path to Merkel-Well-Research.zip. Uses only
Python's standard library. The original ZIP (including its central directory)
is preserved byte for byte. Members are independently decodable DEFLATE streams.
"""
from pathlib import Path
import csv
import hashlib
import io
import json
import struct
import sys
import zipfile


def digest(data):
    return hashlib.sha256(data).hexdigest()


def package(archive, dest, chunk_size=4 * 1024**2):
    root = "Merkel-Well-Research/"
    manifest = root + "Manifest.csv"
    data = archive.read_bytes()
    out = []
    with zipfile.ZipFile(archive) as source:
        rows = csv.DictReader(io.StringIO(source.read(manifest).decode("utf-8-sig")))
        checks = {root + row["file"]: row["sha256"] for row in rows}
        if set(source.namelist()) != set(checks) | {manifest} or len(checks) + 1 != len(source.namelist()):
            raise ValueError("Manifest member mismatch")
        for item in source.infolist():
            path = Path(item.filename)
            if path.is_absolute() or ".." in path.parts or item.compress_type != zipfile.ZIP_DEFLATED:
                raise ValueError(item.filename)
            name = path.relative_to(root).as_posix()
            start = item.header_offset + 30
            filename_len, extra_len = struct.unpack_from("<HH", data, start - 4)
            start += filename_len + extra_len
            sha = digest(source.read(item))
            if item.filename != manifest and sha != checks[item.filename]:
                raise ValueError(f"Invalid hash for {name}")
            out.append([name, start, item.compress_size, item.file_size, sha])

    dest.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(archive) as source:
        for name in ('Investigations.csv', 'Evidence.csv', 'Manifest.csv'):
            (dest / name).write_bytes(source.read(root + name))
    parts = []
    for offset in range(0, len(data), chunk_size):
        raw = data[offset:offset + chunk_size]
        sha = digest(raw)
        filename = f"study-{len(parts):02}-{sha[:12]}.bin"
        (dest / filename).write_bytes(raw)
        parts.append(dict(filename=filename, bytes=len(raw), sha256=sha))
    def write(name, payload):
        (dest / name).write_text(json.dumps(payload, separators=(",", ":")) + "\n", encoding="utf-8")

    write("archive.json", dict(filename=archive.name, bytes=len(data), sha256=digest(data),
                               chunkSize=chunk_size, parts=parts, count=len(out)))
    write("members.json", out)
    print(f"{len(out):,} members, {len(parts)} parts, {len(data):,} bytes · {digest(data)}")


if __name__ == "__main__":
    package(Path(sys.argv[1]), Path("public/innervation/merkel"))
