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

/** Bonjour déjà dit par le téléphone (enregistré, même voix) : l'IA ne le redit pas, elle écoute. */
export type Said = { text: string; done: Promise<boolean> };

/** Ligne préparée à l'avance (pendant que la personne choisit la langue) : l'IA décroche tout de suite après. */
export type PreparedCall = {
  lang: string;
  /** true = ligne prête ; null = mode direct indisponible (appel classique) ; false = option IA terminée. */
  ready: Promise<boolean | null>;
  /** Branche l'appel préparé : l'assistant dit bonjour aussitôt. */
  attach: (hello: string, h: Handlers, said?: Said) => LiveCall;
  cancel: () => void;
};

/**
 * Prépare l'appel en direct AVANT que la personne appuie sur sa langue : clé, micro et connexion se font
 * en même temps, pendant qu'elle choisit. Au choix, il ne reste que le « bonjour » à dire (≈ 1 seconde).
 */
/**
 * Haut-parleur à créer PENDANT le toucher de l'écran (sinon le téléphone bloque le son).
 * Sur Android, dès que le micro est ouvert, la voix d'un appel sort au « volume d'appel » (très bas) :
 * on la fait passer par ce haut-parleur qui l'amplifie (×3, avec un limiteur pour ne pas saturer).
 */
