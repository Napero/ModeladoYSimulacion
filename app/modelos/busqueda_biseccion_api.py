import sys
import math
import ast
import json

def make_func(expr):
    allowed_names = {k: getattr(math, k) for k in dir(math) if not k.startswith("__")}
    allowed_names.update({"abs": abs, "pow": pow})
    expr_ast = ast.parse(expr, mode='eval')
    code = compile(expr_ast, '<string>', 'eval')
    def f(x):
        return eval(code, {'__builtins__': {}}, {**allowed_names, 'x': x})
    return f

def biseccion(f, a, b, tol=1e-8, max_iter=50):
    history = []
    fa, fb = f(a), f(b)
    if fa * fb > 0:
        raise ValueError("f(a) y f(b) deben tener signos opuestos")
    for n in range(max_iter):
        c = (a + b) / 2
        fc = f(c)
        diff = abs(b - a)
        history.append({
            "iter": n,
            "a": a,
            "b": b,
            "c": c,
            "f(c)": fc,
            "error": diff
        })
        if abs(fc) < tol or diff < tol:
            return c, history
        if fa * fc < 0:
            b, fb = c, fc
        else:
            a, fa = c, fc
    return None, history

def main():
    if len(sys.argv) < 4:
        print(json.dumps({"error": "Uso: pytEhon busqueda_biseccion_api.py 'expr' a b [tol]"}))
        sys.exit(1)

    expr = sys.argv[1]
    a = float(sys.argv[2])
    b = float(sys.argv[3])
    tol = float(sys.argv[4]) if len(sys.argv) > 4 else 1e-8

    try:
        f = make_func(expr)
        root, hist = biseccion(f, a, b, tol)
        result = {
            "expr": expr,
            "intervalo": [a, b],
            "tolerancia": tol,
            "raiz": root,
            "convergio": root is not None,
            "historial": hist
        }
    except Exception as e:
        result = {"error": str(e)}

    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
