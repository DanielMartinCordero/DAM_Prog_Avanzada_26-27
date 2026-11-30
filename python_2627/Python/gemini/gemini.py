import os
import time

from google import genai
from google.genai import errors


API_KEY = os.environ.get("GEMINI_API_KEY")
if not API_KEY:
    raise RuntimeError(
        "Configura la variable de entorno GEMINI_API_KEY antes de ejecutar el programa."
    )

client = genai.Client(api_key=API_KEY)

for intento in range(5):
    try:
        interaction = client.interactions.create(
            model="gemini-3.1-flash-lite",
            input="¿Por qué mi amigo Jesús es tan pesado?",
        )
        print(interaction.output_text)
        break
    except errors.ServerError:
        if intento < 4:
            print(f"Servidor ocupado. Reintentando... intento {intento + 1}/5")
            time.sleep(3)
        else:
            print("Gemini sigue saturado. Prueba de nuevo más tarde.")