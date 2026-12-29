import { useEffect, useRef, useState } from 'react'

export function useSoundPreview(onError: () => void) {
  const audio = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState<string | null>(null)
  const [error, setError] = useState('')
  useEffect(() => () => {
    audio.current?.pause()
    audio.current = null
  }, [])

  function stop() {
    audio.current?.pause()
    audio.current = null
    setPlaying(null)
    setError('')
  }

  async function preview(key: string, src: string, volume: number) {
    stop()
    if (playing === key) return
    const player = new Audio(src)
    audio.current = player
    player.volume = volume / 100
    setPlaying(key)
    player.onended = () => {
      if (audio.current === player) stop()
    }
    try {
      await player.play()
    } catch {
      if (audio.current !== player) return
      stop()
      setError('声音播放失败，请重新试音。')
      onError()
    }
  }
  return { playing, error, stop, preview }
}
