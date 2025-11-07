# -*- coding: utf-8 -*-
import sympy as sp
import json

def resolver_edo_integrando(func_str: str, t0: float = None, y0: float = None):
    """
    Resuelve y muestra:
      - Solución general (y particular si hay CI) con dsolve
      - Forma integrada implícita si la EDO es separable y'(t)=f(y)

    Args:
        func_str (str): f(t,y) como string (ej: "-y + sin(t)" o "y**2 - y")
        t0 (float, opcional): punto de la condición inicial
        y0 (float, opcional): valor y(t0) de la condición inicial

    Returns:
        str: JSON con solución general, particular y forma integrada (si aplica)
    """
    # Símbolos
    t = sp.Symbol('t')
    Y = sp.Symbol('y')            # símbolo "plano" para detectar separabilidad
    y = sp.Function('y')          # función y(t)

    # Parsear f(t,y) con y como símbolo, y luego construir f(t, y(t))
    f_ty_symbolic = sp.sympify(func_str, locals={'t': t, 'y': Y})   # f(t, Y)
    f_ty_function = f_ty_symbolic.subs({Y: y(t)})                   # f(t, y(t))

    # EDO: y'(t) = f(t, y(t))
    ode = sp.Eq(sp.diff(y(t), t), f_ty_function)

    # Solución con dsolve
    sol_eq = None
    try:
        if t0 is not None and y0 is not None:
            sol_eq = sp.dsolve(ode, ics={y(t0): y0})
        else:
            sol_eq = sp.dsolve(ode)
    except Exception:
        pass

    # Forma integrada implícita si es separable del tipo y' = f(y)
    forma_integrada = None
    try:
        # Si f no depende de t, entonces y' = f(y) es separable
        if not f_ty_symbolic.has(t):
            integrand = sp.simplify(1 / f_ty_symbolic)  # 1/f(y)
            # Usamos fracciones parciales para que Sympy dé logaritmos sumados
            integrand_apart = sp.apart(integrand, Y)
            Fy = sp.integrate(integrand_apart, (Y))     # ∫ dy / f(y)
            C = sp.Symbol('C1')
            # Forma: F(y) = t + C
            forma_integrada = sp.Eq(Fy, t + C)

            # Si hay CI, reemplazamos C por su valor (constante determinada)
            if t0 is not None and y0 is not None:
                const_val = sp.simplify(Fy.subs({Y: y0}) - t0)
                forma_integrada = sp.Eq(Fy, t + const_val)
    except Exception:
        pass

    # Preparar salida
    salida = {
        "edo": f"y'(t) = {sp.sstr(f_ty_symbolic)}",
        "solucion_general": None,
        "solucion_particular": None,
        "forma_integrada_implicita": sp.sstr(forma_integrada) if forma_integrada is not None else None,
        "latex": {
            "forma_integrada_implicita": sp.latex(forma_integrada) if forma_integrada is not None else None
        }
    }

    if sol_eq is not None:
        # dsolve suele devolver Eq(y(t), expr)
        try:
            salida["solucion_general"] = sp.sstr(sol_eq.rhs)
        except AttributeError:
            salida["solucion_general"] = sp.sstr(sol_eq)

        if t0 is not None and y0 is not None:
            # Con ics, dsolve ya devuelve la particular
            try:
                salida["solucion_particular"] = sp.sstr(sol_eq.rhs)
            except AttributeError:
                salida["solucion_particular"] = sp.sstr(sol_eq)

    return json.dumps(salida, indent=2, ensure_ascii=False)


# Soporte para ejecución por línea de comandos
if __name__ == "__main__":
    import sys
    args = sys.argv[1:]
    if not args:
        # Demo interactivo
        print(resolver_edo_integrando("y**2 - y"))
        print(resolver_edo_integrando("y**2 - y", t0=0, y0=0.5))
        print(resolver_edo_integrando("-y + sin(t)"))
    else:
        func_str = args[0]
        t0 = float(args[1]) if len(args) > 1 and args[1] != "" else None
        y0 = float(args[2]) if len(args) > 2 and args[2] != "" else None
        print(resolver_edo_integrando(func_str, t0, y0))
