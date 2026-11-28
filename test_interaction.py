import os
from pathlib import Path
from google import genai

# Load .env
env_file = Path(__file__).parent / ".env"
if env_file.exists():
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, val = line.split("=", 1)
            os.environ[key.strip()] = val.strip()

client = genai.Client()

def test_interaction():
    print("Calling client.interactions.create with model 'gemini-3-flash-preview'...", flush=True)
    interaction = client.interactions.create(
        model="gemini-3-flash-preview",
        input="Please confirm in one sentence that the Gemini Interactions API is working properly.",
    )
    print("\n--- Interaction Output ---", flush=True)
    print(interaction.output_text, flush=True)
    print("--------------------------\n", flush=True)

if __name__ == "__main__":
    test_interaction()
