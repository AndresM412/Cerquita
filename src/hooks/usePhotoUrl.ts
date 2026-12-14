import { useEffect, useState } from 'react'
import { photoUrl } from '../lib/amplify-client'

/** URL de una foto de S3 (business-photos/...), o null mientras carga o si no hay foto. */
export function usePhotoUrl(path: string | null | undefined): string | null {
  const [result, setResult] = useState<{ path: string; url: string } | null>(null)

  useEffect(() => {
    if (!path) return
    let cancelled = false
    photoUrl(path)
      .then((url) => {
        if (!cancelled) setResult({ path, url })
      })
      .catch(() => {
        // Sin foto no se rompe la tarjeta: se queda el fondo de color
      })
    return () => {
      cancelled = true
    }
  }, [path])

  return path && result?.path === path ? result.url : null
}
