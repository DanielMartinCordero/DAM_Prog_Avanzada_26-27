def busqueda_binaria(lista, num):
    izquierda = 0
    derecha = len(lista) - 1

    while izquierda <= derecha:
        medio = (izquierda + derecha) // 2

        if lista[medio] == num:
            return medio
        if lista[medio] < num:
            izquierda = medio + 1
        else:
            derecha = medio - 1

    return -1


if __name__ == "__main__":
    lista = [2, 7, 34, 55, 124, 453, 900]
    print(busqueda_binaria(lista, 7))