paginas = ["Home"]


def ej2():
    while True:
        print("1. Visitar página")
        print("2. Volver atrás")
        print("3. Salir")

        try:
            opcion = int(input("Selecciona una opción: "))
        except ValueError:
            print("Opción no válida. Introduce un número.")
            continue

        if opcion == 3:
            break
        elif opcion == 1:
            pagina = input("¿A qué página quiere ir?: ")
            paginas.append(pagina)
            print(pagina)
        elif opcion == 2:
            print("Volviendo atrás...")
            if len(paginas) > 1:
                paginas.pop()
                print("Estás ahora mismo en " + paginas[-1])
            else:
                print("No hay página anterior")
        else:
            print("Opción no válida. Elige 1, 2 o 3.")


def ej3():
    lista_numeros = [2, 7, 1, 3, 1]
    salida = [-1] * len(lista_numeros)

    for i in range(len(lista_numeros)):
        for j in range(i + 1, len(lista_numeros)):
            if lista_numeros[j] > lista_numeros[i]:
                salida[i] = lista_numeros[j]
                break

    print(salida)
    return salida