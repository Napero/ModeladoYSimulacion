#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Script API: Método del Punto Fijo con Aceleración de Aitken Δ²
Devuelve un JSON para integrarse en un API.
"""

import sys
import json
import math
import numpy as np

# -------- Evaluación segura de expresiones --------
def build_safe_env(x_value: float):
    safe_env = {
        "x": float(x_value),
        "sin": math.sin, "cos": math.cos, "tan": math.tan,
        "asin": math.asin, "acos": math.acos, "atan": math.atan,
        "sinh": math.sinh, "cosh": math.cosh, "tanh": math.tanh,
        "exp": math.exp, "log": math.log, "log10": math.log10,
        "sqrt": math.sqrt, "abs": abs, "floor": math.floor, "ceil": math.ceil,
        "pi": math.pi, "e": math.e,
        "np": np,
    }
    return safe_env

def eval_g(expr: str, x_value: float) -> float:
    safe_env = build_safe_env(x_value)
    return float(eval(expr, {"__builtins__": {}}, safe_env))

# --------- Método Punto Fijo + Aitken ---------
def punto_fijo_aitken(g_expr: str, x0: float, max_iter: int, tol: float, usar_aitken: bool):
    data = []
    x_vals = [x0]
    x_n = x0
    for k in range(1, max_iter + 1):
        gxn = eval_g(g_expr, x_n)
        err_abs = abs(gxn - x_n)
        err_rel = err_abs / (abs(gxn) + 1e-15)
        x_vals.append(gxn)

        xA = None
        if usar_aitken and k >= 2:
            x0a, x1a, x2a = x_vals[-3], x_vals[-2], x_vals[-1]
            denom = x2a - 2*x1a + x0a
            if abs(denom) > 1e-15:
                xA = x0a - (x1a - x0a)**2 / denom

        data.append({
            "iter": k,
            "xn": x_n,
            "gxn": gxn,
            "err_abs": err_abs,
            "err_rel": err_rel,
            "xAitken": xA,
        })

        if err_abs <= tol or err_rel <= tol:
            return data, gxn, k, True
        if usar_aitken and xA is not None:
            if abs(xA - x_n) <= tol or abs(xA - gxn) <= tol:
                return data, xA, k, True

        x_n = gxn
    return data, x_n, max_iter, False

# --------- Entrada / Salida JSON ---------
if __name__ == "__main__":
    if len(sys.argv) < 5:
        print(json.dumps({"error": "Uso: script.py g_expr x0 max_iter tol [usar_aitken]"}))
        sys.exit(1)

    g_expr = sys.argv[1]
    x0 = float(sys.argv[2])
    max_iter = int(sys.argv[3])
    tol = float(sys.argv[4])
    usar_aitken = bool(int(sys.argv[5])) if len(sys.argv) > 5 else True

    try:
        data, root, iters, converged = punto_fijo_aitken(g_expr, x0, max_iter, tol, usar_aitken)
        result = {
            "g_expr": g_expr,
            "x0": x0,
            "max_iter": max_iter,
            "tol": tol,
            "usar_aitken": usar_aitken,
            "converged": converged,
            "iterations": iters,
            "root": root,
            "history": data,
        }
        print(json.dumps(result, indent=2, ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
