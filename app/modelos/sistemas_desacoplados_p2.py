#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
sistema_desacoplado_api.py
Resuelve sistemas dinámicos desacoplados de primer orden:
dx/dt = f(x), dy/dt = g(y)
Devuelve un JSON con las soluciones analíticas y estructura para graficar.
"""

import sys, json, sympy as sp

def resolver_sistema_desacoplado(fx_str, fy_str, x0=None, y0=None):
    t = sp.Symbol('t')
    x = sp.Function('x')(t)
    y = sp.Function('y')(t)

    fx = sp.sympify(fx_str.replace("^", "**"))
    fy = sp.sympify(fy_str.replace("^", "**"))

    # EDOs desacopladas
    edo_x = sp.Eq(sp.diff(x, t), fx.subs({'x': x}))
    edo_y = sp.Eq(sp.diff(y, t), fy.subs({'y': y}))

    # Solución simbólica
    sol_x = sp.dsolve(edo_x, ics={x.subs(t, 0): x0} if x0 is not None else None)
    sol_y = sp.dsolve(edo_y, ics={y.subs(t, 0): y0} if y0 is not None else None)

    salida = {
        "method": "sistema_desacoplado",
        "equations": {
            "x": f"x' = {fx_str}",
            "y": f"y' = {fy_str}"
        },
        "initial_conditions": {"x(0)": x0, "y(0)": y0},
        "solutions": {
            "x(t)": sp.sstr(sol_x.rhs if hasattr(sol_x, "rhs") else sol_x),
            "y(t)": sp.sstr(sol_y.rhs if hasattr(sol_y, "rhs") else sol_y)
        },
        "latex": {
            "x(t)": sp.latex(sol_x.rhs if hasattr(sol_x, "rhs") else sol_x),
            "y(t)": sp.latex(sol_y.rhs if hasattr(sol_y, "rhs") else sol_y)
        }
    }
    return json.dumps(salida, indent=2, ensure_ascii=False)


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({
            "error": "Uso: sistema_desacoplado_api.py fx_str fy_str [x0] [y0]"
        }))
        sys.exit(1)
    fx_str = sys.argv[1]
    fy_str = sys.argv[2]
    x0 = float(sys.argv[3]) if len(sys.argv) > 3 else None
    y0 = float(sys.argv[4]) if len(sys.argv) > 4 else None
    try:
        print(resolver_sistema_desacoplado(fx_str, fy_str, x0, y0))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
