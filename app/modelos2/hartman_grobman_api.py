#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
hartman_grobman_api.py
Analiza un sistema no lineal 2D en un punto de equilibrio usando Hartman–Grobman.

Entrada (CLI):
  f_str g_str x_eq y_eq

Ejemplo:
  python hartman_grobman_api.py "x - y + x*y" "x + y - y**2" 0 0
"""

import sys, json, sympy as sp
import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

def safe_str(obj):
    try:
        return str(sp.simplify(obj))
    except Exception:
        return str(obj)

def classify_from_jacobian(J):
    # Clasificación básica usando traza y determinante (cuando aplica)
    tr = sp.simplify(sp.trace(J))
    det = sp.simplify(sp.det(J))
    tr_f = float(sp.N(tr))
    det_f = float(sp.N(det))

    # Eigenvalues to refine classification
    vals = [sp.N(l) for l in J.eigenvals().keys()]
    vals_re = [float(sp.re(v)) for v in vals]
    vals_im = [float(sp.im(v)) for v in vals]

    # Hiperbolicidad: Re(λ) ≠ 0 para todos
    hyper = all(abs(re) > 1e-12 for re in vals_re)

    # Clasificación visual:
    # det < 0 -> silla
    # det > 0 y tr < 0 -> nodo/foco estable (si complejos -> foco)
    # det > 0 y tr > 0 -> nodo/foco inestable (si complejos -> foco)
    # det > 0 y tr = 0, eigen puramente imaginarios -> centro (no hiperbólico)
    # det = 0 -> degenerado (línea/semiplano de equilibrios)
    if det_f < 0:
        tipo = "Silla (inestable)"
    elif det_f > 0:
        complex_pair = any(abs(im) > 1e-12 for im in vals_im)
        if tr_f < 0:
            tipo = "Foco estable" if complex_pair else "Nodo estable"
        elif tr_f > 0:
            tipo = "Foco inestable" if complex_pair else "Nodo inestable"
        else:
            # tr = 0 y det > 0 -> podría ser centro si λ = ± iω
            if complex_pair and all(abs(re) < 1e-12 for re in vals_re):
                tipo = "Centro (no hiperbólico)"
            else:
                tipo = "Indeterminado (traza 0)"
    elif abs(det_f) < 1e-12:
        tipo = "Degenerado (det=0)"
    else:
        tipo = "Indeterminado"

    return {
        "trace": float(sp.N(tr)),
        "determinant": float(sp.N(det)),
        "hyperbolic": bool(hyper),
        "equilibrium_type": tipo
    }

def hartman_grobman(f_str, g_str, x_eq, y_eq):
    x, y, t = sp.symbols('x y t', real=True)
    # Parseo seguro
    f = sp.sympify(f_str.replace("^", "**"), locals={})
    g = sp.sympify(g_str.replace("^", "**"), locals={})

    # Jacobiano simbólico
    J = sp.Matrix([
        [sp.diff(f, x), sp.diff(f, y)],
        [sp.diff(g, x), sp.diff(g, y)]
    ])

    # Jacobiano evaluado en el equilibrio
    J_eq = sp.Matrix([
        [sp.simplify(sp.N(J[0,0].subs({x:x_eq, y:y_eq}))), sp.simplify(sp.N(J[0,1].subs({x:x_eq, y:y_eq})))],
        [sp.simplify(sp.N(J[1,0].subs({x:x_eq, y:y_eq}))), sp.simplify(sp.N(J[1,1].subs({x:x_eq, y:y_eq})))],
    ])

    # Autovalores y autovectores
    eigen_data = []
    try:
        for val, mult, vects in J_eq.eigenvects():
            eigen_data.append({
                "valor": safe_str(val),
                "multiplicidad": int(mult),
                "vectores": [safe_str(v) for v in vects]
            })
    except Exception as e:
        eigen_data = [{"error": str(e)}]

    # Clasificación + hiperbolicidad
    cls = classify_from_jacobian(J_eq)

    # Sistema linealizado en coordenadas u = x - x*, v = y - y*
    u, v = sp.symbols('u v', real=True)
    J11, J12, J21, J22 = J_eq[0,0], J_eq[0,1], J_eq[1,0], J_eq[1,1]
    lin_system = {
        "u'": f"{safe_str(J11)}*u + {safe_str(J12)}*v",
        "v'": f"{safe_str(J21)}*u + {safe_str(J22)}*v"
    }

    # exp(J t)
    try:
        expJt = sp.exp(J_eq*t)
        expJt_str = [[safe_str(c) for c in row] for row in expJt.tolist()]
    except Exception as e:
        expJt_str = [["<no disponible>", "<no disponible>"], ["<no disponible>", "<no disponible>"]]

    # Solución general linealizada u(t)=e^{Jt} u0
    u0, v0 = sp.symbols('u0 v0', real=True)
    try:
        Ut = (sp.exp(J_eq*t) * sp.Matrix([u0, v0]))
        sol_lin = {"u(t)": safe_str(Ut[0]), "v(t)": safe_str(Ut[1])}
    except Exception:
        sol_lin = {"u(t)": "<no disponible>", "v(t)": "<no disponible>"}

    result = {
        "method": "hartman-grobman",
        "input": {
            "f(x,y)": f_str,
            "g(x,y)": g_str,
            "equilibrium": {"x*": x_eq, "y*": y_eq}
        },
        "jacobian_symbolic": [[safe_str(J[0,0]), safe_str(J[0,1])],
                              [safe_str(J[1,0]), safe_str(J[1,1])]],
        "jacobian_at_equilibrium": [[float(sp.N(J_eq[0,0])), float(sp.N(J_eq[0,1]))],
                                    [float(sp.N(J_eq[1,0])), float(sp.N(J_eq[1,1]))]],
        "eigen_data": eigen_data,
        **cls,
        "linearized_system_uv": lin_system,
        "expJt": expJt_str,
        "solution_linearized": sol_lin,
        "notes": [
            "Hartman–Grobman aplica si el equilibrio es hiperbólico (todas Re(λ) ≠ 0).",
            "La dinámica local del sistema no lineal es topológicamente conjugada a la del linealizado."
        ]
    }
    return result

if __name__ == "__main__":
    if len(sys.argv) < 5:
        print(json.dumps({
            "error": "Uso: hartman_grobman_api.py f_str g_str x_eq y_eq"
        }))
        sys.exit(1)

    f_str = sys.argv[1]
    g_str = sys.argv[2]
    x_eq = float(sys.argv[3])
    y_eq = float(sys.argv[4])

    try:
        out = hartman_grobman(f_str, g_str, x_eq, y_eq)
        print(json.dumps(out, indent=2, ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
