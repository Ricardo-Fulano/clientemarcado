'use client'

import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile, toBlobURL } from '@ffmpeg/util'
import {
  CAPA_VIDEO_MAX_INPUT, CAPA_VIDEO_MAX_OUTPUT,
  CAPA_VIDEO_MAX_SECONDS, CAPA_VIDEO_MAX_DIMENSION,
} from '../../app/lib/b135c-video-capa'

const CORE_URL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd'
type DadosVideo = { duration: number; width: number; height: number }

// Verifica duração e dimensões antes da alocação do FFmpeg e após a conversão.
// O timeout evita prender a interface quando o navegador não produz metadata.
async function lerVideo(blob: Blob): Promise<DadosVideo> {
  const url = URL.createObjectURL(blob)
  const video = document.createElement('video')
  try {
    return await new Promise<DadosVideo>((resolve, reject) => {
      const timeout = window.setTimeout(() => terminar(false), 15000)
      let concluido = false
      function terminar(ok: boolean) {
        if (concluido) return
        concluido = true
        window.clearTimeout(timeout)
        video.onloadedmetadata = null
        video.onerror = null
        if (ok && Number.isFinite(video.duration) && video.duration > 0 && video.videoWidth > 0 && video.videoHeight > 0) {
          resolve({ duration: video.duration, width: video.videoWidth, height: video.videoHeight })
        } else reject(new Error('B135C_VIDEO_ENTRADA'))
      }
      video.preload = 'metadata'
      video.onloadedmetadata = () => terminar(true)
      video.onerror = () => terminar(false)
      video.src = url
    })
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}

export async function comprimirVideo(file: File): Promise<File> {
  if (typeof window === 'undefined') throw new Error('Compressao disponivel apenas no navegador.')
  if (file.type !== 'video/mp4' || file.size <= 0 || file.size > CAPA_VIDEO_MAX_INPUT) throw new Error('B135C_VIDEO_ENTRADA')
  const origem = await lerVideo(file)
  if (origem.duration > CAPA_VIDEO_MAX_SECONDS + 0.05) throw new Error('B135C_VIDEO_ENTRADA')

  // Arquivos pequenos também precisam passar pelo limite de duração.
  // Se já forem leves e de resolução adequada, evita custo do FFmpeg no celular.
  const origemDimensaoOk = Math.max(origem.width, origem.height) <= CAPA_VIDEO_MAX_DIMENSION
  if (file.size <= 1024 * 1024 && origemDimensaoOk) return file

  const ffmpeg = new FFmpeg()
  const logs: string[] = []
  const blobUrls: string[] = []
  ffmpeg.on('log', ({ message }) => {
    logs.push(message)
    if (logs.length > 30) logs.shift()
  })
  try {
    // Carregamento sequencial: registra cada URL para liberar mesmo se a outra falhar.
    const coreURL = await toBlobURL(`${CORE_URL}/ffmpeg-core.js`, 'text/javascript')
    blobUrls.push(coreURL)
    const wasmURL = await toBlobURL(`${CORE_URL}/ffmpeg-core.wasm`, 'application/wasm')
    blobUrls.push(wasmURL)
    await ffmpeg.load({ coreURL, wasmURL })
    await ffmpeg.writeFile('entrada.mp4', await fetchFile(file))

    // Mantém proporção/orientação; não amplia vídeos pequenos, sem corte de duração.
    const codigo = await ffmpeg.exec([
      '-i', 'entrada.mp4', '-map', '0:v:0', '-an',
      '-vf', "scale='min(960,iw)':'min(960,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
      '-c:v', 'libx264', '-preset', 'superfast', '-crf', '29',
      '-maxrate', '1400k', '-bufsize', '2800k',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-y', 'saida.mp4',
    ], 240_000)
    if (codigo !== 0) throw new Error(`FFmpeg encerrou com codigo ${codigo}. ${logs.slice(-5).join(' | ')}`)
    const resultado = await ffmpeg.readFile('saida.mp4')
    if (typeof resultado === 'string' || resultado.length === 0) throw new Error('O FFmpeg nao gerou um MP4 valido.')
    const bytes = new Uint8Array(resultado.length)
    bytes.set(resultado)
    const blob = new Blob([bytes], { type: 'video/mp4' })
    // Não aumenta o tráfego se o arquivo original já cumpre os limites.
    if (blob.size >= file.size && origemDimensaoOk && file.size <= CAPA_VIDEO_MAX_OUTPUT) return file
    if (blob.size > CAPA_VIDEO_MAX_OUTPUT) throw new Error('B135C_VIDEO_TAMANHO')
    const saida = await lerVideo(blob)
    if (saida.duration > CAPA_VIDEO_MAX_SECONDS + 0.15 ||
        Math.abs(saida.duration - origem.duration) > 0.25 ||
        Math.max(saida.width, saida.height) > CAPA_VIDEO_MAX_DIMENSION ||
        Math.abs((saida.width / saida.height) / (origem.width / origem.height) - 1) > 0.04) {
      throw new Error('O video otimizado nao preservou as caracteristicas esperadas.')
    }
    return new File([blob], file.name.replace(/\.mp4$/i, '') + '-otimizado.mp4', {
      type: 'video/mp4', lastModified: Date.now(),
    })
  } catch (erro) {
    console.error('[MiniPage video] Compressao falhou:', erro, logs.slice(-8))
    throw erro instanceof Error ? erro : new Error('Falha ao comprimir video.')
  } finally {
    try { ffmpeg.terminate() } finally { blobUrls.forEach(url => URL.revokeObjectURL(url)) }
  }
}
