package main

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"

	"github.com/gorilla/mux"
	"golang.org/x/crypto/pbkdf2"
	"crypto/sha256"
)

type EncryptRequest struct {
	Plaintext      string `json:"plaintext"`
	MasterPassword string `json:"master_password"`
}

type DecryptRequest struct {
	Ciphertext     string `json:"ciphertext"`
	MasterPassword string `json:"master_password"`
}

type Response struct {
	Data  string `json:"data"`
	Error string `json:"error,omitempty"`
}

const salt = "satoshi_nakamoto_fixed_salt_for_demo"

func deriveKey(password string) []byte {
	// PBKDF2 for key derivation
	return pbkdf2.Key([]byte(password), []byte(salt), 100000, 32, sha256.New)
}

func encrypt(w http.ResponseWriter, r *http.Request) {
	var req EncryptRequest
	json.NewDecoder(r.Body).Decode(&req)

	key := deriveKey(req.MasterPassword)
	block, _ := aes.NewCipher(key)
	gcm, _ := cipher.NewGCM(block)

	nonce := make([]byte, gcm.NonceSize())
	io.ReadFull(rand.Reader, nonce)

	ciphertext := gcm.Seal(nonce, nonce, []byte(req.Plaintext), nil)
	encoded := base64.StdEncoding.EncodeToString(ciphertext)

	json.NewEncoder(w).Encode(Response{Data: encoded})
}

func decrypt(w http.ResponseWriter, r *http.Request) {
	var req DecryptRequest
	json.NewDecoder(r.Body).Decode(&req)

	data, _ := base64.StdEncoding.DecodeString(req.Ciphertext)
	key := deriveKey(req.MasterPassword)

	block, _ := aes.NewCipher(key)
	gcm, _ := cipher.NewGCM(block)

	nonceSize := gcm.NonceSize()
	if len(data) < nonceSize {
		json.NewEncoder(w).Encode(Response{Error: "Invalid ciphertext"})
		return
	}

	nonce, ciphertext := data[:nonceSize], data[nonceSize:]
	plaintext, err := gcm.Open(nil, nonce, ciphertext, nil)
	
	if err != nil {
		json.NewEncoder(w).Encode(Response{Error: "Decryption Failed: Invalid Password or Corrupted Data"})
		return
	}

	json.NewEncoder(w).Encode(Response{Data: string(plaintext)})
}

func main() {
	r := mux.NewRouter()
	r.HandleFunc("/api/v1/encrypt", encrypt).Methods("POST")
	r.HandleFunc("/api/v1/decrypt", decrypt).Methods("POST")

	fmt.Println("AES-256-GCM Crypto Core listening on :8080")
	log.Fatal(http.ListenAndServe(":8080", r))
}
