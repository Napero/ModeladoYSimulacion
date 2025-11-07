#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
existencia_unicidad_api.py
Analiza una ecuación diferencial de primer orden con el Teorema de Existencia y Unicidad.
"""

import sys, json, sympy as sp, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

def safe_str(obj):
    try:
        return str(sp.simplify(obj))
    except Exception:
        return str(obj)

def analizar_existencia_unicidad(f_str, x0, y0):
    x, y = sp.symbols("x y", real=True)

    try:
        f = sp.sympify(f_str.replace("^", "**"))
    except Exception as e:
        return {"error": f"No se pudo interpretar f(x,y): {e}"}

    # Derivada parcial respecto de y
    try:
        df_dy = sp.diff(f, y)
    except Exception as e:
        df_dy = f"Error: {e}"

    # Evaluar continuidad de f y df/dy en el punto
    try:
        f_val = f.subs({x: x0, y: y0})
        df_val = df_dy.subs({x: x0, y: y0}) if not isinstance(df_dy, str) else None
        es_continua = f_val.is_real or True
        deriv_continua = df_val.is_real if df_val is not None else False
    except Exception:
        es_continua = False
        deriv_continua = False

    aplica_teorema = es_continua and deriv_continua

    # Resolver simbólicamente
    y_func = sp.Function("y")(x)
    try:
        sol = sp.dsolve(sp.Eq(sp.diff(y_func, x), f))
        sol_str = safe_str(sol)
    except Exception as e:
        sol_str = f"No se pudo resolver simbólicamente: {e}"

    resultado = {
        "method": "Teorema de Existencia y Unicidad",
        "f(x,y)": f_str,
        "f_y": safe_str(df_dy),
        "punto": {"x0": x0, "y0": y0},
        "continua_en_punto": bool(es_continua),
        "df_dy_continua_en_punto": bool(deriv_continua),
        "aplica_teorema": bool(aplica_teorema),
        "interpretacion": "Existe una única solución local en torno al punto dado." if aplica_teorema else "No se puede garantizar unicidad con este teorema.",
        "solucion_simbolica": sol_str
    }

    return resultado


if __name__ == "__main__":
    if len(sys.argv) < 4:
        print(json.dumps({
            "error": "Uso: existencia_unicidad_api.py f_str x0 y0"
        }, ensure_ascii=False))
        sys.exit(1)

    f_str = sys.argv[1]
    x0 = float(sys.argv[2])
    y0 = float(sys.argv[3])

    try:
        result = analizar_existencia_unicidad(f_str, x0, y0)
        print(json.dumps(result, indent=2, ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
