import React, { useState, useRef } from "react";

function App() {
  const [preview, setPreview] = useState(null);
  const [b64, setB64] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const readFileAsBase64 = (file) =>
    new Promise((res, rej) => {
      const reader = new FileReader();
      reader.onerror = rej;
      reader.onload = () => res(reader.result);
      reader.readAsDataURL(file);
    });

  const handleFile = async (file) => {
    if (!file) return;
    try {
      const dataUrl = await readFileAsBase64(file);
      setPreview(dataUrl);
      // strip "data:*/*;base64," prefix for compact query param
      const commaIndex = dataUrl.indexOf(",");
      setB64(dataUrl.slice(commaIndex + 1));
      setResult(null);
      setError(null);
    } catch (e) {
      setError("Failed to read file");
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const handleChoose = (e) => {
    const file = e.target.files[0];
    handleFile(file);
  };

  const handleSend = async () => {
    if (!b64) {
      setError("Please select an image first.");
      return;
    }
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      // encodeURIComponent because base64 contains + / =
      const resp = await fetch(
        `http://localhost:8000/predict?b64=${encodeURIComponent(b64)}`
      );
      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(txt || "Server error");
      }
      const json = await resp.json();
      setResult(json.predicted_class ?? JSON.stringify(json));
    } catch (e) {
      setError(e.message || "Request failed");
    } finally {
      setLoading(false);
    }
  };

  const styles = {
    page: {
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
      background:
        "linear-gradient(135deg, #091236 0%, #1E215D 40%, #57C7FF 100%)",
      color: "#fff",
      fontFamily: "Inter, system-ui, Arial",
    },
    card: {
      width: "100%",
      maxWidth: 920,
      borderRadius: 16,
      padding: 24,
      boxShadow: "0 10px 30px rgba(2,6,23,0.6)",
      background: "linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))",
      display: "flex",
      gap: 20,
      alignItems: "center",
      flexWrap: "wrap",
    },
    left: { flex: "1 1 320px" },
    right: {
      flex: "1 1 240px",
      display: "flex",
      flexDirection: "column",
      gap: 12,
    },
    drop: {
      border: "2px dashed rgba(255,255,255,0.18)",
      borderRadius: 12,
      padding: 18,
      textAlign: "center",
      cursor: "pointer",
      minHeight: 220,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "column",
    },
    preview: { maxWidth: "100%", maxHeight: 280, borderRadius: 8, boxShadow: "0 6px 18px rgba(0,0,0,0.5)" },
    button: {
      background: "linear-gradient(90deg,#34D399,#06B6D4)",
      border: "none",
      padding: "10px 16px",
      borderRadius: 10,
      color: "#06202A",
      fontWeight: 600,
      cursor: "pointer",
    },
    smallBtn: {
      background: "transparent",
      border: "1px solid rgba(255,255,255,0.12)",
      padding: "8px 10px",
      borderRadius: 8,
      color: "#fff",
      cursor: "pointer",
    },
    meta: { fontSize: 13, opacity: 0.9 },
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.left}>
          <div
            style={styles.drop}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
            title="Click or drop image"
          >
            {!preview ? (
              <>
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" style={{opacity:0.9}}>
                  <path d="M12 3v10" stroke="#A7F3D0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M21 15a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4" stroke="#93C5FD" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <h3 style={{marginTop:12}}>Drop an image or click to select</h3>
                <p style={{marginTop:6, fontSize:13, opacity:0.9}}>PNG / JPG — the app will preview and send it to the classifier</p>
              </>
            ) : (
              <img src={preview} alt="preview" style={styles.preview} />
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleChoose}
              style={{ display: "none" }}
            />
          </div>
        </div>

        <div style={styles.right}>
          <div style={{display:"flex", gap:8, alignItems:"center", justifyContent:"space-between"}}>
            <div>
              <div style={{fontSize:18, fontWeight:700}}>Leaf Classifier</div>
              <div style={styles.meta}>Upload a leaf photo to get a prediction</div>
            </div>
            <div style={{display:"flex", gap:8}}>
              <button
                style={styles.smallBtn}
                onClick={() => {
                  setPreview(null);
                  setB64(null);
                  setResult(null);
                  setError(null);
                }}
              >
                Clear
              </button>
              <button style={styles.button} onClick={handleSend} disabled={loading}>
                {loading ? "Predicting..." : "Predict"}
              </button>
            </div>
          </div>

          <div style={{marginTop:12, padding:12, borderRadius:8, background:"rgba(0,0,0,0.18)"}}>
            <div style={{fontSize:13, color:"#E6FFFA", marginBottom:8}}>Result</div>
            <div style={{minHeight:36, display:"flex", alignItems:"center"}}>
              {loading ? (
                <div style={{opacity:0.9}}>Sending image to server…</div>
              ) : error ? (
                <div style={{color:"#FFD2D2"}}>{error}</div>
              ) : result ? (
                <div style={{fontWeight:700, fontSize:18}}>{result}</div>
              ) : (
                <div style={{opacity:0.85}}>No prediction yet</div>
              )}
            </div>
          </div>

          <div style={{marginTop:8, fontSize:12, opacity:0.85}}>
            Tip: You can drag & drop images, or paste screenshots. The app sends a compact base64 payload to the backend.
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