export function createLoudSpeaker(): AudioContext | null {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    void ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

export function prepareLiveCall(where: Where, voice: "homme" | "femme", loud?: AudioContext | null): PreparedCall {
  let closed = false;
  let attached: Handlers | null = null;
  let session: { secret: string; model: string; book: string; greet: string } | null = null;
  let mic: MediaStream | null = null;
  let pc: RTCPeerConnection | null = null;
  let dc: RTCDataChannel | null = null;
  let heard = "";
  let saying = "";
  let timer = 0;
  let wrap = 0;
  let meter = 0;
  let micTimer = 0;
  let micBackup = 0;
  let actx: AudioContext | null = null;
  let lineUp = false; // la ligne OpenAI est prête (session créée ou canal ouvert)
  let helloText = "";
  let greeted = false;
  let saidHello: Said | undefined;

  const send = (ev: Record<string, unknown>) => { if (dc?.readyState === "open") dc.send(JSON.stringify(ev)); };
  const setMic = (on: boolean) => {
    window.clearTimeout(micTimer);
    const tracks = mic?.getAudioTracks() ?? [];
    if (on) micTimer = window.setTimeout(() => tracks.forEach((t) => { t.enabled = true; }), 120);
    else tracks.forEach((t) => { t.enabled = false; });
  };
  const cancel = () => {
    if (closed) return;
    closed = true;
    window.clearTimeout(timer);
    window.clearTimeout(wrap);
    window.clearTimeout(micTimer);
    window.clearTimeout(micBackup);
    window.clearInterval(meter);
    try { dc?.close(); } catch { /* déjà fermé */ }
    pc?.close();
    mic?.getTracks().forEach((t) => t.stop());
    void loud?.close().catch(() => {});
    void actx?.close().catch(() => {});
    attached?.onLevel?.(0);
  };
  const fail = () => { if (!closed) { const h = attached; cancel(); h?.onEnd("erreur"); } };

  // L'assistant décroche tout seul et dit bonjour, dès que la ligne est prête ET que la langue est choisie.
  const greet = () => {
    if (greeted || closed || !attached || !lineUp || !session) return;
    greeted = true;
    if (saidHello) {
      // Le bonjour a déjà été joué : on le dit à l'IA, puis on ouvre le micro quand il est fini.
      const said = saidHello;
      void said.done.then((ok) => {
        if (closed) return;
        if (!ok) { saidHello = undefined; greeted = false; greet(); return; } // pas pu le jouer : l'IA le dit elle-même
        window.clearTimeout(micBackup);
        setMic(true);
        attached?.onState("listening");
      });
      send({ type: "conversation.item.create", item: { type: "message", role: "system", content: [{ type: "input_text", text: `Tu as déjà décroché et dit au client : « ${saidHello.text} ». Ne redis pas bonjour : écoute sa demande et réponds-y directement.` }] } });
      return;
    }
    const instructions = helloText
      ? `En français uniquement. Décroche en disant exactement, d'une voix souriante et vive : « ${helloText} »`
      : session.greet;
    send({ type: "response.create", response: { instructions } });
  };

  async function book(callId: string, args: string) {
    let out: unknown = { ok: false, probleme: "Informations illisibles, redemande-les." };
    try {
      const a = JSON.parse(args) as Record<string, unknown>;
      const r = await fetch("/api/voix/reserver", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...a, slug: where.slug, siteId: where.siteId, conv: where.conv, book: session?.book }),
      });
      out = await r.json().catch(() => out);
    } catch { /* on garde le message d'erreur */ }
    send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: JSON.stringify(out) } });
    send({ type: "response.create" });
  }

  function onEvent(ev: Record<string, unknown>) {
    const h = attached;
    if (ev.type === "session.created") { lineUp = true; greet(); return; }
    if (!h) return;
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
  }

  const ready = (async (): Promise<boolean | null> => {
    if (typeof RTCPeerConnection === "undefined" || !navigator.mediaDevices?.getUserMedia) return null;
    // Clé du serveur et micro EN MÊME TEMPS (avant, l'un attendait l'autre).
    const keyP = fetch("/api/voix/direct", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: where.slug, siteId: where.siteId, conv: where.conv, voice, lang: where.lang ?? "fr" }),
    }).then(async (r) => (r.status === 402 ? false : r.ok ? await r.json() : null)).catch(() => null);
    const micP = navigator.mediaDevices.getUserMedia({
      // Le filtre anti-bruit du téléphone étouffe la voix sur les petits micros : c'est OpenAI qui filtre le bruit.
      // Le gain automatique remonte une voix faible (plus besoin de parler fort).
      audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true, channelCount: 1 },
    }).catch(() => null);
    const [s, m] = await Promise.all([keyP, micP]);
    if (closed) { m?.getTracks().forEach((t) => t.stop()); return null; }
    if (s === false) { m?.getTracks().forEach((t) => t.stop()); return false; }
    if (!s?.secret || !m) { m?.getTracks().forEach((t) => t.stop()); return null; }
    session = s;
    mic = m;
    setMic(false); // muet jusqu'à la fin du bonjour

    pc = new RTCPeerConnection();
    const speaker = new Audio();
    speaker.autoplay = true;
    speaker.volume = 1;
    pc.ontrack = (e) => {
      const stream = e.streams[0];
      speaker.srcObject = stream;
      // Voix amplifiée par le haut-parleur créé au toucher ; l'élément audio reste branché (muet) pour que le son circule.
      if (loud && loud.state !== "closed") {
        try {
          const src = loud.createMediaStreamSource(stream);
          const gain = loud.createGain();
          gain.gain.value = 3;
          const limit = loud.createDynamicsCompressor();
          limit.threshold.value = -6;
          limit.knee.value = 4;
          limit.ratio.value = 12;
          limit.attack.value = 0.003;
          limit.release.value = 0.15;
          src.connect(gain).connect(limit).connect(loud.destination);
          speaker.muted = true;
          void loud.resume().catch(() => {});
        } catch { speaker.muted = false; }
      }
      void speaker.play().catch(() => {});
    };
    m.getAudioTracks().forEach((t) => pc!.addTrack(t, m));
    dc = pc.createDataChannel("oai-events");
    dc.onmessage = (e) => { try { onEvent(JSON.parse(e.data)); } catch { /* ignoré */ } };
    // Au cas où « session.created » serait arrivé avant l'ouverture, ou pas du tout.
    dc.onopen = () => {
      // Réflexion minimale : l'IA répond plus vite (les horaires et le numéro sont de toute façon vérifiés par le serveur).
      send({ type: "session.update", session: { type: "realtime", reasoning: { effort: "minimal" } } });
      window.setTimeout(() => { lineUp = true; greet(); }, 400);
    };
    pc.onconnectionstatechange = () => { if (pc?.connectionState === "failed") fail(); };
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const r = await fetch("https://api.openai.com/v1/realtime/calls", {
        method: "POST",
        body: offer.sdp,
        headers: { Authorization: `Bearer ${s.secret}`, "Content-Type": "application/sdp" },
      });
      if (!r.ok) throw new Error(`webrtc ${r.status}`);
      if (closed) return null;
      await pc.setRemoteDescription({ type: "answer", sdp: await r.text() });
    } catch (err) {
      console.warn("Appel en direct impossible", err);
      cancel();
      return null;
    }
    return !closed;
  })();

  function attach(hello: string, h: Handlers, said?: Said): LiveCall {
    attached = h;
    helloText = hello;
    saidHello = said;
    // Animation du cercle avec le volume du micro.
    if (h.onLevel && mic) {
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
    micBackup = window.setTimeout(() => setMic(true), 8000);
    wrap = window.setTimeout(() => {
      send({ type: "response.create", response: { instructions: "L'appel doit se terminer dans quelques secondes. Termine en une phrase : si la réservation n'est pas finie, propose de la finir par écrit ou par téléphone, puis dis au revoir chaleureusement." } });
    }, WRAP_MS);
    timer = window.setTimeout(() => { if (!closed) { cancel(); h.onEnd("erreur"); } }, MAX_MS);
    greet();
    return { hangUp: cancel };
  }

  return { lang: where.lang ?? "fr", ready, attach, cancel };
}

/**
 * Démarre l'appel en direct d'un coup. Renvoie null si ce mode n'est pas disponible (on garde alors l'appel classique),
 * ou false si l'option IA du commerçant est terminée.
 */
export async function startLiveCall(where: Where, voice: "homme" | "femme", hello: string, h: Handlers): Promise<LiveCall | null | false> {
  const p = prepareLiveCall(where, voice);
  const ok = await p.ready;
  if (ok !== true) return ok === false ? false : null;
  return p.attach(hello, h);
}
