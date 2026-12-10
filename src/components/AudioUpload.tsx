import { useCallback, useState } from "react";
import { Upload, FileAudio, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface AudioUploadProps {
  onFileSelect: (file: File) => void;
  /** Called when the user removes the selected file, so the parent can drop it too. */
  onClear?: () => void;
  /** `accept` attribute for the file picker. Defaults to MP3 + WAV. */
  accept?: string;
  /** Allowed file extensions (no dot) used when the browser reports no/odd MIME type. */
  extensions?: string[];
  /** Allowed MIME types. */
  mimeTypes?: string[];
  /** Human-readable list shown to the user, e.g. "MP3, WAV, M4A, AAC". */
  formatsLabel?: string;
  maxSizeMb?: number;
  title?: string;
  disabled?: boolean;
  /** Unique id when more than one uploader is on a page. */
  inputId?: string;
}

const DEFAULT_MIME_TYPES = ["audio/mpeg", "audio/wav", "audio/mp3", "audio/wave"];

const AudioUpload = ({
  onFileSelect,
  onClear,
  accept = "audio/mpeg,audio/wav,audio/mp3",
  extensions = ["mp3", "wav"],
  mimeTypes = DEFAULT_MIME_TYPES,
  formatsLabel = "MP3, WAV",
  maxSizeMb = 50,
  title = "Drop your audio file here",
  disabled = false,
  inputId = "audio-upload",
}: AudioUploadProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const validateFile = (file: File): boolean => {
    const maxSize = maxSizeMb * 1024 * 1024;
    const extensionPattern = new RegExp(`\\.(${extensions.join("|")})$`, "i");

    if (!mimeTypes.includes(file.type.toLowerCase()) && !extensionPattern.test(file.name)) {
      toast({
        title: "Invalid file type",
        description: `Please upload one of: ${formatsLabel}.`,
        variant: "destructive",
      });
      return false;
    }

    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: `Please upload a file smaller than ${maxSizeMb}MB.`,
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;

    const file = e.dataTransfer.files[0];
    if (file && validateFile(file)) {
      setSelectedFile(file);
      onFileSelect(file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onFileSelect, toast, disabled, extensions, mimeTypes, maxSizeMb, formatsLabel]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && validateFile(file)) {
      setSelectedFile(file);
      onFileSelect(file);
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    onClear?.();
  };

  return (
    <div className="w-full">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative border-2 border-dashed rounded-lg p-6 sm:p-12 text-center transition-all duration-300
          ${disabled ? 'opacity-60' : ''}
          ${isDragging
            ? 'border-primary bg-primary/10 shadow-glow'
            : 'border-border hover:border-primary/50 bg-card/50'
          }
        `}
      >
        {selectedFile ? (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-3 text-primary min-w-0">
              <FileAudio className="w-8 h-8 shrink-0" />
              <span className="text-lg font-medium truncate">{selectedFile.name}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={clearFile}
                disabled={disabled}
                aria-label="Remove file"
                className="hover:bg-destructive/10 hover:text-destructive shrink-0"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
        ) : (
          <>
            <Upload className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2 text-foreground">
              {title}
            </h3>
            <p className="text-muted-foreground mb-6">
              or click to browse ({formatsLabel} - max {maxSizeMb}MB)
            </p>
            <input
              type="file"
              accept={accept}
              onChange={handleFileInput}
              disabled={disabled}
              className="hidden"
              id={inputId}
            />
            <label htmlFor={inputId}>
              <Button variant="hero" asChild disabled={disabled}>
                <span>Select File</span>
              </Button>
            </label>
          </>
        )}
      </div>
    </div>
  );
};

export default AudioUpload;
