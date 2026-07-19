import { useCallback, useRef, useState } from "react";
import { ImagingResult, LabResult, TranscriptEntry, Vital } from "../types";

export type RealtimeStatus = "idle" | "connecting" | "connected" | "error" | "closed";

export interface RealtimeHandlers {
  onRevealVitals: (vitals: Vital[]) => void;
  onRevealLab: (lab: LabResult) => void;
  onRevealImaging: (imaging: ImagingResult) => void;
  onCheckpoint: (args: { checkpointId: string; studentDiagnosis: string; studentReasoning: string }) => Promise<unknown>;
  onEndCase: (args: { summary: string }) => Promise<unknown>;
  onTranscript: (entry: TranscriptEntry) => void;
}

/**
 * Connects directly to the OpenAI Realtime API over WebRTC using a server-minted
 * ephemeral client secret. Tool calls (reveal_vitals, log_checkpoint, etc.) are handled
 * here and relayed to our backend where needed (checkpoint scoring, end-of-case).
 *
 * Event/field names follow the OpenAI Realtime API GA WebRTC guide as of July 2026.
 * If events don't fire as expected, log raw `dc.onmessage` payloads first to confirm
 * exact event type strings against the live API reference.
 */
export function useRealtimeSession() {
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const [status, setStatus] = useState<RealtimeStatus>("idle");

  const connect = useCallback(async (clientSecret: string, handlers: RealtimeHandlers) => {
    setStatus("connecting");
    try {
      const pc = new RTCPeerConnection();
      pcRef.current = pc;

      const audioEl = document.createElement("audio");
      audioEl.autoplay = true;
      audioElRef.current = audioEl;
      pc.ontrack = (e) => {
        audioEl.srcObject = e.streams[0];
      };

      const ms = await navigator.mediaDevices.getUserMedia({ audio: true });
      ms.getTracks().forEach((track) => pc.addTrack(track, ms));

      const dc = pc.createDataChannel("oai-events");
      dcRef.current = dc;

      dc.addEventListener("open", () => {
        setStatus("connected");
        // Prompt the attending to open the encounter immediately rather than waiting in silence
        // for the student to speak first.
        dc.send(JSON.stringify({ type: "response.create" }));
      });
      dc.addEventListener("close", () => setStatus("closed"));
      dc.addEventListener("message", (e) => {
        let event: any;
        try {
          event = JSON.parse(e.data);
        } catch {
          return;
        }
        void handleServerEvent(event, dc, handlers);
      });

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const sdpResponse = await fetch("https://api.openai.com/v1/realtime/calls", {
        method: "POST",
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${clientSecret}`,
          "Content-Type": "application/sdp",
        },
      });

      if (!sdpResponse.ok) {
        setStatus("error");
        throw new Error(`Realtime handshake failed: ${sdpResponse.status}`);
      }

      const answer = { type: "answer" as RTCSdpType, sdp: await sdpResponse.text() };
      await pc.setRemoteDescription(answer);
    } catch (err) {
      setStatus("error");
      throw err;
    }
  }, []);

  const disconnect = useCallback(() => {
    dcRef.current?.close();
    pcRef.current?.getSenders().forEach((s) => s.track?.stop());
    pcRef.current?.close();
    pcRef.current = null;
    dcRef.current = null;
    setStatus("idle");
  }, []);

  /** Lets the student type instead of speak - same data channel, model replies the same way either way. */
  const sendText = useCallback((text: string) => {
    const dc = dcRef.current;
    if (!dc || dc.readyState !== "open") return;
    dc.send(
      JSON.stringify({
        type: "conversation.item.create",
        item: {
          type: "message",
          role: "user",
          content: [{ type: "input_text", text }],
        },
      })
    );
    dc.send(JSON.stringify({ type: "response.create" }));
  }, []);

  return { connect, disconnect, sendText, status };
}

async function handleServerEvent(event: any, dc: RTCDataChannel, handlers: RealtimeHandlers) {
  switch (event.type) {
    case "response.output_audio_transcript.done":
      if (event.transcript) {
        handlers.onTranscript({ id: `${Date.now()}-a`, role: "assistant", text: event.transcript });
      }
      break;
    case "conversation.item.input_audio_transcription.completed":
      if (event.transcript) {
        handlers.onTranscript({ id: `${Date.now()}-u`, role: "user", text: event.transcript });
      }
      break;
    case "response.function_call_arguments.done": {
      let args: any = {};
      try {
        args = JSON.parse(event.arguments ?? "{}");
      } catch {
        args = {};
      }
      let output: unknown = { ok: true };
      switch (event.name) {
        case "reveal_vitals":
          handlers.onRevealVitals(args.vitals ?? []);
          break;
        case "reveal_lab":
          handlers.onRevealLab(args.lab);
          break;
        case "reveal_imaging":
          handlers.onRevealImaging(args.imaging);
          break;
        case "log_checkpoint":
          output = await handlers.onCheckpoint(args);
          break;
        case "end_case":
          output = await handlers.onEndCase(args);
          break;
        default:
          break;
      }
      dc.send(
        JSON.stringify({
          type: "conversation.item.create",
          item: {
            type: "function_call_output",
            call_id: event.call_id,
            output: JSON.stringify(output),
          },
        })
      );
      dc.send(JSON.stringify({ type: "response.create" }));
      break;
    }
    case "error":
      console.error("Realtime error event", event);
      break;
    default:
      break;
  }
}
