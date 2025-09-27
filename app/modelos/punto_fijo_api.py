import sys, json, ast, math

def make_safe_func(expr: str):
    allowed = {k: getattr(math, k) for k in dir(math) if not k.startswith("__")}
    allowed.update({"abs": abs, "pow": pow})
    code = compile(ast.parse(expr, mode="eval"), "<string>", "eval")
    return lambda x: eval(code, {"__builtins__": {}}, {**allowed, "x": x})

def punto_fijo(g, x0, tol=1e-8, max_iter=50):
    hist, x = [], x0
    for n in range(max_iter):
        x_next = g(x)
        abs_err, rel_err = abs(x_next-x), (abs(x_next-x)/abs(x_next) if x_next != 0 else float("inf"))
        hist.append((n, x, x_next, abs_err, rel_err))
        if abs_err < tol:
            hist.append((n+1, x_next, g(x_next), 0.0, 0.0))
            return x_next, hist
        x = x_next
    return None, hist

if __name__ == "__main__":
    if len(sys.argv) < 4:
        print(json.dumps({"error": "Uso: punto_fijo_api.py g_expr x0 tol [max_iter]"}))
        sys.exit(1)
    g_expr, x0, tol = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
    max_iter = int(sys.argv[4]) if len(sys.argv) > 4 else 50
    try:
        g = make_safe_func(g_expr)
        root, hist = punto_fijo(g, x0, tol, max_iter)
        print(json.dumps({
            "method": "punto-fijo", "g_expr": g_expr,
            "x0": x0, "tol": tol, "max_iter": max_iter, "root": root,
            "iterations": len(hist),
            "history": [{"n":n,"x":x,"g(x)":gx,"err_abs":ea,"err_rel":er} for (n,x,gx,ea,er) in hist]
        }, indent=2, ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
