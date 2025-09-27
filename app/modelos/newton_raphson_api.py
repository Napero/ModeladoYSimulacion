import sys, json, ast, math

def make_safe_func(expr: str):
    allowed = {k: getattr(math, k) for k in dir(math) if not k.startswith("__")}
    allowed.update({"abs": abs, "pow": pow})
    code = compile(ast.parse(expr, mode="eval"), "<string>", "eval")
    return lambda x: eval(code, {"__builtins__": {}}, {**allowed, "x": x})

def numerical_derivative(f, x, h=1e-6):
    return (f(x+h) - f(x-h)) / (2*h)

def newton_raphson(f, x0, df=None, tol=1e-8, max_iter=50):
    hist, x = [], x0
    for n in range(max_iter):
        fx, dfx = f(x), df(x) if df else numerical_derivative(f, x)
        if abs(dfx) < 1e-14: raise RuntimeError("Derivada ~0")
        x_next = x - fx/dfx
        abs_err, rel_err = abs(x_next - x), (abs(x_next - x)/abs(x_next) if x_next != 0 else float("inf"))
        hist.append((n, x, fx, dfx, abs_err, rel_err))
        if abs_err < tol:
            hist.append((n+1, x_next, f(x_next), df(x_next) if df else numerical_derivative(f, x_next), 0.0, 0.0))
            return x_next, hist
        x = x_next
    return None, hist

if __name__ == "__main__":
    if len(sys.argv) < 4:
        print(json.dumps({"error": "Uso: newton_raphson_api.py f_expr x0 tol [max_iter] [df_expr]"}))
        sys.exit(1)
    f_expr, x0, tol = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
    max_iter, df_expr = (int(sys.argv[4]) if len(sys.argv) > 4 else 50), (sys.argv[5] if len(sys.argv) > 5 else None)
    try:
        f = make_safe_func(f_expr)
        df = make_safe_func(df_expr) if df_expr else None
        root, hist = newton_raphson(f, x0, df, tol, max_iter)
        print(json.dumps({
            "method": "newton-raphson", "f_expr": f_expr, "df_expr": df_expr,
            "x0": x0, "tol": tol, "max_iter": max_iter, "root": root,
            "iterations": len(hist),
            "history": [{"n":n,"x":x,"f(x)":fx,"f'(x)":dfx,"err_abs":ea,"err_rel":er} for (n,x,fx,dfx,ea,er) in hist]
        }, indent=2, ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
