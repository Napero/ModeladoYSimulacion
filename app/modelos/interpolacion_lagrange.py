import json, math
import numpy as np
import sympy as sp

# ---------- Interpolación de Lagrange (simbólica y estable) ---------- #
def lagrange_symbolic(xs, ys):
    x = sp.Symbol('x', real=True)
    n = len(xs)
    poly = 0
    for i in range(n):
        xi, yi = xs[i], ys[i]
        Li = 1
        for j in range(n):
            if j != i:
                Li *= (x - xs[j]) / (xi - xs[j])
        poly += yi * Li
    return sp.simplify(sp.expand(poly))

def interp_eval(xs, ys, xq):
    """Interpolación baricéntrica (estable numéricamente)."""
    xs_arr = np.array(xs, dtype=float)
    ys_arr = np.array(ys, dtype=float)
    n = len(xs_arr)
    w = np.ones(n)
    for j in range(n):
        for k in range(n):
            if k != j:
                w[j] /= (xs_arr[j] - xs_arr[k])

    p = np.zeros_like(xq)
    for idx, xv in enumerate(xq):
        diff = xv - xs_arr
        if np.any(np.isclose(diff, 0.0)):
            j = int(np.where(np.isclose(diff, 0.0))[0][0])
            p[idx] = ys_arr[j]
        else:
            num = np.sum(w * ys_arr / diff)
            den = np.sum(w / diff)
            p[idx] = num / den
    return p

# ---------- Función API ---------- #
def lagrange_interpolation(xs, ys, x_min, x_max, npts=100, f_real_expr=None):
    """
    Interpolación de Lagrange y cálculo de errores opcionales.

    Args:
        xs (list): nodos en x
        ys (list): valores f(x) en esos nodos
        x_min (float): límite inferior de la malla
        x_max (float): límite superior de la malla
        npts (int): cantidad de puntos en la malla
        f_real_expr (str): expresión de la función verdadera (opcional, ej: "sin(x)+0.2*x**2")

    Returns:
        dict: resultados en formato JSON
    """
    try:
        # Construir polinomio
        poly = lagrange_symbolic(xs, ys)
        poly_str = str(poly)

        # Evaluar en la malla
        xq = np.linspace(x_min, x_max, npts)
        yq = interp_eval(xs, ys, xq)

        fx_vals = None
        err_global = None

        if f_real_expr:
            x = sp.Symbol('x', real=True)
            f_real = sp.lambdify(x, sp.sympify(f_real_expr), 'numpy')
            fx_vals = f_real(xq)
            err_global = float(np.max(np.abs(fx_vals - yq)))

        # Respuesta JSON
        result = {
            "nodos": {"x": list(map(float, xs)), "y": list(map(float, ys))},
            "intervalo": [float(x_min), float(x_max)],
            "grado": len(xs)-1,
            "polinomio": poly_str,
            "malla": {
                "x": list(map(float, xq)),
                "P(x)": list(map(float, yq))
            }
        }

        if fx_vals is not None:
            result["malla"]["f(x)"] = list(map(float, fx_vals))
            result["malla"]["error"] = list(map(lambda e: float(e), fx_vals - yq))
            result["error_global"] = err_global

        return result

    except Exception as e:
        return {"error": str(e)}

# ---------- Ejemplo de uso ---------- #
if __name__ == "__main__":
    xs = [0, 1, 2]
    ys = [0, 1, 4]
    res = lagrange_interpolation(xs, ys, 0, 2, npts=5, f_real_expr="x**2")
    print(json.dumps(res, indent=2, ensure_ascii=False))
