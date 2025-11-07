# -*- coding: utf-8 -*-
import json
import numpy as np
import sympy as sp

def runge_kutta_api(func_str: str, t0: float, y0: float, t_end: float, h: float):
    """
    Ejecuta varios métodos numéricos (Euler, Heun, Midpoint, RK2, Ralston, RK4)
    y devuelve un JSON con los resultados paso a paso.

    Args:
        func_str (str): función f(t,y) como string, ej: "t - y"
        t0 (float): valor inicial de t
        y0 (float): valor inicial de y
        t_end (float): tiempo final
        h (float): paso de integración

    Returns:
        str: JSON con resultados de cada método y comparación con solución analítica (si existe).
    """
    # --- Definir función f(t,y)
    t_sym, y_sym = sp.symbols("t y")
    expr = sp.sympify(func_str)
    f_lamb = sp.lambdify((t_sym, y_sym), expr, "numpy")

    def f(t, y):
        return f_lamb(t, y)

    # --- Intentar solución analítica con sympy
    solution_expr = None
    try:
        y_func = sp.Function("y")
        ode = sp.Eq(sp.Derivative(y_func(t_sym), t_sym), expr.subs({"y": y_func(t_sym)}))
        sol = sp.dsolve(ode, ics={y_func(t0): y0})
        solution_expr = sol.rhs
    except:
        pass

    # --- Métodos disponibles
    methods = ["Euler", "Heun", "Midpoint", "RK2", "Ralston", "RK4"]
    results = {m: [] for m in methods}

    n_steps = int((t_end - t0) / h)
    t_values = [t0 + i*h for i in range(n_steps + 1)]
    exact_values = []
    if solution_expr is not None:
        exact_values = [float(solution_expr.subs("t", ti)) for ti in t_values]

    # --- Funciones de actualización
    def step(method, t, y):
        if method == "Euler":
            return y + h * f(t, y)
        elif method == "Heun":
            k1 = f(t, y)
            k2 = f(t + h, y + h * k1)
            return y + h * (k1 + k2) / 2
        elif method == "Midpoint":
            k1 = f(t, y)
            k2 = f(t + h / 2, y + h * k1 / 2)
            return y + h * k2
        elif method == "RK2":
            k1 = f(t, y)
            k2 = f(t + h / 2, y + h * k1 / 2)
            return y + h * k2
        elif method == "Ralston":
            k1 = f(t, y)
            k2 = f(t + 3 * h / 4, y + 3 * h * k1 / 4)
            return y + h * (k1 + 2*k2) / 3
        elif method == "RK4":
            k1 = f(t, y)
            k2 = f(t + h / 2, y + h * k1 / 2)
            k3 = f(t + h / 2, y + h * k2 / 2)
            k4 = f(t + h, y + h * k3)
            return y + (h/6) * (k1 + 2*k2 + 2*k3 + k4)

    # --- Ejecutar métodos
    for method in methods:
        t, y = t0, y0
        method_results = []
        for i, ti in enumerate(t_values):
            y_exact = None
            error = None
            if solution_expr is not None:
                y_exact = float(solution_expr.subs("t", ti))
                error = abs(y - y_exact)
            method_results.append({
                "paso": i,
                "t": ti,
                "y": y,
                "y_exacta": y_exact,
                "error": error
            })
            if i < n_steps:
                y = step(method, ti, y)
        results[method] = method_results

    # --- Armar salida JSON
    salida = {
        "funcion": func_str,
        "t0": t0,
        "y0": y0,
        "t_end": t_end,
        "h": h,
        "n_steps": n_steps,
        "solucion_analitica": str(solution_expr) if solution_expr is not None else None,
        "resultados": results
    }

    return json.dumps(salida, indent=4)


# Ejemplo de uso
if __name__ == "__main__":
    # y' = t - y, con y(0)=1, t_end=2, h=0.5
    output = runge_kutta_api("t - y", t0=0, y0=1, t_end=2, h=0.5)
    print(output)
