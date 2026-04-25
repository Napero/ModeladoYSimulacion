# -*- coding: utf-8 -*-
"""
Reconstrucción de señal de voz con métodos numéricos:
  1. Interpolación polinómica (muestra sobreajuste / fenómeno de Runge)
  2. Spline cúbico (interpola exactamente la señal ruidosa)
  3. Filtro de Kalman de orden 2 (modelo posición+velocidad)

Si ARCHIVO_AUDIO no existe, se genera una señal sintética de voz
(suma de sinusoides) para que el script sea auto-ejecutable sin archivos
externos.

Requisitos: numpy, scipy, matplotlib
Ejecutar:   python reconstruccion_voz.py
"""

import warnings
import numpy as np
import matplotlib
matplotlib.use("Agg")          # sin display; quitar para ver ventanas
import matplotlib.pyplot as plt
from scipy.io import wavfile
from scipy.interpolate import CubicSpline
import os

# =========================
# CONFIGURACIÓN
# =========================

ARCHIVO_AUDIO = "voz.wav"       # Cambiar por tu archivo real
DURACION_SEG = 3                # segundos a analizar
RUIDO_STD = 0.15                # intensidad del ruido artificial

# Parámetros para los métodos
GRADO_POLINOMIO = 80            # alto para mostrar sobreajuste tipo Runge
FRAGMENTO_POLINOMIO_MS = 30     # ventana corta para el polinomio

# Ventana corta para los gráficos (80 ms es legible)
VENTANA_GRAFICO_MS = 80

# =========================
# FUNCIONES AUXILIARES
# =========================

def normalizar_audio(audio):
    """Convierte a mono float64 normalizado en [-1, 1]."""
    audio = audio.astype(np.float64)
    if audio.ndim == 2:
        audio = audio.mean(axis=1)
    pico = np.max(np.abs(audio))
    if pico > 0:
        audio = audio / pico
    return audio


def mse(real, estimada):
    """Calcula el error cuadrático medio entre la señal real y la estimada."""
    return np.mean((real - estimada) ** 2)


def snr(real, estimada):
    """
    Calcula la relación señal-ruido (SNR) en dB.

    SNR = 10 * log10(energía_señal / energía_ruido), donde ruido = real - estimada.
    Retorna inf si el ruido es nulo.
    """
    ruido = real - estimada
    energia_senal = np.sum(real ** 2)
    energia_ruido = np.sum(ruido ** 2)
    if energia_ruido == 0:
        return float('inf')
    return 10 * np.log10(energia_senal / energia_ruido)


def generar_audio_sintetico(fs=22050, duracion=3):
    """
    Genera una señal sintética que imita la voz:
    suma de armónicos en el rango de frecuencia fundamental de la voz
    (80–300 Hz) con modulación de amplitud.
    """
    t = np.arange(int(fs * duracion)) / fs
    f0 = 120.0
    signal = (
        np.sin(2 * np.pi * f0 * t) * 0.50
        + np.sin(2 * np.pi * 2 * f0 * t) * 0.25
        + np.sin(2 * np.pi * 3 * f0 * t) * 0.15
        + np.sin(2 * np.pi * 4 * f0 * t) * 0.10
        + np.sin(2 * np.pi * 800 * t) * 0.05
        + np.sin(2 * np.pi * 1200 * t) * 0.03
    )
    # Envolvente tipo sílabas
    env = np.abs(np.sin(2 * np.pi * 2.5 * t)) + 0.1
    signal = signal * env
    return fs, signal.astype(np.float64)


# =========================
# MÉTODO 3: KALMAN DE ORDEN 2
# =========================
# Modelo de estado: [posición, velocidad]
# x_k = F * x_{k-1} + w_k   (proceso)
# z_k = H * x_k  + v_k      (medición)
#
# F = [[1, dt], [0, 1]]  →  modelo cinemático: posición += velocidad*dt
# H = [1, 0]             →  sólo medimos la amplitud

