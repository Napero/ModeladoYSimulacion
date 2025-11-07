import numpy as np
import scipy.integrate as spi
import json

def montecarlo_integral(N=10000, seed=0):
    """
    Estima una integral doble usando Montecarlo y la compara con cuadratura de Gauss.

    Args:
        N (int): número de puntos aleatorios
        seed (int): semilla para reproducibilidad

    Returns:
        str: resultados en formato JSON
    """

    # Establecer semilla
    np.random.seed(seed)

    # Definir la función a integrar
    def funcion(x, y):
        return np.exp(x)  # Ejemplo: e^x

    # Límites de integración
    x_min, x_max = 0, 1
    y_min, y_max = 0, 1

    # Generar puntos aleatorios
    x_random = np.random.uniform(x_min, x_max, N)
    y_random = np.random.uniform(y_min, y_max, N)

    # Evaluar función
    valores = funcion(x_random, y_random)

    # Área del dominio
    area = (x_max - x_min) * (y_max - y_min)

    # Integral por Montecarlo
    integral_montecarlo = area * np.mean(valores)

    # Integral exacta con cuadratura de Gauss
    integral_exacta_nquad, _ = spi.nquad(funcion, [[x_min, x_max], [y_min, y_max]])

    # Estadísticos
    media = np.mean(valores)
    varianza = np.var(valores, ddof=1)
    desviacion_estandar = np.std(valores, ddof=1)
    error_estandar = desviacion_estandar / np.sqrt(N)

    # Intervalo de confianza 95%
    z_score = 1.96
    intervalo_confianza = (
        integral_montecarlo - z_score * error_estandar,
        integral_montecarlo + z_score * error_estandar
    )

    # Valores extremos generados
    x_min_generated = np.min(x_random)
    x_max_generated = np.max(x_random)
    y_min_generated = np.min(y_random)
    y_max_generated = np.max(y_random)

    # Construir salida JSON
    salida = {
        "parametros": {
            "N": N,
            "semilla": seed,
            "dominio": {
                "x": [x_min, x_max],
                "y": [y_min, y_max]
            }
        },
        "resultados": {
            "integral_montecarlo": integral_montecarlo,
            "integral_exacta_gauss": integral_exacta_nquad,
            "media": media,
            "varianza": varianza,
            "desviacion_estandar": desviacion_estandar,
            "error_estandar": error_estandar,
            "intervalo_confianza_95": intervalo_confianza,
            "x_min_generado": x_min_generated,
            "x_max_generado": x_max_generated,
            "y_min_generado": y_min_generated,
            "y_max_generado": y_max_generated
        }
    }

    return json.dumps(salida, indent=4)


# Ejemplo de uso
if __name__ == "__main__":
    print(montecarlo_integral(N=10000, seed=0))
