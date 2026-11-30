from pathlib import Path


RUTA_TEXTO = Path(__file__).with_name("texto.txt")


def estadisticasTexto(ruta=RUTA_TEXTO):
    with open(ruta, "r", encoding="utf-8") as mi_fichero:
        lineas = mi_fichero.readlines()

    contadorCaracteres = sum(len(linea) for linea in lineas)
    palabras = sum(len(linea.split()) for linea in lineas)

    resultado = [lineas, contadorCaracteres, palabras]
    return resultado


def eliminaLetras(ruta=RUTA_TEXTO):
    ficheroLimpio = []
    with open(ruta, "r", encoding="utf-8") as fichero:
        lineas = fichero.readlines()
        for linea in lineas:
            palabras = linea.split()
            for palabra in palabras:
                if len(palabra) > 4:
                    ficheroLimpio.append(palabra)
    return ficheroLimpio


def toFile(palabras, ruta_salida):
    with open(ruta_salida, "w", encoding="utf-8") as fichero:
        fichero.write(" ".join(palabras))


if __name__ == "__main__":
    resultado = estadisticasTexto()
    print(resultado)
    palabras = eliminaLetras()
    print(palabras)
    toFile(palabras, RUTA_TEXTO.with_name("texto_sin_palabras_4_caracteres.txt"))