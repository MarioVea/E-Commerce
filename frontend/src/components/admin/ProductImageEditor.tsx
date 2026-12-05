import { useRef, useState, type DragEvent } from 'react'
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react'
import { Button } from '../ui'

export interface ProductImageEditorProps {
  previewUrl: string | null
  fileName: string | null
  canRemove: boolean
  onFileChange: (file: File | null) => void
  onRemove: () => void
}

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp']

/**
 * Editor visual de la imagen principal del producto con selector y arrastrar/soltar.
 */
export function ProductImageEditor({
  previewUrl,
  fileName,
  canRemove,
  onFileChange,
  onRemove,
}: ProductImageEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  function handleFiles(files: FileList | null) {
    const file = files?.[0]
    if (!file) return

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Usa una imagen PNG, JPG o WEBP.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('La imagen no puede superar los 5 MB.')
      return
    }

    setError('')
    onFileChange(file)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    handleFiles(event.dataTransfer.files)
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={
          dragging
            ? 'rounded-control border-2 border-dashed border-primary bg-primary/5 p-2 transition-colors'
            : 'rounded-control border-2 border-dashed border-transparent p-2 transition-colors'
        }
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-control border border-line bg-sand">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Imagen principal del producto"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-muted">
              <UploadCloud className="h-9 w-9" aria-hidden="true" />
              <span className="text-sm font-medium">Arrastra una imagen aquí</span>
              <span className="text-xs">o selecciónala desde tu equipo</span>
            </div>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => handleFiles(event.target.files)}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => inputRef.current?.click()}
          leftIcon={<ImagePlus className="h-4 w-4" aria-hidden="true" />}
        >
          {previewUrl ? 'Cambiar imagen' : 'Seleccionar imagen'}
        </Button>

        {previewUrl && canRemove && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setError('')
              onRemove()
            }}
            className="text-danger hover:bg-danger/10"
            leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
          >
            Quitar imagen
          </Button>
        )}
      </div>

      {fileName && (
        <p className="truncate text-xs text-ink-muted">
          Archivo seleccionado: <span className="font-medium">{fileName}</span>
        </p>
      )}

      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : (
        <p className="text-xs text-ink-muted">
          PNG, JPG o WEBP · máximo 5 MB. La primera imagen se usa como portada.
        </p>
      )}
    </div>
  )
}
