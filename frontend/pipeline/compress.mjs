// Draco-compresses models and encodes KTX2 textures. usage: node compress.mjs <work dir> <public dir> [models|textures|name ...]
import { readFile, writeFile, mkdir, copyFile, readdir, stat } from 'node:fs/promises'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import sharp from 'sharp'
if (!isMainThread) {
  const { encodeToKTX2 } = await import('ktx2-encoder')
  const imageDecoder = async b => { const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height } }
  parentPort.on('message', async j => {
    if (!j) process.exit(0)
    const png = await sharp(j.src).resize(j.size, j.size).png().toBuffer(), linear = j.kind !== 'map'
    const out = await encodeToKTX2(new Uint8Array(png), { isUASTC: j.uastc, generateMipmap: true, imageDecoder, isPerceptual: !linear, isSetKTX2SRGBTransferFunc: !linear, qualityLevel: 210, compressionLevel: 2, needSupercompression: true, isNormalMap: j.kind === 'nor' })
    await writeFile(j.dst, out); parentPort.postMessage([j.dst.split('/').pop(), out.length >> 10])
  })
  parentPort.postMessage(null)
} else {
  const [work, pub, ...only] = process.argv.slice(2), want = k => !only.length || only.includes(k)
  await Promise.all(['models', 'textures', 'draco', 'basis'].map(d => mkdir(`${pub}/${d}`, { recursive: true })))
  const lib = new URL('../node_modules/three/examples/jsm/libs/', import.meta.url)
  for (const [d, s] of [['draco', 'draco/gltf/'], ['basis', 'basis/']]) for (const f of await readdir(new URL(s, lib))) if (/\.(js|wasm)$/.test(f)) await copyFile(new URL(s + f, lib), `${pub}/${d}/${f}`)
  const LAYOUTS = ['room', 'suite', 'penthouse'], MODELS = [...LAYOUTS, 'tower', 'foliage', 'city'], models = async () => {
    const { NodeIO } = await import('@gltf-transform/core'), { KHRDracoMeshCompression } = await import('@gltf-transform/extensions'), { dedup, prune, weld, draco } = await import('@gltf-transform/functions'), d = (await import('draco3dgltf')).default
    const io = new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({ 'draco3d.encoder': await d.createEncoderModule() })
    for (const n of MODELS.filter(n => want('models') || want(n))) {
      const doc = await io.read(`${work}/${LAYOUTS.includes(n) ? n + '/' : ''}${n}.glb`); await doc.transform(dedup(), weld(), prune({ keepAttributes: true }), draco({ quantizePosition: LAYOUTS.includes(n) ? 15 : 16, quantizeNormal: 9, quantizeTexcoord: 13 }))
      await io.write(`${pub}/models/${n}.glb`, doc); console.log(n, (await stat(`${pub}/models/${n}.glb`)).size >> 10, 'KB')
    }
  }
  const big = { pachira: 512, shrub: 512, calathea: 512, fern: 512, herringbone: 2048, travertine: 2048, marble: 2048, nero: 1024, leather: 512, bronze: 256, linen: 512, curtain: 512, velvet: 512, plaster: 512 }, jobs = []
  if (!only.length || only[0] !== 'models') {
    for (const f of await readdir(`${work}/tex`)) { const [n, kind] = f.replace('.png', '').split('_'); if (n === 'leather' && kind !== 'map') continue; if (n === 'bronze' && kind === 'map') continue; if (want(n) || want('textures')) jobs.push({ src: `${work}/tex/${f}`, dst: `${pub}/textures/${n}_${kind}.ktx2`, kind, size: Math.min(big[n] ?? 1024, kind === 'arm' ? 1024 : 4096), uastc: false }) }
    if (want('textures') || want('leaves')) jobs.push({ src: `${work}/leaves.png`, dst: `${pub}/textures/leaves.ktx2`, kind: 'map', size: 1024, uastc: true })
    if (want('textures') || want('ao')) jobs.push({ src: `${work}/ao.png`, dst: `${pub}/textures/ao.ktx2`, kind: 'arm', size: 2560, uastc: false })
  }
  const pool = Array.from({ length: jobs.length ? 4 : 0 }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url)); w.on('error', no); w.on('exit', ok); w.on('message', m => { if (m) console.log(...m); w.postMessage(jobs.shift() ?? null) }) }))
  await Promise.all([...pool, MODELS.some(want) || want('models') ? models() : null])
}
