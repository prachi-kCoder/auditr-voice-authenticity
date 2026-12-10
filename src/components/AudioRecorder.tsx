import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob) => void;
  /** Called when the user discards a finished recording, so the parent can drop it too. */
  onDiscard?: () => void;
  /** Stop automatically after this many seconds (useful for short voice samples). */
  maxDurationSec?: number;
  disabled?: boolean;
}

// First type the browser supports wins; Safari records MP4/AAC, Chromium/Firefox WebM or Ogg.
const MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

const pickMimeType = (): string | undefined =>
  typeof MediaRecorder !== "undefined" && typeof MediaRecorder.isTypeSupported === "function"
    ? MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type))
    : undefined;

const AudioRecorder = ({ onRecordingComplete, onDiscard, maxDurationSec, disabled }: AudioRecorderProps) => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioURL, setAudioURL] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const urlRef = useRef<string | null>(null);
  const discardOnStopRef = useRef(false);
  const { toast } = useToast();

  const releaseStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const clearTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  };

  const revokeUrl = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  };

  // Release the microphone, timer and object URL if the component goes away mid-recording.
  useEffect(
    () => () => {
      discardOnStopRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") mediaRecorderRef.current.stop();
      clearTimer();
      releaseStream();
      revokeUrl();
    },
    [],
  );

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast({
        title: "Recording isn't supported here",
        description: "This browser or connection can't record audio. Upload a file instead.",
        variant: "destructive",
      });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = pickMimeType();
      const mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      discardOnStopRef.current = false;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        clearTimer();
        releaseStream();
        if (discardOnStopRef.current) return;

        // Label the blob with what the browser really recorded (not a hard-coded WAV).
        const type = mediaRecorder.mimeType || audioChunksRef.current[0]?.type || "audio/webm";
        const audioBlob = new Blob(audioChunksRef.current, { type });
        if (audioBlob.size === 0) {
          toast({
            title: "No audio captured",
            description: "Nothing was recorded. Check your microphone and try again.",
            variant: "destructive",
          });
          return;
        }
        revokeUrl();
        urlRef.current = URL.createObjectURL(audioBlob);
        setAudioURL(urlRef.current);
        onRecordingComplete(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setDuration(0);

      clearTimer();
      timerRef.current = setInterval(() => setDuration((prev) => prev + 1), 1000);

      toast({
        title: "Recording started",
        description: "Speak clearly into your microphone",
      });
    } catch (error) {
      releaseStream();
      const name = error instanceof DOMException ? error.name : "";
      toast({
        title: name === "NotFoundError" ? "No microphone found" : "Microphone access denied",
        description:
          name === "NotFoundError"
            ? "Connect a microphone, or upload an audio file instead."
            : "Please allow microphone access to record audio.",
        variant: "destructive",
      });
    }
  };

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
      setIsRecording(false);
      clearTimer();
    }
  }, []);

  // Auto-stop at the maximum duration.
  useEffect(() => {
    if (isRecording && maxDurationSec && duration >= maxDurationSec) stopRecording();
  }, [duration, isRecording, maxDurationSec, stopRecording]);

  const deleteRecording = () => {
    revokeUrl();
    setAudioURL(null);
    setDuration(0);
    audioChunksRef.current = [];
    onDiscard?.();
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full bg-card/50 border border-border rounded-lg p-8 space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-primary/10 mb-4">
          <Mic className={`w-12 h-12 ${isRecording ? 'text-destructive animate-pulse' : 'text-primary'}`} />
        </div>

        <div className="text-4xl font-mono font-bold text-foreground mb-2">
          {formatDuration(duration)}
        </div>

        {maxDurationSec ? (
          <p className="text-xs text-muted-foreground mb-2">Up to {formatDuration(maxDurationSec)}</p>
        ) : null}

        {isRecording && (
          <div className="flex items-center justify-center gap-2 text-destructive" role="status">
            <div className="w-3 h-3 bg-destructive rounded-full animate-pulse" />
            <span className="text-sm font-medium">Recording...</span>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
        {!isRecording && !audioURL && (
          <Button variant="hero" size="lg" onClick={startRecording} disabled={disabled}>
            <Mic className="mr-2 h-5 w-5" />
            Start Recording
          </Button>
        )}

        {isRecording && (
          <Button variant="danger" size="lg" onClick={stopRecording}>
            <Square className="mr-2 h-5 w-5" />
            Stop Recording
          </Button>
        )}

        {audioURL && !isRecording && (
          <>
            <audio src={audioURL} controls className="w-full max-w-md" />
            <Button
              variant="ghost"
              size="icon"
              onClick={deleteRecording}
              disabled={disabled}
              aria-label="Discard recording"
            >
              <Trash2 className="h-5 w-5 text-destructive" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default AudioRecorder;
