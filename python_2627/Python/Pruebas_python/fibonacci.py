def fibonacci(n):
    if n < 0:
        raise ValueError("n debe ser un entero mayor o igual que cero")
    if n == 0:
        return 0
    if n == 1:
        return 1

    anterior, actual = 0, 1
    for _ in range(2, n + 1):
        anterior, actual = actual, anterior + actual
    return actual


if __name__ == "__main__":
    print(fibonacci(4))