"""
Genera un plan de estudios de ejemplo con el formato exacto que acepta el importador
(POST /api/plan/upload): primera hoja, fila 1 de encabezado y las columnas

    A Año | B Cuatrimestre | C Código | D Materia | E Correlativas

- Año: entero desde 1.
- Cuatrimestre: 1, 2 o "Anual" (vacío también se toma como anual).
- Código: único dentro del plan. Se guarda como texto para conservar ceros a la izquierda.
- Correlativas: códigos separados por coma o punto y coma; "-" o vacío si no tiene.

La misma plantilla se descarga desde la app (GET /api/planes/plantilla-excel).

Uso:
    pip install openpyxl
    python generate_excel.py [archivo_salida.xlsx]
"""
import sys

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

ENCABEZADO = ["Año", "Cuatrimestre", "Código", "Materia", "Correlativas"]
ANCHOS = {"A": 8, "B": 14, "C": 10, "D": 42, "E": 18}

PLAN = [
    (1, 1, "101", "Análisis Matemático I", "-"),
    (1, 1, "102", "Programación I", "-"),
    (1, 2, "103", "Análisis Matemático II", "101"),
    (1, 2, "104", "Programación II", "102"),
    (2, "Anual", "201", "Inglés Técnico", "-"),
    (2, 1, "202", "Estructuras de Datos", "102, 104"),
    (2, 2, "203", "Bases de Datos", "202"),
    (3, 1, "301", "Ingeniería de Software", "202, 203"),
]


def generar(salida: str) -> None:
    libro = Workbook()
    hoja = libro.active
    hoja.title = "Plan de estudios"

    hoja.append(ENCABEZADO)
    for celda in hoja[1]:
        celda.font = Font(bold=True)
        celda.fill = PatternFill("solid", fgColor="E7E5E4")

    for anio, cuatrimestre, codigo, materia, correlativas in PLAN:
        hoja.append([anio, cuatrimestre, codigo, materia, correlativas])

    # Código y correlativas como texto: Excel no convierte "05" en 5
    for fila in hoja.iter_rows(min_row=2, min_col=3, max_col=5):
        for celda in (fila[0], fila[2]):
            celda.number_format = "@"

    for columna, ancho in ANCHOS.items():
        hoja.column_dimensions[columna].width = ancho
    hoja.freeze_panes = "A2"

    libro.save(salida)
    print(f"Plan de ejemplo generado: {salida} ({len(PLAN)} materias)")


if __name__ == "__main__":
    generar(sys.argv[1] if len(sys.argv) > 1 else "plan_ejemplo.xlsx")
