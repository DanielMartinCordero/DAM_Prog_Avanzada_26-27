def es_par_recur(n):
    if n < 0:
        n = -n
    if n == 0:
        return True
    if n == 1:
        return False
    return es_par_recur(n - 2)


def es_mayor(lista):
    if not lista:
        raise ValueError("La lista no puede estar vacía")
    num_mayor = lista[0]
    for numero in lista[1:]:
        if numero > num_mayor:
            num_mayor = numero
    return num_mayor


def es_mayor_recur(lista):
    if not lista:
        raise ValueError("La lista no puede estar vacía")
    if len(lista) == 1:
        return lista[0]

    primero = lista[0]
    mayor_sublista = es_mayor_recur(lista[1:])
    return primero if primero > mayor_sublista else mayor_sublista


def suma_recur(lista):
    if not lista:
        return 0
    if len(lista) == 1:
        return lista[0]
    return lista[0] + suma_recur(lista[1:])


if __name__ == "__main__":
    print(es_par_recur(7))
    print(f"El número más grande es: {es_mayor([32, -43, 56])}")
    print(f"El número más grande es: {es_mayor_recur([32, -43, 56])}")
    print(suma_recur([2, 2, 2]))