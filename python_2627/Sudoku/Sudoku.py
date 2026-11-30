import math
from pathlib import Path


def obtenerCandidatos(fila, columna, sudoku):
    tamano = len(sudoku)
    usados = set(sudoku[fila])
    usados.update(sudoku[i][columna] for i in range(tamano))

    bloque = math.isqrt(tamano)
    inicio_fila = (fila // bloque) * bloque
    inicio_columna = (columna // bloque) * bloque
    for i in range(inicio_fila, inicio_fila + bloque):
        usados.update(sudoku[i][inicio_columna:inicio_columna + bloque])

    return set(range(1, tamano + 1)) - usados


def resolverSudoku(sudoku):
    tamano = len(sudoku)
    if tamano == 0 or any(len(fila) != tamano for fila in sudoku):
        raise ValueError("El sudoku debe ser una matriz cuadrada")
    bloque = math.isqrt(tamano)
    if bloque * bloque != tamano:
        raise ValueError("El tamaño del sudoku debe tener una raíz cuadrada exacta")

    cambiando = True
    while cambiando:
        cambiando = False
        candidatos_por_casilla = {}
        for fila in range(tamano):
            for columna in range(tamano):
                if sudoku[fila][columna] == 0:
                    candidatos = obtenerCandidatos(fila, columna, sudoku)
                    if not candidatos:
                        raise ValueError("El sudoku no tiene solución")
                    candidatos_por_casilla[(fila, columna)] = candidatos

        for (fila, columna), candidatos in candidatos_por_casilla.items():
            if len(candidatos) == 1:
                sudoku[fila][columna] = next(iter(candidatos))
                cambiando = True

    def buscar():
        mejor = None
        mejores_candidatos = None

        for fila in range(tamano):
            for columna in range(tamano):
                if sudoku[fila][columna] == 0:
                    candidatos = obtenerCandidatos(fila, columna, sudoku)
                    if not candidatos:
                        return False
                    if mejores_candidatos is None or len(candidatos) < len(mejores_candidatos):
                        mejor = (fila, columna)
                        mejores_candidatos = candidatos
                        if len(candidatos) == 1:
                            break
            if mejores_candidatos is not None and len(mejores_candidatos) == 1:
                break

        if mejor is None:
            return True

        fila, columna = mejor
        for candidato in mejores_candidatos:
            sudoku[fila][columna] = candidato
            if buscar():
                return True
            sudoku[fila][columna] = 0
        return False

    if not buscar():
        raise ValueError("El sudoku no tiene solución")
    return sudoku


def leerSudoku(ruta):
    sudoku = []
    with open(ruta, "r", encoding="utf-8") as fichero:
        for linea in fichero:
            linea = linea.strip()
            if linea:
                elementos = linea.strip("|").split("|")
                sudoku.append([int(elemento) for elemento in elementos])
    return sudoku


def escribirSudoku(sudoku, ruta):
    with open(ruta, "w", encoding="utf-8") as fichero:
        for fila in sudoku:
            fichero.write("|" + "|".join(str(elemento) for elemento in fila) + "|\n")


if __name__ == "__main__":
    ruta_base = Path(__file__).resolve().parent
    ruta_entrada = ruta_base / "sudoku_sin_resolver.txt"
    ruta_salida = ruta_base / "sudoku_resuelto.txt"

    sudoku = leerSudoku(ruta_entrada)
    sudoku_resuelto = resolverSudoku(sudoku)
    escribirSudoku(sudoku_resuelto, ruta_salida)
    print("SUDOKU")
