from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional
import base64
import io
from PIL import Image
import urllib.request

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Hello, FastAPI!"}

@app.get("/items/{item_id}")
def read_item(item_id: int, q: Optional[str] = None):
    return {"item_id": item_id, "q": q}

@app.get("/predict")
def predict(b64: Optional[str] = Query(None), image_url: Optional[str] = Query(None)):
    """
    Predict class for an image.
    Provide either:
      - b64: image as base64 (no data:* prefix, just raw base64), or
      - image_url: a URL pointing to the image.
    The function converts to a PIL.Image and calls model(image).
    """
    if not b64 and not image_url:
        raise HTTPException(status_code=400, detail="Provide 'b64' or 'image_url' query param")

    # obtain raw bytes
    try:
        if b64:
            image_bytes = base64.b64decode(b64)
        else:
            with urllib.request.urlopen(image_url) as resp:
                image_bytes = resp.read()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to obtain image: {e}")

    try:
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to decode image: {e}")

    # Call to your model - keep as-is so you can wire your actual model later.
    try:
        predicted = model(image)  # <-- replace/implement your model externally
    except NameError:
        # Model not yet provided; return a clear message for you to replace later.
        predicted = "MODEL_NOT_LOADED"
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Model error: {e}")

    return {"predicted_class": predicted}
