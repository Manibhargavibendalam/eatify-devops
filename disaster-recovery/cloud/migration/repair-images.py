#!/usr/bin/env python3

import hashlib
from pathlib import Path

from PIL import Image, ImageOps

root = Path(__file__).resolve().parents[3]

uploads = root / "backend/uploads"

output_dir = (
    Path.home() /
    "eatify-backups/cloud/migration/recovered"
)

output_dir.mkdir(parents=True, exist_ok=True)
output_dir.chmod(0o700)

MAX_SIZE = 5 * 1024 * 1024

files = [
    ("1770633979076.jpeg", False),
    ("1770636363240.jpg", True)
]

for filename, resize in files:

    source = uploads / filename
    destination = output_dir / filename

    if destination.exists():
        with Image.open(destination) as existing:
            existing.load()

            if existing.format != "JPEG":
                raise RuntimeError("Existing image is invalid")

        if destination.stat().st_size > MAX_SIZE:
            raise RuntimeError("Existing image is oversized")

        print("Already repaired and validated:", filename)
        continue

    with Image.open(source) as image:

        original_format = image.format
        original_dimensions = image.size

        image.load()

        image = ImageOps.exif_transpose(image)

        if (
            image.mode in ("RGBA", "LA") or
            "transparency" in image.info
        ):
            rgba = image.convert("RGBA")

            background = Image.new(
                "RGB", rgba.size, "white"
            )

            background.paste(
                rgba, mask=rgba.getchannel("A")
            )

            image = background

        else:
            image = image.convert("RGB")

        if resize:
            image.thumbnail(
                (1920, 1920),
                getattr(Image, "Resampling", Image).LANCZOS
            )

        for quality in [90, 85, 80, 75, 65]:

            image.save(
                destination,
                format="JPEG",
                quality=quality,
                optimize=True
            )

            if destination.stat().st_size <= MAX_SIZE:
                break

        else:
            destination.unlink()
            raise RuntimeError(
                f"Could not reduce image size: {filename}"
            )

    destination.chmod(0o600)

    with Image.open(destination) as repaired:

        repaired.verify()

    with Image.open(destination) as repaired:

        repaired.load()

        if repaired.format != "JPEG":
            raise RuntimeError("Invalid output format")

        dimensions = repaired.size

    digest = hashlib.sha256(
        destination.read_bytes()
    ).hexdigest()

    print("\nFilename:", filename)
    print("Original format:", original_format)
    print("Repaired format: JPEG")
    print("Original dimensions:", original_dimensions)
    print("Repaired dimensions:", dimensions)
    print("Original bytes:", source.stat().st_size)
    print("Repaired bytes:", destination.stat().st_size)
    print("SHA256:", digest)
    print("Image repair: SUCCESS")

print("\nALL IMAGE REPAIRS: SUCCESS")

