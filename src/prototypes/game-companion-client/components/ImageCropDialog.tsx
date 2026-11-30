import { useEffect, useRef, useState, type PointerEvent } from 'react'
import './image-crop.css'

type Props = { files: File[]; aspect: number; onSave: (image: string) => void; onClose: () => void }

export function ImageCropDialog({ files, aspect, onSave, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ x: number; y: number; left: number; top: number; scaleX: number; scaleY: number } | null>(null)
  const [index, setIndex] = useState(0)
  const [source, setSource] = useState('')
  const [zoom, setZoom] = useState(1)
  const [x, setX] = useState(50)
  const [y, setY] = useState(50)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [size, setSize] = useState({ width: 1, height: 1 })
  useEffect(() => { dialogRef.current?.showModal() }, [])
  useEffect(() => {
    const file = files[index]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => { if (typeof reader.result === 'string') setSource(reader.result) }
    reader.onerror = () => setError('图片无法读取，请重新选择')
    reader.readAsDataURL(file)
    return () => { reader.abort() }
  }, [files, index])
  const next = () => { if (index + 1 < files.length) { setSource(''); setReady(false); setZoom(1); setX(50); setY(50); setError(''); setIndex(index + 1) } else onClose() }
  const baseWidth = Math.min(size.width, size.height * aspect)
  const cropWidth = baseWidth / zoom
  const cropHeight = cropWidth / aspect
  const left = (size.width - cropWidth) * x / 100
  const top = (size.height - cropHeight) * y / 100
  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    const rect = frameRef.current?.getBoundingClientRect()
    if (!rect || !ready) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { x: event.clientX, y: event.clientY, left, top, scaleX: size.width / rect.width, scaleY: size.height / rect.height }
  }
  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const maxX = size.width - cropWidth, maxY = size.height - cropHeight
    if (maxX > 0) setX(Math.max(0, Math.min(100, (drag.left + (event.clientX - drag.x) * drag.scaleX) / maxX * 100)))
    if (maxY > 0) setY(Math.max(0, Math.min(100, (drag.top + (event.clientY - drag.y) * drag.scaleY) / maxY * 100)))
  }
  const save = () => {
    const img = imageRef.current
    if (!img || !img.naturalWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = Math.min(1200, Math.round(cropWidth)); canvas.height = Math.round(canvas.width / aspect)
    const ctx = canvas.getContext('2d')
    if (!ctx) { setError('无法裁切图片，请重试'); return }
    ctx.drawImage(img, left, top, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height)
    onSave(canvas.toDataURL('image/png')); next()
  }
  return <dialog ref={dialogRef} className="image-crop-dialog" aria-labelledby="image-crop-title" onCancel={event => { event.preventDefault(); onClose() }}>
    <header><h2 id="image-crop-title">裁切图片</h2><button type="button" aria-label="关闭裁切" onClick={onClose}>×</button></header>
    <div className="image-crop-body">
      <div ref={frameRef} className="image-crop-frame" style={{ width: Math.min(400, 260 * size.width / size.height), aspectRatio: `${size.width} / ${size.height}` }}>
        {source && <img ref={imageRef} src={source} alt="原图" onLoad={event => { setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight }); setReady(true) }} onError={() => setError('图片无法读取，请重新选择')} />}
        {ready && <div className="image-crop-selection" aria-label="裁切范围" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={() => { dragRef.current = null }} onPointerCancel={() => { dragRef.current = null }} style={{ left: `${left / size.width * 100}%`, top: `${top / size.height * 100}%`, width: `${cropWidth / size.width * 100}%`, height: `${cropHeight / size.height * 100}%` }}><span className="image-crop-grid" aria-hidden="true" /><i /><i /><i /><i /></div>}
      </div>
      <label>缩放<input type="range" min="1" max="3" step="0.01" value={zoom} onChange={event => setZoom(Number(event.target.value))} /></label>
      <label>水平位置<input type="range" min="0" max="100" value={x} onChange={event => setX(Number(event.target.value))} /></label>
      <label>垂直位置<input type="range" min="0" max="100" value={y} onChange={event => setY(Number(event.target.value))} /></label>
      {files.length > 1 && <small>{index + 1} / {files.length}</small>}{error && <p role="alert">{error}</p>}
    </div>
    <footer><button type="button" className="client-button client-button--secondary" onClick={next}>放弃</button><button type="button" className="client-button client-button--primary" onClick={save} disabled={!ready || !!error}>保存</button></footer>
  </dialog>
}