def filtro_kalman_orden2(z, dt=1.0, q=1e-2, r=0.02):
    """
    z:  señal observada (1-D)
    dt: paso temporal entre muestras (en muestras = 1.0)
    q:  intensidad del ruido del proceso (cuánto puede cambiar la velocidad)
    r:  varianza del ruido de medición
    """
    n = len(z)

    # Matrices del modelo
    F = np.array([[1.0, dt],
                  [0.0, 1.0]])
    H = np.array([[1.0, 0.0]])

    # Ruido de proceso (modelo de aceleración aleatoria)
    Q = q * np.array([[dt ** 4 / 4, dt ** 3 / 2],
                      [dt ** 3 / 2, dt ** 2]])

    R = np.array([[r]])

    # Estado inicial: posición = primera medición, velocidad = 0
    x = np.array([[z[0]], [0.0]])
    P = np.eye(2) * 1.0

    estimaciones = np.zeros(n)
    estimaciones[0] = z[0]

    I = np.eye(2)

    for k in range(1, n):
        # --- Predicción ---
        x = F @ x
        P = F @ P @ F.T + Q

        # --- Corrección ---
        innovacion = z[k] - (H @ x)[0, 0]
        S = H @ P @ H.T + R
        K = P @ H.T @ np.linalg.inv(S)     # ganancia de Kalman

        x = x + K * innovacion
        P = (I - K @ H) @ P

        estimaciones[k] = x[0, 0]

    return estimaciones


# =========================
# CARGA DEL AUDIO
# =========================

if os.path.isfile(ARCHIVO_AUDIO):
    fs, audio_raw = wavfile.read(ARCHIVO_AUDIO)
    audio = normalizar_audio(audio_raw)
    print(f"Audio cargado: {ARCHIVO_AUDIO}  (fs={fs} Hz)")
else:
    print(f"Advertencia: '{ARCHIVO_AUDIO}' no encontrado. "
          "Usando señal sintética de voz.")
    fs, audio = generar_audio_sintetico()
    audio = normalizar_audio(audio)

muestras = int(fs * DURACION_SEG)
audio = audio[:muestras]

# Vector de tiempo con espaciado exacto 1/fs
t = np.arange(len(audio)) / fs

# =========================
# SEÑAL CON RUIDO
# =========================

np.random.seed(0)
ruido = np.random.normal(0, RUIDO_STD, len(audio))
audio_ruidoso = audio + ruido

# =========================
# MÉTODO 1: POLINOMIO
# =========================
# El polinomio se ajusta sobre un fragmento corto para que el grado alto
# produzca sobreajuste / fenómeno de Runge visible.

ventana_pol = int(fs * FRAGMENTO_POLINOMIO_MS / 1000)
t_frag = t[:ventana_pol]
audio_frag_ruidoso = audio_ruidoso[:ventana_pol]
audio_frag_real = audio[:ventana_pol]

# Centrar y escalar t para reducir el mal condicionamiento numérico
t_norm = (t_frag - t_frag.mean()) / t_frag.std()

with warnings.catch_warnings():
    # RankWarning de mal condicionamiento es esperado/intencional a grado alto
    warnings.simplefilter("ignore", np.exceptions.RankWarning)
    coef = np.polyfit(t_norm, audio_frag_ruidoso, GRADO_POLINOMIO)
polinomio = np.poly1d(coef)
audio_polinomio = polinomio(t_norm)

# =========================
# MÉTODO 2: SPLINE CÚBICO
# =========================
# Se interpola sobre todas las muestras; el spline sigue exactamente la
# señal ruidosa (interpolación exacta, no suavizado).

spline = CubicSpline(t, audio_ruidoso)
audio_spline = spline(t)

# =========================
# MÉTODO 3: FILTRO DE KALMAN (ORDEN 2)
# =========================

audio_kalman = filtro_kalman_orden2(
    audio_ruidoso,
    dt=1.0,
    q=5e-2,
    r=RUIDO_STD ** 2
)

# =========================
# MÉTRICAS
# =========================

print("============================================================")
print(" RECONSTRUCCIÓN DE VOZ CON MÉTODOS NUMÉRICOS")
print("============================================================\n")

print("Modelo:")
print("  z_k = x_k + v_k")
print("  donde x_k es la señal real, z_k la observada y v_k el ruido.\n")

print("MÉTRICAS GLOBALES (sobre toda la señal):")
print(f"  Audio ruidoso  | MSE = {mse(audio, audio_ruidoso):.6f} "
      f"| SNR = {snr(audio, audio_ruidoso):.2f} dB")
print(f"  Spline cúbico  | MSE = {mse(audio, audio_spline):.6f} "
      f"| SNR = {snr(audio, audio_spline):.2f} dB")
print(f"  Kalman (ord.2) | MSE = {mse(audio, audio_kalman):.6f} "
      f"| SNR = {snr(audio, audio_kalman):.2f} dB")

