import { useRef, useState } from "react";
import { sendVoice } from "./api";

export default function VoiceEntry({ customerId, onSaved }) {
  const [recording, setRecording] = useState(false);
  const [language, setLanguage] = useState("");
  const [status, setStatus] = useState("");
  const recorder = useRef(null);
  const chunks = useRef([]);

  async function start() {
    setStatus("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
  audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
});
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (e) => chunks.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, { type: rec.mimeType });
        setStatus("Understanding...");
        try {
          const r = await sendVoice(customerId, blob, language);
          setStatus(`Heard: "${r.heard}" → ${r.parsed.item}, ${r.parsed.quantity} × ₹${r.parsed.price} = ₹${r.total}`);
          onSaved();
        } catch (err) {
          setStatus("Error: " + err.message);
        }
      };
      rec.start();
      recorder.current = rec;
      setRecording(true);
    } catch {
      setStatus("Microphone not allowed or not found");
    }
  }

  function stop() {
    recorder.current.stop();
    setRecording(false);
  }

  return (
    <div>
      <h3>Voice entry</h3>
      <select value={language} onChange={(e) => setLanguage(e.target.value)}>
        <option value="">Auto-detect language</option>
        <option value="ta">Tamil</option>
        <option value="hi">Hindi</option>
        <option value="en">English</option>
      </select>
      {recording ? (
        <button className="rec" onClick={stop}>⏹ Stop and save</button>
      ) : (
        <button onClick={start}>🎤 Speak an entry</button>
      )}
      {status && <p className="muted">{status}</p>}
    </div>
  );
}