"""Rebuild the Quest canopy from its checked-in WebP, outside the site build.

python -m pip install Pillow==13.0.0 astc-encoder-py==0.1.12 archspec==0.2.9
python scripts/compress-palace-canopy.py

Each KTX1 image is an sRGB ASTC 6x6 block stream in the source orientation.
The gzip envelope is for transport only. The headset never transcodes ASTC.
"""
import gzip
from math import ceil
from pathlib import Path
import struct

from astc_encoder import (
    ASTCConfig, ASTCConfigFlags, ASTCContext, ASTCImage, ASTCProfile,
    ASTCQualityPreset, ASTCSwizzle, ASTCType,
)
from PIL import Image, ImageChops

ASSETS = Path(__file__).resolve().parents[1] / "src" / "assets"
SOURCE = ASSETS / "jungle-canopy.webp"
TARGET = ASSETS / "jungle-canopy.ktx.gz"
CUTOFF = 0.42  # forest-detail.glb canopy material
KTX1 = b"\xabKTX 11\xbb\r\n\x1a\n"


def silhouette(image):
    return image.getchannel("A").point(lambda x: 255 if x >= 255 * CUTOFF else 0)


def encode(image):
    config = ASTCConfig(ASTCProfile.LDR_SRGB, 6, 6, quality=ASTCQualityPreset.THOROUGH,
                        flags=ASTCConfigFlags.USE_APLHA_WEIGHT)
    config.cw_a_weight = 26
    config.a_scale_radius = 1
    ctx = ASTCContext(config)
    swizzle = ASTCSwizzle()
    count = max(image.size).bit_length()
    result = bytearray(KTX1 + struct.pack(
        "<13I", 0x04030201, 0, 1, 0, 0x93D4, 0x1908,
        *image.size, 0, 0, 1, count, 0))
    raw_size = compressed_size = 0
    for level in range(count):
        width, height = (max(1, n >> level) for n in image.size)
        # Pillow's RGBA box filter weights colour by alpha, avoiding dark
        # fringes around fine branches. Keep alpha in linear coverage space.
        mip = image.resize((width, height), Image.Resampling.BOX)
        # Nudge only ambiguous coverage samples away from the hard alpha
        # threshold. This keeps the original pass/fail mask through quantization.
        reference = silhouette(mip)
        cutoff = ceil(255 * CUTOFF)
        mip.putalpha(mip.getchannel("A").point(
            lambda a: min(a, cutoff - 24) if a < cutoff else max(a, cutoff + 24)))
        raw_size += width * height * 4
        pixels = ASTCImage(ASTCType.U8, width, height, data=mip.tobytes())
        blocks = ctx.compress(pixels, swizzle)
        compressed_size += len(blocks)
        decoded = ctx.decompress(blocks, ASTCImage(ASTCType.U8, width, height), swizzle)
        check = Image.frombytes("RGBA", mip.size, decoded.data)
        flips = ImageChops.difference(reference, silhouette(check)).histogram()[255]
        print(f"Mip {level:2d}   {width:4d} × {height:3d}   alpha-test changes {flips}/{width*height}")
        if level == 0 and flips:
            raise ValueError("The compressed canopy must preserve the full-resolution silhouette")
        if flips > max(2, width * height * .01):
            raise ValueError(f"Too many changed alpha-test samples in mip {level}")
        result.extend(struct.pack("<I", len(blocks)))
        result.extend(blocks)
    print(f"Texture bytes including mipmaps   RGBA8 {raw_size:,}   ASTC {compressed_size:,}")
    return gzip.compress(result, compresslevel=9, mtime=0)


if __name__ == "__main__":
    with Image.open(SOURCE) as original:
        payload = encode(original.convert("RGBA"))
    TARGET.write_bytes(payload)
    print(f"Wrote {TARGET.name} ({len(payload):,} bytes)")
