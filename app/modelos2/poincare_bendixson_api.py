#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
poincare_bendixson_api.py
Análisis heurístico del Teorema de Poincaré–Bendixson para sistemas 2D.
"""

import sys, json, sympy as sp, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

def safe_str(expr):
    try:
        return str(sp.simplify(expr))
    except Exception:
        return str(expr)

def analizar_poincare_bendixson(f_str, g_str):
    x, y = sp.symbols("x y", real=True)

    try:
        f = sp.sympify(f_str.replace("^", "**"))
        g = sp.sympify(g_str.replace("^", "**"))
    except Exception as e:
        return {"error": f"Error interpretando expresiones: {e}"}

    # Calcular equilibrio
    try:
        equilibria = sp.solve([sp.Eq(f, 0), sp.Eq(g, 0)], (x, y), dict=True)
    except Exception as e:
        equilibria = [{"error": str(e)}]

    # Divergencia
    divF = sp.diff(f, x) + sp.diff(g, y)

    # Evaluar divergencia en puntos de equilibrio si existen
    div_eval = []
    for eq in equilibria:
        if isinstance(eq, dict) and x in eq and y in eq:
            val = divF.subs(eq)
            div_eval.append({"punto": {str(x): float(eq[x]), str(y): float(eq[y])}, "div": float(sp.N(val))})
        else:
            div_eval.append({"punto": str(eq), "div": None})

    # Evaluar signo general de divergencia en el plano (heurística)
    diver_values = []
    for xv, yv in [(-1,0), (1,0), (0,-1), (0,1), (1,1), (-1,-1)]:
        try:
            val = float(sp.N(divF.subs({x: xv, y: yv})))
            diver_values.append(val)
        except Exception:
            pass

    mean_div = sum(diver_values)/len(diver_values) if diver_values else 0

    # Clasificación heurística
    if not equilibria:
        conclusion = "No hay puntos de equilibrio. No aplica el teorema."
    elif len(equilibria) == 1:
        if any(v * mean_div < 0 for v in diver_values):
            conclusion = "Divergencia cambia de signo → posible ciclo límite."
        elif mean_div < 0:
            conclusion = "Sistema disipativo → posible atracción hacia equilibrio, sin ciclos límites estables."
        elif mean_div > 0:
            conclusion = "Sistema expansivo → no hay ciclos límite estables."
        else:
            conclusion = "Inconcluso: divergencia nula o no definida claramente."
    else:
        conclusion = "Múltiples equilibrios → Poincaré–Bendixson no garantiza un solo ciclo límite."

    return {
        "method": "Poincaré–Bendixson Theorem Analysis",
        "f(x,y)": f_str,
        "g(x,y)": g_str,
        "equilibria": equilibria,
        "divergence": safe_str(divF),
        "divergence_values": diver_values,
        "divergence_mean": mean_div,
        "classification": conclusion
    }

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Uso: poincare_bendixson_api.py f(x,y) g(x,y)"}))
        sys.exit(1)

    f_str = sys.argv[1]
    g_str = sys.argv[2]

    try:
        result = analizar_poincare_bendixson(f_str, g_str)
        print(json.dumps(result, indent=2, ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
