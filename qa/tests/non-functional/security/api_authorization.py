#!/usr/bin/env python3
"""Independent RNF02 authorization checks against an isolated QA API."""
from __future__ import annotations

import json
import os
import sys
import time
import uuid
import xml.etree.ElementTree as ET
from pathlib import Path

import requests


API = os.environ.get("QA_API_URL", "http://127.0.0.1:5000/api").rstrip("/")
OUT = Path(os.environ.get("QA_ARTIFACTS", "qa/artifacts/security-local")) / "security"
OUT.mkdir(parents=True, exist_ok=True)
SESSION = requests.Session()
SESSION.trust_env = False


def call(method: str, path: str, **kwargs) -> requests.Response:
    return SESSION.request(method, f"{API}{path}", timeout=15, **kwargs)


def main() -> int:
    if os.environ.get("QA_ISOLATED_DB") != "1":
        raise RuntimeError("La suite de seguridad solo admite una base QA aislada.")
    email = f"security-{uuid.uuid4().hex[:12]}@example.test"
    password = "QA-Security-Only-123!"
    account = call("POST", "/auth/register", json={
        "nombre": "Seguridad QA", "email": email,
        "password": password, "passwordConfirm": password,
    })
    if account.status_code != 201:
        raise RuntimeError(f"No se pudo preparar el cliente QA: HTTP {account.status_code}")
    login = call("POST", "/auth/login", json={"email": email, "password": password})
    if login.status_code != 200:
        raise RuntimeError(f"No se pudo autenticar el cliente QA: HTTP {login.status_code}")
    token = login.json().get("token")
    if not token:
        raise RuntimeError("La respuesta de login no contiene token QA.")
    headers = {"Authorization": f"Bearer {token}"}
    invalid_headers = {"Authorization": "Bearer invalid.qa.token"}
    product_name = f"Producto no autorizado {uuid.uuid4().hex[:10]}"
    product_data = {"nombre": product_name, "precio": "1.00", "stock": "1"}
    cases = []

    def check(name: str, method: str, path: str, expected: int, **kwargs) -> requests.Response:
        start = time.monotonic()
        response = call(method, path, **kwargs)
        body = response.text.lower()
        passed = response.status_code == expected and "password" not in body and "stacktrace" not in body
        cases.append({
            "name": name, "case_id": "TC-NF-SEG-001", "requirement": "RNF02",
            "status": "p" if passed else "f", "expected_http": expected,
            "observed_http": response.status_code,
            "detail": "Respuesta de denegación sin password/stacktrace" if passed else "Estado o contenido de denegación inesperado",
            "seconds": round(time.monotonic() - start, 3),
        })
        return response

    check("perfil_sin_token", "GET", "/auth/perfil", 401)
    check("perfil_token_invalido", "GET", "/auth/perfil", 401, headers=invalid_headers)
    check("cliente_no_crea_producto", "POST", "/productos", 403, headers=headers, data=product_data)
    check("cliente_no_ve_pedidos_admin", "GET", "/pedidos/admin/todos", 403, headers=headers)
    check("cliente_no_ve_usuarios_admin", "GET", "/auth/usuarios", 403, headers=headers)
    catalogue = call("GET", "/productos")
    names = [str(item.get("nombre")) for item in catalogue.json().get("data", [])] if catalogue.status_code == 200 else []
    absent = catalogue.status_code == 200 and product_name not in names
    cases.append({
        "name": "producto_denegado_no_publicado", "case_id": "TC-NF-SEG-001",
        "requirement": "RNF02", "status": "p" if absent else "f",
        "expected_http": 200, "observed_http": catalogue.status_code,
        "detail": "El catálogo no contiene el producto rechazado" if absent else "El catálogo o su estado contradice la denegación",
        "seconds": 0.0,
    })

    payload = {"schema_version": "1.0", "suite": "Seguridad API - autorización RNF02",
               "environment": "QA aislado", "case_id": "TC-NF-SEG-001", "checks": cases,
               "passed": sum(c["status"] == "p" for c in cases), "total": len(cases)}
    (OUT / "results.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    suite = ET.Element("testsuite", name="SecurityApiAuthorization", tests=str(len(cases)),
                       failures=str(len(cases) - payload["passed"]), errors="0", skipped="0")
    for item in cases:
        case = ET.SubElement(suite, "testcase", classname="RNF02.SecurityApiAuthorization",
                             name=item["name"], time=str(item["seconds"]))
        if item["status"] == "f":
            ET.SubElement(case, "failure", message=item["detail"]).text = (
                f"HTTP esperado {item['expected_http']}; observado {item['observed_http']}")
    ET.ElementTree(suite).write(OUT / "junit.xml", encoding="utf-8", xml_declaration=True)
    print(f"Seguridad RNF02: {payload['passed']}/{payload['total']} comprobaciones aprobadas")
    return 0 if payload["passed"] == payload["total"] else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (requests.RequestException, RuntimeError, ValueError, KeyError) as exc:
        print(f"Suite de seguridad bloqueada: {exc}", file=sys.stderr)
        sys.exit(2)
