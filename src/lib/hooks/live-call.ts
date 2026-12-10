"use client";

/* Appel « en direct » avec l'IA vocale (comme une vraie conversation au téléphone).
   Le son passe directement entre le téléphone et OpenAI (WebRTC) : l'IA entend en continu,
   affiche ce qu'elle comprend au fil de la phrase, répond dès qu'on a fini et se tait si on la coupe. */

export type LiveState = "listening" | "thinking" | "speaking";
export type LiveCall = { hangUp: () => void };

type Where = { slug?: string; siteId?: string; conv: string; lang?: string };
type Handlers = {
  onState: (s: LiveState) => void;
  /** Ce que la personne dit, au fil de l'eau (final = phrase terminée). */
  onHeard: (text: string, final: boolean) => void;
  /** Ce que l'assistant est en train de dire (au fil de l'eau). */
  onSaying: (text: string) => void;
  /** Ce que l'assistant a dit (phrase complète). */
  onReply: (text: string) => void;
  /** Volume du micro (0 à 1), pour animer le cercle. */
  onLevel?: (v: number) => void;
  /** Fin de l'appel côté serveur ou connexion perdue. */
  onEnd: (reason: "erreur" | "option") => void;
};

/** Durée maximale d'un appel (protège le crédit) : 3 minutes, soit au pire ≈ 22 centimes. Une réservation prend 1 à 2 minutes. */
const MAX_MS = 3 * 60 * 1000;
/** 25 secondes avant la fin, l'assistant conclut poliment. */
const WRAP_MS = MAX_MS - 25 * 1000;

/**
 * Démarre l'appel en direct. Renvoie null si ce mode n'est pas disponible (on garde alors l'appel classique),
 * ou false si l'option IA du commerçant est terminée.
 */
