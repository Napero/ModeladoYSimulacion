import sys, json, math
import numpy as np
import sympy as sp
from numpy.polynomial.legendre import leggauss

def simular_mc(func_str: str, a: float, b: float, N: int, n_gauss: int = 5):
    """
    Simulación Monte Carlo (hit-or-miss + promedio + Gauss-Legendre)

    Args:
        func_str (str): función en términos de x (ejemplo: "sin(x)+1")
        a (float): límite inferior
        b (float): límite superior
        N (int): número de muestras
        n_gauss (int): puntos de Gauss-Legendre

    Returns:
        dict: resultados en formato JSON
    """
    try:
        x = sp.Symbol('x')
        f_expr = sp.sympify(func_str)
        f = sp.lambdify(x, f_expr, "numpy")

        # Rango de valores de f
        xs_dense = np.linspace(a, b, 1000)
        ys_dense = np.nan_to_num(f(xs_dense))
        y_min, y_max = min(0, np.min(ys_dense)), max(0, np.max(ys_dense))

        # Monte Carlo Hit-or-Miss
        np.random.seed(0)
        xs = np.random.uniform(a, b, N)
        ys = np.random.uniform(y_min, y_max, N)
        fx_vals_samples = np.nan_to_num(f(xs))
        success_mask = ((ys >= 0) & (ys <= fx_vals_samples)) | ((ys <= 0) & (ys >= fx_vals_samples))
        count = np.sum(success_mask)

        rect_area = (b - a) * (y_max - y_min)
        mc_estimate = count / N * rect_area

        # Método promedio
        mc_prom = (b - a) * np.mean(fx_vals_samples)

        # Gauss-Legendre
        nodes, weights = leggauss(n_gauss)
        trans_nodes = 0.5*(nodes+1)*(b-a)+a
        gauss_val = 0.5*(b-a)*np.sum(weights * f(trans_nodes))

        # Armar JSON
        result = {
            "funcion": func_str,
            "intervalo": [a, b],
            "muestras": N,
            "montecarlo_hit_or_miss": float(mc_estimate),
            "montecarlo_promedio": float(mc_prom),
            "gauss_legendre": float(gauss_val),
            "rect_area": float(rect_area),
            "exitos": int(count),
            "fx_sample_mean": float(np.mean(fx_vals_samples))
        }

        return result

    except Exception as e:
        return {"error": str(e)}

# Ejecución directa por consola
if __name__ == "__main__":
    # Ejemplo: python script.py "sin(x)+1" 0 3.1416 1000 5
    if len(sys.argv) >= 5:
        func = sys.argv[1]
        a = float(sys.argv[2])
        b = float(sys.argv[3])
        N = int(sys.argv[4])
        n_gauss = int(sys.argv[5]) if len(sys.argv) > 5 else 5

        result = simular_mc(func, a, b, N, n_gauss)
        print(json.dumps(result, indent=2))
    else:
        print(json.dumps({"error": "Uso: python script.py '<func>' a b N [n_gauss]"}, indent=2))
