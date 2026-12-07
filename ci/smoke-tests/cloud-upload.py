#!/usr/bin/env python3

import hashlib
import json
import os
import re
import secrets
import uuid
from pathlib import Path
from datetime import datetime, timezone

import requests

os.umask(0o077)

WORK = Path.home() / "eatify-backups/cloud/smoke-test"

WORK.mkdir(parents=True, exist_ok=True)
WORK.chmod(0o700)

IMAGE = WORK / "test-image.png"

VENDOR_URL = "http://127.0.0.1:19082/api"
CUSTOMER_URL = "http://127.0.0.1:19081/api"

RUN_ID = uuid.uuid4().hex[:16]

USERNAME = f"devops-smoke-{RUN_ID}"
EMAIL = f"{USERNAME}@example.invalid"
PASSWORD = secrets.token_urlsafe(32)

FIRM_NAME = f"DEVOPS TEST FIRM {RUN_ID}"
PRODUCT_NAME = f"DEVOPS TEST PRODUCT {RUN_ID}"

REPORT = WORK / f"smoke-test-{RUN_ID}.json"

state = {
    "run_id": RUN_ID,
    "timestamp": datetime.now(timezone.utc).isoformat(),
    "username": USERNAME,
    "email": EMAIL,
    "firm_name": FIRM_NAME,
    "product_name": PRODUCT_NAME,
    "status": "STARTED",
    "resources": {},
    "checks": []
}

session = requests.Session()
session.trust_env = False

def save():
    REPORT.write_text(
        json.dumps(state, indent=2) + "\n"
    )
    REPORT.chmod(0o600)

def check(name, condition):
    if not condition:
        raise RuntimeError(name + ": FAIL")

    state["checks"].append(name)
    save()
    print(name + ": PASS", flush=True)

def api(method, path, expected, **kwargs):

    response = session.request(
        method,
        VENDOR_URL + path,
        timeout=45,
        allow_redirects=False,
        **kwargs
    )

    if response.status_code != expected:
        raise RuntimeError(
            f"{method} {path}: "
            f"HTTP {response.status_code}, "
            f"expected {expected}"
        )

    data = response.json()

    return data

def valid_id(value):
    return isinstance(value, str) and bool(
        re.fullmatch(r"[0-9a-fA-F]{24}", value)
    )

def valid_filename(value):
    return isinstance(value, str) and bool(
        re.fullmatch(
            r"[0-9a-fA-F]{8}-"
            r"[0-9a-fA-F]{4}-"
            r"[0-9a-fA-F]{4}-"
            r"[0-9a-fA-F]{4}-"
            r"[0-9a-fA-F]{12}\.png",
            value
        )
    )

save()

