#!/usr/bin/env python3
"""Build the 50-case delivery matrix from the 49-case workbook plus one supplement."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from openpyxl import load_workbook  # read-only extraction; the source workbook is never edited


DATA_WITHOUT_SEPARATE_SOURCE_FIELD = {
    "TC-F-025": "Correo sintético no registrado; contraseña válida y confirmación diferente.",
    "TC-F-021": "Producto Miel QA con stock 5; carrito con una unidad; cantidad solicitada -2.",
    "TC-F-022": "Carrito vacío; producto Miel QA con stock 5; cantidades 1.5 y 2147483648.",
    "TC-F-023": "Dos clientes con un carrito de una unidad cada uno; stock compartido 1.",
    "TC-F-024": "Catálogo QA inicial; precio NaN y stock 2147483648.",
    "TC-NF-REN-003": "Catálogo sintético; perfil k6 stress de solo lectura.",
    "TC-NF-REN-004": "Catálogo sintético; perfil k6 spike de solo lectura.",
    "TC-NF-REN-005": "Catálogo sintético; perfil k6 soak de 100 usuarios virtuales durante 10 minutos.",
}

SUPPLEMENTAL_CASES = [
    (
        "TC-F-026", "", "Requisito nuevo confirmado por usuario · coordinación de pago por WhatsApp "
        "(asociado a HU06; CA por versionar y registrar en TestLink)", "", "",
        "Cliente autenticado; carrito con productos y datos de entrega válidos; número comercial WhatsApp configurado. "
        "Datos: pedido QA; número de pedido y total del servidor; datos personales sintéticos.",
        "El pedido queda registrado; aparece un enlace descriptivo y accesible a WhatsApp en una nueva pestaña con "
        "solicitud de coordinación, productos y total; se omiten datos personales innecesarios; seguimiento sigue "
        "disponible; el pago solo se coordina, no se procesa en el sitio.",
        "Requisito acordado 2026-11-30; sin estado histórico en el libro base.",
    ),
]


def cell(value: object) -> str:
    return str(value or "").strip().replace("\r\n", "\n")


def markdown(value: str) -> str:
    return value.replace("|", "\\|").replace("\n", "<br>")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--catalog", required=True, type=Path)
    parser.add_argument("--current-run", required=True, type=Path)
    parser.add_argument("--run-url", required=True)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    workbook = load_workbook(args.catalog, read_only=True, data_only=True)
    rows = list(workbook["Casos de prueba"].values)
    if len(rows) - 1 != 49:
        raise ValueError(f"Se esperaban 49 casos; se hallaron {len(rows) - 1}")
    matrix_rows = [*rows[1:], *SUPPLEMENTAL_CASES]
    case_count = len(matrix_rows)
    run = json.loads(args.current_run.read_text(encoding="utf-8-sig"))
    results = {item["case_id"]: item for item in run["results"]}
    if len(results) != len(run["results"]):
        raise ValueError("La corrida contiene IDs duplicados")
    manual_ids = {"TC-NF-ACC-003", "TC-NF-ACC-011"}
    catalog_sha256 = hashlib.sha256(args.catalog.read_bytes()).hexdigest()
    run_sha256 = hashlib.sha256(args.current_run.read_bytes()).hexdigest()
    catalog_ids = {cell(row[0]) for row in rows[1:]}
    if set(results) - catalog_ids:
        raise ValueError(f"IDs de CI fuera del catálogo: {sorted(set(results) - catalog_ids)}")
    lines = [
        f"# Matriz integral de {case_count} casos de prueba",
        "",
        f"**Fuente del catálogo:** `{args.catalog.name}` (SHA-256 `{catalog_sha256}`). "
        f"**Resultados por ID:** `{args.current_run.name}` (SHA-256 `{run_sha256}`). "
        f"**Corrida:** {args.run_url}. "
        "El libro aporta 49 casos base; el caso suplementario TC-F-026 registra el requisito WhatsApp acordado. "
        "El resultado obtenido corresponde exclusivamente a esta corrida; los estados del libro fuente son históricos. "
        "La evidencia indicada es un artefacto de la corrida y debe consultarse junto con su commit y entorno QA.",
        "",
        "| ID | Requisito | Precondiciones | Datos | Pasos | Resultado esperado | Resultado obtenido | Evidencia |",
        "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ]
    passed = failed = pending = 0
    for row in matrix_rows:
        case_id = cell(row[0])
        source = cell(row[5])
        if "Datos:" in source:
            preconditions, data = (part.strip() for part in source.split("Datos:", 1))
        else:
            preconditions = source
            data = DATA_WITHOUT_SEPARATE_SOURCE_FIELD.get(case_id, "Datos no especificados en catálogo")
        result = results.get(case_id)
        if result:
            status = result.get("status")
            if status == "p":
                passed += 1
                outcome = "Aprobado en CI. " + cell(result.get("detail"))
            elif status == "f":
                failed += 1
                outcome = "No aprobado en CI. " + cell(result.get("detail"))
            else:
                pending += 1
                outcome = f"Estado CI no concluyente: {status}. " + cell(result.get("detail"))
            evidence = f"[{result.get('tool', 'CI')}]({args.run_url}); `{cell(result.get('evidence'))}`"
        elif case_id in manual_ids:
            pending += 1
            outcome = "Pendiente: salida hablada de Narrador sin acta de ejecución."
            evidence = "[Protocolo de Narrador](PROCEDIMIENTO-NARRADOR.md); acta pendiente"
        else:
            pending += 1
            outcome = "Sin resultado en esta corrida; investigar antes de cerrar."
            evidence = f"[Corrida CI]({args.run_url}); sin artefacto por ID"
        fields = [case_id, cell(row[2]), preconditions, data, cell(row[6]),
                  cell(row[7]), outcome, evidence]
        lines.append("| " + " | ".join(markdown(value) for value in fields) + " |")
    lines.extend(["", f"**Resultado del catálogo:** {passed} aprobados, {failed} no aprobados, "
                  f"{pending} pendientes de {case_count}. Aprobación de ejecutados: "
                  f"{passed}/{passed + failed} si el denominador de ejecutados es positivo.",
                  "", "Los dos casos de Narrador no se aprueban por inferencia de axe, DOM o teclado. "
                  "Defect leakage se mantiene bloqueado sin una liberación productiva observada.", ""])
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text("\n".join(lines), encoding="utf-8")
    print(f"Matriz: {passed} aprobados, {failed} fallidos, {pending} pendientes")


if __name__ == "__main__":
    main()
