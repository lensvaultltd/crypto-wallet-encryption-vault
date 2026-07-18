import React, { useState, useEffect } from 'react';
import { Lock, Unlock, KeyRound, ShieldAlert } from 'lucide-react';

export default function App() {
  const [seedPhrase, setSeedPhrase] = useState('apple banana orange grape tiger lion elephant monkey guitar piano drum flute');
  const [password, setPassword] = useState('');
  const [vaultState, setVaultState] = useState(null);
  const [decryptedPhrase, setDecryptedPhrase] = useState('');
  const [error, setError] = useState('');

  const fetchVaultState = async () => {
      const res = await fetch('http://localhost:8000/api/vault/state/demo_user');
      const data = await res.json();
      if (data.ciphertext !== 'NO_VAULT_FOUND') {
          setVaultState(data.ciphertext);
      }
  };

  useEffect(() => { fetchVaultState(); }, []);

  const handleLock = async () => {
      setError('');
      if (!password) return setError("Master Password required");
      
      await fetch('http://localhost:8000/api/vault/lock', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ user_id: 'demo_user', seed_phrase: seedPhrase, master_password: password })
      });
      setPassword('');
      setSeedPhrase('');
      fetchVaultState();
  };

  const handleUnlock = async () => {
      setError('');
      if (!password) return setError("Master Password required");

      const res = await fetch('http://localhost:8000/api/vault/unlock', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ user_id: 'demo_user', master_password: password })
      });
      const data = await res.json();
      
      if (data.error) {
          setError(data.error);
      } else {
          setDecryptedPhrase(data.decrypted_seed);
      }
      setPassword('');
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-white flex items-center justify-center p-8 font-sans">
      <div className="max-w-4xl w-full grid grid-cols-2 gap-12">
          
          {/* Left Side: Wallet Interface */}
          <div className="bg-neutral-800 p-8 rounded-2xl shadow-2xl border border-neutral-700">
              <div className="flex items-center gap-3 mb-8">
                  <div className="p-3 bg-indigo-500 rounded-full"><KeyRound className="w-6 h-6 text-white"/></div>
                  <h1 className="text-2xl font-bold">Secure Enclave</h1>
              </div>

              {!vaultState ? (
                  // Create Vault
                  <div className="space-y-6">
                      <p className="text-neutral-400">Initialize your Zero-Knowledge Vault.</p>
                      <div>
                          <label className="block text-sm font-bold text-neutral-500 mb-2">12-Word BIP39 Seed Phrase</label>
                          <textarea 
                              value={seedPhrase} onChange={e => setSeedPhrase(e.target.value)}
                              className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-4 text-emerald-400 font-mono text-sm h-32"
                          />
                      </div>
                      <div>
                          <label className="block text-sm font-bold text-neutral-500 mb-2">Master Password (AES-256-GCM)</label>
                          <input 
                              type="password" value={password} onChange={e => setPassword(e.target.value)}
                              className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-4 text-white"
                              placeholder="Enter a strong password"
                          />
                      </div>
                      {error && <div className="text-red-500 text-sm font-bold">{error}</div>}
                      <button onClick={handleLock} className="w-full bg-indigo-600 hover:bg-indigo-700 font-bold py-4 rounded-lg flex justify-center items-center gap-2">
                          <Lock className="w-5 h-5"/> Encrypt & Store in Vault
                      </button>
                  </div>
              ) : (
                  // Unlock Vault
                  <div className="space-y-6">
                      <div className="p-4 bg-neutral-900 border border-neutral-700 rounded-lg mb-6">
                          <div className="text-xs font-bold text-neutral-500 mb-2 uppercase tracking-wider">Database State (Ciphertext)</div>
                          <div className="font-mono text-xs text-indigo-400 break-all">{vaultState}</div>
                      </div>

                      {decryptedPhrase ? (
                          <div className="p-6 bg-emerald-900/20 border border-emerald-500/50 rounded-lg">
                              <div className="text-emerald-500 font-bold mb-4 flex items-center gap-2"><Unlock className="w-5 h-5"/> Vault Unlocked</div>
                              <div className="font-mono text-emerald-400 text-sm leading-relaxed">{decryptedPhrase}</div>
                              <button onClick={() => setDecryptedPhrase('')} className="mt-6 w-full bg-neutral-700 hover:bg-neutral-600 font-bold py-3 rounded-lg">Lock Vault</button>
                          </div>
                      ) : (
                          <>
                              <div>
                                  <label className="block text-sm font-bold text-neutral-500 mb-2">Master Password to Decrypt</label>
                                  <input 
                                      type="password" value={password} onChange={e => setPassword(e.target.value)}
                                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-4 text-white"
                                      placeholder="Enter your master password"
                                  />
                              </div>
                              {error && <div className="text-red-500 text-sm font-bold flex items-center gap-2"><ShieldAlert className="w-4 h-4"/>{error}</div>}
                              <button onClick={handleUnlock} className="w-full bg-emerald-600 hover:bg-emerald-700 font-bold py-4 rounded-lg flex justify-center items-center gap-2">
                                  <Unlock className="w-5 h-5"/> Decrypt Vault
                              </button>
                          </>
                      )}
                  </div>
              )}
          </div>

          {/* Right Side: Educational Info */}
          <div className="flex flex-col justify-center space-y-6 text-neutral-400">
              <h2 className="text-2xl font-bold text-white mb-2">Zero-Knowledge Architecture</h2>
              <p>This repository demonstrates an enterprise-grade cryptographic vault designed to store highly sensitive Web3 seed phrases or private keys.</p>
              
              <div className="bg-neutral-800 p-6 rounded-xl border border-neutral-700">
                  <h3 className="font-bold text-white mb-2">1. Golang AES-256-GCM</h3>
                  <p className="text-sm">Encryption is handled by a high-performance Golang microservice utilizing AES in Galois/Counter Mode, ensuring both confidentiality and data authenticity.</p>
              </div>

              <div className="bg-neutral-800 p-6 rounded-xl border border-neutral-700">
                  <h3 className="font-bold text-white mb-2">2. Zero-Knowledge Design</h3>
                  <p className="text-sm">The Python Key Management API only receives and stores the resulting ciphertext blob. The database administrator has absolutely no mathematical way to read your seed phrase.</p>
              </div>
          </div>

      </div>
    </div>
  );
}