export async function startLiveCall(where: Where, voice: "homme" | "femme", hello: string, h: Handlers): Promise<LiveCall | null | false> {
  if (typeof RTCPeerConnection === "undefined" || !navigator.mediaDevices?.getUserMedia) return null;
  let session: { secret: string; model: string; book: string; greet: string };
  try {
    const r = await fetch("/api/voix/direct", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: where.slug, siteId: where.siteId, conv: where.conv, voice, lang: where.lang ?? "fr" }),
    });
    if (r.status === 402) return false;
    if (!r.ok) return null;
    session = await r.json();
    if (!session.secret) return null;
  } catch {
    return null;
  }

  let mic: MediaStream;
  try {
    mic = await navigator.mediaDevices.getUserMedia({
      // Le filtre anti-bruit du téléphone étouffe la voix sur les petits micros : c'est OpenAI qui filtre le bruit.
      // Le gain automatique remonte une voix faible (plus besoin de parler fort).
      audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true, channelCount: 1 },
    });
  } catch {
    return null;
  }

  const pc = new RTCPeerConnection();
  const speaker = new Audio();
  speaker.autoplay = true;
  speaker.volume = 1;
  pc.ontrack = (e) => { speaker.srcObject = e.streams[0]; void speaker.play().catch(() => {}); };
  mic.getAudioTracks().forEach((t) => pc.addTrack(t, mic));
  const dc = pc.createDataChannel("oai-events");

  let closed = false;
  let heard = "";
  let saying = "";
  let timer = 0;
  let wrap = 0;
  let meter = 0;
  let actx: AudioContext | null = null;

  const send = (ev: Record<string, unknown>) => { if (dc.readyState === "open") dc.send(JSON.stringify(ev)); };
  const hangUp = () => {
    if (closed) return;
    closed = true;
    window.clearTimeout(timer);
    window.clearTimeout(wrap);
    window.clearTimeout(micTimer);
    window.clearTimeout(micBackup);
    window.clearInterval(meter);
    try { dc.close(); } catch { /* déjà fermé */ }
    pc.close();
    mic.getTracks().forEach((t) => t.stop());
    speaker.srcObject = null;
    void actx?.close().catch(() => {});
    h.onLevel?.(0);
  };
  const fail = () => { if (!closed) { hangUp(); h.onEnd("erreur"); } };

  // Animation du cercle avec le volume du micro.
  if (h.onLevel) {
    try {
      actx = new AudioContext();
      const an = actx.createAnalyser();
      an.fftSize = 512;
      actx.createMediaStreamSource(mic).connect(an);
      const buf = new Float32Array(an.fftSize);
      meter = window.setInterval(() => {
        an.getFloatTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += v * v;
        h.onLevel?.(Math.min(1, Math.sqrt(sum / buf.length) * 12));
      }, 80);
    } catch { /* pas d'animation */ }
  }

  async function book(callId: string, args: string) {
    let out: unknown = { ok: false, probleme: "Informations illisibles, redemande-les." };
    try {
      const a = JSON.parse(args) as Record<string, unknown>;
      const r = await fetch("/api/voix/reserver", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...a, slug: where.slug, siteId: where.siteId, conv: where.conv, book: session.book }),
      });
      out = await r.json().catch(() => out);
    } catch { /* on garde le message d'erreur */ }
    send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: JSON.stringify(out) } });
    send({ type: "response.create" });
  }

  dc.onmessage = (e) => {
    let ev: Record<string, unknown>;
    try { ev = JSON.parse(e.data); } catch { return; }
    switch (ev.type) {
      case "input_audio_buffer.speech_started":
        heard = "";
        h.onHeard("", false);
        h.onState("listening");
        break;
      case "input_audio_buffer.speech_stopped":
        h.onState("thinking");
        break;
      case "conversation.item.input_audio_transcription.delta":
        heard += String(ev.delta ?? "");
        h.onHeard(heard, false);
        break;
      case "conversation.item.input_audio_transcription.completed":
        heard = String(ev.transcript ?? heard).trim();
        if (heard) h.onHeard(heard, true);
        heard = "";
        break;
      case "session.created":
        greet();
        break;
      case "output_audio_buffer.started":
        setMic(false);
        h.onState("speaking");
        break;
      case "output_audio_buffer.stopped":
      case "output_audio_buffer.cleared":
        window.clearTimeout(micBackup);
        setMic(true);
        h.onState("listening");
        break;
      case "response.output_audio_transcript.delta":
        saying += String(ev.delta ?? "");
        h.onSaying(saying);
        break;
      case "response.output_audio_transcript.done":
        saying = "";
        if (ev.transcript) h.onReply(String(ev.transcript).trim());
        break;
      case "response.function_call_arguments.done":
        if (ev.name === "reserver") void book(String(ev.call_id), String(ev.arguments ?? "{}"));
        break;
      case "error":
        console.warn("Appel en direct :", ev.error);
        break;
    }
  };
  // L'assistant décroche tout seul et dit bonjour, dès que la ligne est prête (sans attendre « allô »).
  let greeted = false;
  const greet = () => {
    if (greeted || closed) return;
    greeted = true;
    // Bonjour en français (phrase choisie) ou dans la langue du site (consigne préparée par le serveur).
    const instructions = hello
      ? `En français uniquement. Décroche en disant exactement, d'une voix souriante et vive : « ${hello} »`
      : session.greet;
    send({ type: "response.create", response: { instructions } });
  };
  dc.onopen = () => { window.setTimeout(greet, 1200); }; // au cas où « session.created » n'arrive pas
  // Micro coupé pendant que l'assistant parle : il ne s'entend jamais lui-même dans le haut-parleur, même son à fond.
  let micTimer = 0;
  const setMic = (on: boolean) => {
    window.clearTimeout(micTimer);
    if (on) micTimer = window.setTimeout(() => mic.getAudioTracks().forEach((t) => { t.enabled = true; }), 300);
    else mic.getAudioTracks().forEach((t) => { t.enabled = false; });
  };
  setMic(false); // jusqu'à la fin du bonjour
  const micBackup = window.setTimeout(() => setMic(true), 8000);
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "failed") fail();
  };

  try {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    const r = await fetch("https://api.openai.com/v1/realtime/calls", {
      method: "POST",
      body: offer.sdp,
      headers: { Authorization: `Bearer ${session.secret}`, "Content-Type": "application/sdp" },
    });
    if (!r.ok) throw new Error(`webrtc ${r.status}`);
    await pc.setRemoteDescription({ type: "answer", sdp: await r.text() });
  } catch (err) {
    console.warn("Appel en direct impossible", err);
    hangUp();
    return null;
  }
  wrap = window.setTimeout(() => {
    send({ type: "response.create", response: { instructions: "L'appel doit se terminer dans quelques secondes. Termine en une phrase : si la réservation n'est pas finie, propose de la finir par écrit ou par téléphone, puis dis au revoir chaleureusement." } });
  }, WRAP_MS);
  timer = window.setTimeout(() => { if (!closed) { hangUp(); h.onEnd("erreur"); } }, MAX_MS);
  return { hangUp };
}
