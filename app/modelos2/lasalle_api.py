#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
lasalle_api.py
Principio de Invariancia de LaSalle para sistemas 2D.
"""

import sys, json, sympy as sp, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

def safe_str(expr):
    try:
        return str(sp.simplify(expr))
    except Exception:
        return str(expr)

def analizar_lasalle(f_str, g_str, V_str):
    x, y = sp.symbols("x y", real=True)

    try:
        f = sp.sympify(f_str.replace("^", "**"))
        g = sp.sympify(g_str.replace("^", "**"))
        V = sp.sympify(V_str.replace("^", "**"))
    except Exception as e:
        return {"error": f"Error interpretando expresiones: {e}"}

    # Derivadas parciales
    Vx, Vy = sp.diff(V, x), sp.diff(V, y)
    Vdot = sp.simplify(Vx * f + Vy * g)

    # Conjunto invariante (ḊV = 0)
    try:
        conjunto_invariante = sp.solve(sp.Eq(Vdot, 0), (x, y), dict=True)
    except Exception:
        conjunto_invariante = "No se pudo resolver simbólicamente"

    # Puntos de equilibrio (f=0, g=0)
    try:
        equilibrios = sp.solve([sp.Eq(f, 0), sp.Eq(g, 0)], (x, y), dict=True)
    except Exception:
        equilibrios = "No se pudo resolver simbólicamente"

    # Evaluación en el origen (si aplica)
    V0 = V.subs({x: 0, y: 0})
    Vdot0 = Vdot.subs({x: 0, y: 0})

    # Clasificación según LaSalle
    if not isinstance(conjunto_invariante, str) and len(conjunto_invariante) == 0:
        conclusion = "ḊV < 0 ⇒ equilibrio asintóticamente estable (criterio clásico)."
    elif isinstance(conjunto_invariante, list):
        if any(eq in equilibrios for eq in conjunto_invariante):
            conclusion = "El conjunto invariante ḊV=0 contiene solo el equilibrio ⇒ asintóticamente estable (LaSalle)."
        else:
            conclusion = "Existen trayectorias con ḊV=0 fuera del equilibrio ⇒ no asintóticamente estable."
    else:
        conclusion = "No se pudo determinar el conjunto invariante simbólicamente."

    return {
        "method": "Principio de Invariancia de LaSalle",
        "system": {"f(x,y)": f_str, "g(x,y)": g_str},
        "lyapunov_function": V_str,
        "grad_V": {"∂V/∂x": safe_str(Vx), "∂V/∂y": safe_str(Vy)},
        "V_dot": safe_str(Vdot),
        "V(0,0)": safe_str(V0),
        "Vdot(0,0)": safe_str(Vdot0),
        "invariant_set": [str(e) for e in conjunto_invariante] if isinstance(conjunto_invariante, list) else str(conjunto_invariante),
        "equilibria": [str(e) for e in equilibrios] if isinstance(equilibrios, list) else str(equilibrios),
        "classification": conclusion
    }

if __name__ == "__main__":
    if len(sys.argv) < 4:
        print(json.dumps({
            "error": "Uso: lasalle_api.py f(x,y) g(x,y) V(x,y)"
        }))
        sys.exit(1)

    f_str = sys.argv[1]
    g_str = sys.argv[2]
    V_str = sys.argv[3]

    try:
        result = analizar_lasalle(f_str, g_str, V_str)
        print(json.dumps(result, indent=2, ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