print(f"\nMÉTRICA LOCAL (polinomio sobre fragmento de {FRAGMENTO_POLINOMIO_MS} ms):")
print(f"  Polinomio g={GRADO_POLINOMIO} | MSE = {mse(audio_frag_real, audio_polinomio):.6f} "
      f"| SNR = {snr(audio_frag_real, audio_polinomio):.2f} dB")
print(f"  (ruidoso mismo fragmento)    | MSE = {mse(audio_frag_real, audio_frag_ruidoso):.6f} "
      f"| SNR = {snr(audio_frag_real, audio_frag_ruidoso):.2f} dB")

# =========================
# GRÁFICOS
# =========================

ventana_graf = int(fs * VENTANA_GRAFICO_MS / 1000)
sl = slice(0, ventana_graf)

fig, axes = plt.subplots(3, 1, figsize=(13, 9), sharex=False)

# (1) Señal original vs ruidosa
axes[0].plot(t[sl] * 1000, audio[sl], label="Original", linewidth=1.2)
axes[0].plot(t[sl] * 1000, audio_ruidoso[sl], label="Con ruido",
             alpha=0.5, linewidth=0.8)
axes[0].set_title("Señal original vs señal ruidosa")
axes[0].set_ylabel("Amplitud")
axes[0].legend(loc="upper right")
axes[0].grid(True, alpha=0.3)

# (2) Spline vs Kalman vs original
axes[1].plot(t[sl] * 1000, audio[sl], label="Original",
             linewidth=1.2, color="black")
axes[1].plot(t[sl] * 1000, audio_spline[sl], label="Spline cúbico",
             alpha=0.7, linewidth=0.9)
axes[1].plot(t[sl] * 1000, audio_kalman[sl], label="Kalman (orden 2)",
             linewidth=1.3, color="red")
axes[1].set_title("Reconstrucción: Spline vs Kalman")
axes[1].set_ylabel("Amplitud")
axes[1].legend(loc="upper right")
axes[1].grid(True, alpha=0.3)

# (3) Polinomio sobre el fragmento corto (sobreajuste / Runge visible)
t_frag_ms = t_frag * 1000
axes[2].plot(t_frag_ms, audio_frag_real, label="Original (fragmento)",
             linewidth=1.2, color="black")
axes[2].plot(t_frag_ms, audio_frag_ruidoso, label="Con ruido",
             alpha=0.4, linewidth=0.8)
axes[2].plot(t_frag_ms, audio_polinomio,
             label=f"Polinomio grado {GRADO_POLINOMIO}",
             linewidth=1.2, color="green")
axes[2].set_title(f"Interpolación polinómica "
                  f"(fragmento de {FRAGMENTO_POLINOMIO_MS} ms — sobreajuste)")
axes[2].set_xlabel("Tiempo [ms]")
axes[2].set_ylabel("Amplitud")
axes[2].legend(loc="upper right")
axes[2].grid(True, alpha=0.3)

plt.tight_layout()
plt.savefig("reconstruccion_voz.png", dpi=120)
print("\nGráfico guardado: reconstruccion_voz.png")

# =========================
# GUARDAR AUDIOS RESULTANTES
# =========================

def guardar_wav(nombre, senial, sample_rate):
    """Normaliza a [-1, 1], convierte a int16 y guarda como WAV."""
    senial = np.array(senial, dtype=np.float64)
    pico = np.max(np.abs(senial))
    if pico > 0:
        senial = senial / pico
    senial_int16 = np.clip(senial * 32767, -32768, 32767).astype(np.int16)
    wavfile.write(nombre, sample_rate, senial_int16)


guardar_wav("audio_original.wav", audio, fs)
guardar_wav("audio_ruidoso.wav", audio_ruidoso, fs)
guardar_wav("audio_spline.wav", audio_spline, fs)
guardar_wav("audio_kalman.wav", audio_kalman, fs)

print("\nArchivos generados:")
print("  audio_original.wav")
print("  audio_ruidoso.wav")
print("  audio_spline.wav")
print("  audio_kalman.wav")
print("  reconstruccion_voz.png")
print("\nNota: el polinomio NO se guarda como wav porque solo se calcula")
print("sobre un fragmento corto (el sobreajuste tiene sentido visual,")
print("pero no auditivo — el polinomio no es una alternativa real para audio).")
