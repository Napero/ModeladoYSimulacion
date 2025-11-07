#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
lyapunov_api.py
Analiza estabilidad de un sistema dinámico 2D con una función de Lyapunov candidata.
"""

import sys, json, sympy as sp, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

def safe_str(expr):
    try:
        return str(sp.simplify(expr))
    except Exception:
        return str(expr)

def evaluar_en_entorno(expr, x, y, r=0.5, pasos=3):
    """Evalúa una expresión en una pequeña grilla de puntos alrededor del (0,0)."""
    puntos = []
    for i in range(-pasos, pasos+1):
        for j in range(-pasos, pasos+1):
            if i == 0 and j == 0:
                continue
            xv, yv = i*r/pasos, j*r/pasos
            try:
                val = float(sp.N(expr.subs({x: xv, y: yv})))
                puntos.append(val)
            except Exception:
                pass
    return puntos

def analizar_lyapunov(f_str, g_str, V_str):
    x, y = sp.symbols("x y", real=True)

    try:
        f = sp.sympify(f_str.replace("^", "**"))
        g = sp.sympify(g_str.replace("^", "**"))
        V = sp.sympify(V_str.replace("^", "**"))
    except Exception as e:
        return {"error": f"Error interpretando expresiones: {e}"}

    # Gradiente y derivada temporal de V
    Vx, Vy = sp.diff(V, x), sp.diff(V, y)
    Vdot = sp.simplify(Vx * f + Vy * g)

    # Evaluar en el origen
    V0 = V.subs({x: 0, y: 0})
    Vdot0 = Vdot.subs({x: 0, y: 0})

    # Evaluar entorno
    vals_V = evaluar_en_entorno(V, x, y)
    vals_Vdot = evaluar_en_entorno(Vdot, x, y)

    # Heurística de estabilidad
    if all(v > -1e-9 for v in vals_V):  # V >= 0 en entorno
        if all(v < 1e-9 for v in vals_Vdot):
            conclusion = "Equilibrio asintóticamente estable (Lyapunov)."
            stable, asymp, unstable = True, True, False
        elif all(v <= 1e-9 for v in vals_Vdot):
            conclusion = "Equilibrio estable (Lyapunov)."
            stable, asymp, unstable = True, False, False
        else:
            conclusion = "No se puede garantizar estabilidad (ḊV cambia de signo)."
            stable, asymp, unstable = False, False, True
    else:
        conclusion = "V(x,y) no es positiva definida (no válida como función de Lyapunov)."
        stable, asymp, unstable = False, False, True

    avg_Vdot = sum(vals_Vdot)/len(vals_Vdot) if vals_Vdot else None

    return {
        "method": "Lyapunov Stability Analysis",
        "system": {"f(x,y)": f_str, "g(x,y)": g_str},
        "lyapunov_function": V_str,
        "grad_V": {"∂V/∂x": safe_str(Vx), "∂V/∂y": safe_str(Vy)},
        "V_dot": safe_str(Vdot),
        "V(0,0)": safe_str(V0),
        "Vdot(0,0)": safe_str(Vdot0),
        "avg_Vdot_near_origin": avg_Vdot,
        "classification": conclusion,
        "stable": stable,
        "asymptotically_stable": asymp,
        "unstable": unstable
    }


if __name__ == "__main__":
    if len(sys.argv) < 4:
        print(json.dumps({"error": "Uso: lyapunov_api.py f(x,y) g(x,y) V(x,y)"}))
        sys.exit(1)

    f_str = sys.argv[1]
    g_str = sys.argv[2]
    V_str = sys.argv[3]

    try:
        result = analizar_lyapunov(f_str, g_str, V_str)
        print(json.dumps(result, indent=2, ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
