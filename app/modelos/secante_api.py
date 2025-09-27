import sys, json, ast, math

def make_safe_func(expr: str):
    allowed = {k: getattr(math, k) for k in dir(math) if not k.startswith("__")}
    allowed.update({"abs": abs, "pow": pow})
    code = compile(ast.parse(expr, mode="eval"), "<string>", "eval")
    return lambda x: eval(code, {"__builtins__": {}}, {**allowed, "x": x})

def metodo_secante(f, x0, x1, tol=1e-8, max_iter=50):
    hist, x_prev, x = [], x0, x1
    f_prev, fx = f(x_prev), f(x)
    for n in range(max_iter):
        denom = fx - f_prev
        if abs(denom) < 1e-14: raise RuntimeError("Denominador ~0")
        x_next = x - fx*(x - x_prev)/denom
        abs_err, rel_err = abs(x_next-x), (abs(x_next-x)/abs(x_next) if x_next != 0 else float("inf"))
        hist.append((n, x, x_next, abs_err, rel_err))
        if abs_err < tol:
            hist.append((n+1, x_next, x_next, 0.0, 0.0))
            return x_next, hist
        x_prev, x, f_prev, fx = x, x_next, fx, f(x_next)
    return None, hist

if __name__ == "__main__":
    if len(sys.argv) < 5:
        print(json.dumps({"error": "Uso: secante_api.py f_expr x0 x1 tol [max_iter]"}))
        sys.exit(1)
    f_expr, x0, x1, tol = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
    max_iter = int(sys.argv[5]) if len(sys.argv) > 5 else 50
    try:
        f = make_safe_func(f_expr)
        root, hist = metodo_secante(f, x0, x1, tol, max_iter)
        print(json.dumps({
            "method": "secante", "f_expr": f_expr,
            "x0": x0, "x1": x1, "tol": tol, "max_iter": max_iter, "root": root,
            "iterations": len(hist),
            "history": [{"n":n,"x":x,"x_next":xn,"err_abs":ea,"err_rel":er} for (n,x,xn,ea,er) in hist]
        }, indent=2, ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
