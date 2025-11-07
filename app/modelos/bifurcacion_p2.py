#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
bifurcacion_api.py — versión simplificada tipo API
Basado en bifurcacion_v2.py (v5.1) — sin interfaz, salida JSON para front React Router.
"""

import sys, json, numpy as np, sympy as sp

# =========================
# FUNCIONES AUXILIARES
# =========================

def unique_sorted(vals, tol=1e-5):
    vals = sorted(vals)
    out = []
    for v in vals:
        if not out or abs(v - out[-1]) > tol:
            out.append(v)
    return out

def poly_roots_real(f_expr, x_sym, r_sym, r_val):
    """Devuelve raíces reales si f es polinómica."""
    try:
        poly = sp.Poly(f_expr, x_sym)
        if not poly.is_univariate: return None
    except Exception:
        return None
    coeffs = [sp.N(c.subs({r_sym: r_val})) for c in poly.all_coeffs()]
    try:
        coeffs_float = [complex(c) for c in coeffs]
    except Exception:
        return None
    real_coeffs = [c.real for c in coeffs_float]
    if np.allclose(real_coeffs, 0): return None
    roots = np.roots(real_coeffs)
    real_roots = [float(r.real) for r in roots if abs(r.imag) < 1e-9]
    real_roots = [0.0 if abs(x) < 1e-10 else x for x in real_roots]
    return unique_sorted(real_roots, tol=1e-6)

def nsolve_roots(f_expr, x_sym, r_sym, r_val, x_min, x_max, n_seeds=31):
    roots = []
    seeds = np.linspace(x_min, x_max, n_seeds)
    f_eval = f_expr.subs({r_sym: r_val})
    for s in seeds:
        try:
            sol = float(sp.nsolve(f_eval, s, tol=1e-14, maxsteps=100))
            if x_min - 1e-6 <= sol <= x_max + 1e-6:
                roots.append(sol)
        except Exception:
            pass
    roots = [0.0 if abs(x) < 1e-10 else x for x in unique_sorted(roots, tol=1e-4)]
    return roots

def find_equilibria(f_expr, x_sym, r_sym, r_val, x_min, x_max):
    roots = poly_roots_real(f_expr, x_sym, r_sym, r_val)
    if roots is None:
        roots = nsolve_roots(f_expr, x_sym, r_sym, r_val, x_min, x_max)
    return roots

def stability_fx(fx_expr, x_sym, r_sym, x_star, r_val):
    """Evalúa estabilidad local según signo de f_x."""
    try:
        val = float(fx_expr.subs({x_sym: x_star, r_sym: r_val}).evalf())
        if np.isfinite(val):
            if val < 0: return 'estable', val
            if val > 0: return 'inestable', val
            return 'neutra', val
    except Exception:
        pass
    return 'desconocida', np.nan

def track_branches(Rs, roots_list, stabs_list):
    """Agrupa ramas continuas del diagrama de bifurcación."""
    T = len(Rs)
    if not roots_list or not roots_list[0]:
        return []
    branches = [{'x': [x0], 'stab': [s0]} for x0, s0 in zip(roots_list[0], stabs_list[0])]
    for t in range(1, T):
        prev_vals = [b['x'][-1] for b in branches]
        new_roots = roots_list[t][:]
        new_stabs = stabs_list[t][:]
        assigned_new = [False] * len(new_roots)
        next_x, next_stab = [np.nan] * len(branches), [None] * len(branches)
        for i, prev_x in enumerate(prev_vals):
            dists = [abs(prev_x - nx) if not assigned_new[j] else np.inf for j, nx in enumerate(new_roots)]
            if not dists or np.all(np.isinf(dists)): continue
            best_match_idx = np.argmin(dists)
            if dists[best_match_idx] < 0.5:
                next_x[i], next_stab[i] = new_roots[best_match_idx], new_stabs[best_match_idx]
                assigned_new[best_match_idx] = True
        for i in range(len(branches)):
            branches[i]['x'].append(next_x[i])
            branches[i]['stab'].append(next_stab[i])
        for i, is_assigned in enumerate(assigned_new):
            if not is_assigned:
                branches.append({'x': [np.nan]*t + [new_roots[i]], 'stab': [None]*t + [new_stabs[i]]})
    for b in branches:
        b['r'] = list(Rs)
    return branches


# =========================
# FUNCIÓN PRINCIPAL API
# =========================

def calcular_bifurcacion(f_expr_str, r_min, r_max, x_min, x_max, r_steps=None):
    x, r = sp.symbols('x r')
    try:
        f_expr = sp.sympify(f_expr_str.replace('^', '**'), locals={'E': sp.E})
    except Exception as e:
        return {"error": f"Expresión inválida: {str(e)}"}

    fx_expr = sp.diff(f_expr, x)
    if r_steps is None or r_steps <= 1:
        span = max(0.05, float(r_max) - float(r_min))
        r_steps = int(np.clip(100 * span, 151, 801))

    Rs = np.linspace(r_min, r_max, r_steps)
    roots_list, stabs_list = [], []

    for rv in Rs:
        roots = find_equilibria(f_expr, x, r, rv, x_min, x_max)
        stabs = [stability_fx(fx_expr, x, r, xs, rv)[0] for xs in roots]
        roots_list.append(roots)
        stabs_list.append(stabs)

    branches = track_branches(Rs, roots_list, stabs_list)

    # Datos para el gráfico principal
    plot_data = []
    for b in branches:
        plot_data.append({
            "r": b["r"],
            "x": b["x"],
            "stab": b["stab"]
        })

    return {
        "method": "bifurcacion",
        "equation": f"x' = {f_expr_str}",
        "params": {
            "r_min": r_min, "r_max": r_max,
            "x_min": x_min, "x_max": x_max,
            "r_steps": r_steps
        },
        "branches_count": len(branches),
        "branches": plot_data,
        "sample_equilibria": [
            {
                "r": float(rv),
                "roots": [
                    {"x": float(xs), "stability": stability_fx(fx_expr, x, r, xs, rv)[0]}
                    for xs in roots_list[i]
                ]
            }
            for i, rv in enumerate(np.linspace(r_min, r_max, 5))
        ]
    }


# =========================
# EJECUCIÓN CLI
# =========================

if __name__ == "__main__":
    import math

    def safe_json(obj):
        """Convierte NaN e infinitos a None para compatibilidad JSON."""
        if isinstance(obj, float):
            if math.isnan(obj) or math.isinf(obj):
                return None
        if isinstance(obj, (list, tuple)):
            return [safe_json(o) for o in obj]
        if isinstance(obj, dict):
            return {k: safe_json(v) for k, v in obj.items()}
        return obj

    if len(sys.argv) < 6:
        print(json.dumps({
            "error": "Uso: bifurcacion_p2.py f_expr r_min r_max x_min x_max [r_steps]"
        }))
        sys.exit(1)

    f_expr_str = sys.argv[1]
    r_min = float(sys.argv[2])
    r_max = float(sys.argv[3])
    x_min = float(sys.argv[4])
    x_max = float(sys.argv[5])
    r_steps = int(sys.argv[6]) if len(sys.argv) > 6 else None

    try:
        result = calcular_bifurcacion(f_expr_str, r_min, r_max, x_min, x_max, r_steps)
        # Limpia valores inválidos antes de imprimir
        result = safe_json(result)
        json_output = json.dumps(result, indent=2, ensure_ascii=False)
        sys.stdout.write(json_output)
        sys.stdout.flush()
    except Exception as e:
        sys.stdout.write(json.dumps({"error": str(e)}))
        sys.stdout.flush()