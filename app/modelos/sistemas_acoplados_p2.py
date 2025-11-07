#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
sistemas_acoplados_p3.py
Versión robusta con matriz exponencial (sin dsolve).
"""

import sys, json, sympy as sp

def safe_str(obj):
    try:
        return str(sp.simplify(obj))
    except Exception:
        return str(obj)

def resolver_sistema_acoplado(a, b, c, d):
    t = sp.Symbol('t', real=True)
    x0, y0 = sp.symbols('x0 y0', real=True)
    A = sp.Matrix([
        [sp.Rational(a), sp.Rational(b)],
        [sp.Rational(c), sp.Rational(d)]
    ])

    # Autovalores y autovectores
    eigs = []
    for val, mult, vects in A.eigenvects():
        eigs.append({
            "valor": safe_str(val),
            "multiplicidad": int(mult),
            "vectores": [safe_str(v.normalized()) for v in vects]
        })

    # Clasificación
    trace = A.trace()
    det = A.det()
    if det < 0:
        tipo = "Silla (inestable)"
    elif det > 0 and trace < 0:
        tipo = "Nodo o foco estable"
    elif det > 0 and trace > 0:
        tipo = "Nodo o foco inestable"
    elif det == 0:
        tipo = "Línea de equilibrio"
    else:
        tipo = "Indeterminado"

    # Solución general: X(t) = exp(A*t) * X(0)
    expAt = sp.exp(A * t)
    X0 = sp.Matrix([x0, y0])
    Xt = expAt * X0

    salida = {
        "method": "sistema_acoplado_lineal",
        "matrix": [[float(a), float(b)], [float(c), float(d)]],
        "equations": [f"x' = {a}x + {b}y", f"y' = {c}x + {d}y"],
        "trace": float(trace),
        "determinant": float(det),
        "equilibrium_type": tipo,
        "eigen_data": eigs,
        "expAt": [[safe_str(v) for v in row] for row in expAt.tolist()],
        "solutions": {
            "x(t)": safe_str(Xt[0]),
            "y(t)": safe_str(Xt[1])
        }
    }

    return json.dumps(salida, indent=2, ensure_ascii=False)


if __name__ == "__main__":
    if len(sys.argv) < 5:
        print(json.dumps({"error": "Uso: sistemas_acoplados_p3.py a b c d"}))
        sys.exit(1)

    a, b, c, d = map(float, sys.argv[1:5])
    try:
        print(resolver_sistema_acoplado(a, b, c, d))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
