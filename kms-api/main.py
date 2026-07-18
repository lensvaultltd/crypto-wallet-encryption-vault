from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests

app = FastAPI(title="Zero-Knowledge Vault API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

CRYPTO_CORE_URL = "http://crypto-core:8080/api/v1"

# Mock DB: User -> Encrypted Vault Blob
database = {}

class VaultPayload(BaseModel):
    user_id: str
    seed_phrase: str
    master_password: str

class UnlockPayload(BaseModel):
    user_id: str
    master_password: str

@app.post("/api/vault/lock")
def lock_vault(payload: VaultPayload):
    # Route to Crypto Core
    res = requests.post(f"{CRYPTO_CORE_URL}/encrypt", json={
        "plaintext": payload.seed_phrase,
        "master_password": payload.master_password
    }).json()
    
    # Store ONLY ciphertext
    database[payload.user_id] = res["data"]
    return {"status": "success", "ciphertext_stored": res["data"]}

@app.post("/api/vault/unlock")
def unlock_vault(payload: UnlockPayload):
    ciphertext = database.get(payload.user_id)
    if not ciphertext:
        return {"error": "Vault not found"}
        
    # Route to Crypto Core
    res = requests.post(f"{CRYPTO_CORE_URL}/decrypt", json={
        "ciphertext": ciphertext,
        "master_password": payload.master_password
    }).json()
    
    if "error" in res:
        return {"error": res["error"]}
        
    return {"status": "success", "decrypted_seed": res["data"]}

@app.get("/api/vault/state/{user_id}")
def get_vault_state(user_id: str):
    # Returns the encrypted blob without unlocking
    return {"ciphertext": database.get(user_id, "NO_VAULT_FOUND")}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