try:

    print("=== PRE-FLIGHT CHECKS ===")
    print("Run ID:", RUN_ID)
    print("Report:", REPORT)

    check("Test image exists", IMAGE.is_file())

    image_data = IMAGE.read_bytes()

    check(
        "Test image size",
        0 < len(image_data) <= 5 * 1024 * 1024
    )

    image_hash = hashlib.sha256(
        image_data
    ).hexdigest()

    state["image_sha256"] = image_hash
    save()

    for name, url in [
        ("Vendor", VENDOR_URL),
        ("Customer", CUSTOMER_URL)
    ]:

        response = session.get(
            url + "/health/ready",
            timeout=20
        )

        check(
            name + " readiness",
            response.status_code == 200
        )

    print("\n=== VENDOR REGISTRATION ===")

    registration = api(
        "POST",
        "/vendor/register",
        201,
        json={
            "username": USERNAME,
            "email": EMAIL,
            "password": PASSWORD
        }
    )

    check(
        "Vendor registration",
        registration.get("success") is True
    )

    print("\n=== VENDOR AUTHENTICATION ===")

    login = api(
        "POST",
        "/vendor/login",
        200,
        json={
            "email": EMAIL,
            "password": PASSWORD
        }
    )

    token = login.get("token")
    vendor_id = login.get("vendorId")

    check(
        "JWT received",
        isinstance(token, str) and bool(token)
    )

    check("Vendor ID valid", valid_id(vendor_id))

    state["resources"]["vendor_id"] = vendor_id
    save()

    headers = {"token": token}

    print("\n=== RESTAURANT CREATION ===")

    firm = api(
        "POST",
        "/firm/addFirm",
        201,
        headers=headers,
        data={
            "firmName": FIRM_NAME,
            "area": "DevOps Test Area",
            "category": "veg",
            "region": "south-indian",
            "offer": "TEST ONLY"
        },
        files={
            "image": (
                "test-image.png",
                image_data,
                "image/png"
            )
        }
    )

    check(
        "Restaurant creation",
        firm.get("success") is True
    )

    firm_id = firm.get("firmId")

    check("Restaurant ID valid", valid_id(firm_id))

    state["resources"]["firm_id"] = firm_id
    save()

    vendor = api(
        "GET",
        f"/vendor/single-vendor/{vendor_id}",
        200
    )

    firms = vendor["vendor"]["firm"]

    check(
        "Vendor restaurant relationship",
        len(firms) == 1 and
        str(firms[0]["_id"]) == firm_id
    )

    firm_image = firms[0].get("image")

    check(
        "Restaurant image filename",
        valid_filename(firm_image)
    )

    state["resources"]["firm_image"] = firm_image
    save()

    print("\n=== PRODUCT CREATION ===")

    product_response = api(
        "POST",
        f"/product/add-product/{firm_id}",
        200,
        headers=headers,
        data={
            "productName": PRODUCT_NAME,
            "price": "1",
            "category": "veg",
            "description": "Temporary DevOps test only",
            "bestSeller": "false"
        },
        files={
            "image": (
                "test-image.png",
                image_data,
                "image/png"
            )
        }
    )

    check(
        "Product creation",
        product_response.get("success") is True
    )

    product = product_response["product"]

    product_id = product.get("_id")
    product_image = product.get("image")

    check(
        "Product ID valid",
        valid_id(product_id)
    )

    state["resources"]["product_id"] = product_id
    save()

    check(
        "Product image filename",
        valid_filename(product_image)
    )

    state["resources"]["product_image"] = product_image
    save()

    check(
        "Unique image object names",
        firm_image != product_image
    )

    print("\n=== PRODUCT RETRIEVAL ===")

    products = api(
        "GET",
        f"/product/{firm_id}/products",
        200
    )

    check(
        "Product available through public API",
        any(
            str(item["_id"]) == product_id
            and item.get("image") == product_image
            for item in products["products"]
        )
    )

    print("\n=== IMAGE INTEGRITY CHECKS ===")

    for name, base_url in [
        ("Customer", CUSTOMER_URL),
        ("Vendor", VENDOR_URL)
    ]:

        for kind, filename in [
            ("Restaurant", firm_image),
            ("Product", product_image)
        ]:

            response = session.get(
                base_url + "/uploads/" + filename,
                timeout=30
            )

            check(
                f"{name} {kind} HTTP 200",
                response.status_code == 200
            )

            check(
                f"{name} {kind} MIME",
                response.headers.get(
                    "Content-Type", ""
                ).split(";")[0] == "image/png"
            )

            check(
                f"{name} {kind} SHA256",
                hashlib.sha256(
                    response.content
                ).hexdigest() == image_hash
            )

    print("\n=== AUTHORIZATION CHECKS ===")

    response = session.post(
        VENDOR_URL + f"/product/add-product/{firm_id}",
        json={},
        timeout=20
    )

    check(
        "Unauthenticated product creation rejected",
        response.status_code == 401
    )

    response = session.post(
        VENDOR_URL + f"/product/add-product/{firm_id}",
        headers={"token": "invalid-smoke-test-token"},
        json={},
        timeout=20
    )

    check(
        "Invalid JWT rejected",
        response.status_code == 403
    )

    state["status"] = "PASSED"
    save()

    print("\n=== SMOKE TEST SUMMARY ===")
    print("Successful checks:", len(state["checks"]))
    print("Vendor ID:", vendor_id)
    print("Restaurant ID:", firm_id)
    print("Product ID:", product_id)
    print("Restaurant image:", firm_image)
    print("Product image:", product_image)
    print("Report:", REPORT)
    print("AUTHENTICATED CLOUD UPLOAD: SUCCESS")

except Exception as error:

    state["status"] = "FAILED"
    state["error_type"] = type(error).__name__

    save()

    print("\nSMOKE TEST FAILED:", str(error))
    print("Preserved recovery inventory:", REPORT)
    raise SystemExit(1)

finally:

    session.close()
