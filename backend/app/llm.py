import requests
import json

LLAMA_API_URL = "http://localhost:11434/api/generate"

def get_llm_response(context: str, query: str, stream: bool = False) -> str:
    import requests

    prompt = f"""You are a helpful course assistant. Use the provided context to answer the user's question.

CONTEXT:
{context}

QUESTION:
{query}

ANSWER:"""

    payload = {
        "model": "llama3.2:latest",
        "prompt": prompt,
        "temperature": 0.3,
        "stream": stream
    }

    try:
        response = requests.post("http://localhost:11434/api/generate", json=payload, stream=stream)
        if stream:
            # Return a generator
            for line in response.iter_lines(decode_unicode=True):
                if line.strip():
                    try:
                        yield json.loads(line)["response"]
                    except:
                        continue
        else:
            result = response.json()
            return result.get("response", "").strip()
    except Exception as e:
        print("LLaMA API call failed:", e)
        return "Sorry, I couldn’t generate a response."

def stream_llm_response(context: str, query: str, source_chunks: list[str]):
    import requests
    import json

    prompt = f"""You are a helpful course assistant. Use the provided context to answer the user's question.

CONTEXT:
{context}

QUESTION:
{query}

ANSWER:"""

    payload = {
        "model": "llama3.2:latest",
        "prompt": prompt,
        "temperature": 0.3,
        "stream": True
    }

    try:
        response = requests.post(LLAMA_API_URL, json=payload, stream=True)
        for line in response.iter_lines(decode_unicode=True):
            if line.strip():
                try:
                    data = json.loads(line)
                    token = data.get("response", "")
                    if token:
                        yield token  # stream tokens normally
                except Exception as e:
                    print("Streaming parse error:", e)

        # ✅ Yield clean chunk metadata markers at the very end
        yield "[[CHUNKS]]"
        for chunk in source_chunks:
            yield chunk.strip() + "\n---"
        yield "[[/CHUNKS]]"

    except Exception as e:
        print("Streaming failed:", e)
        yield "\n⚠️ LLM error during streaming."
