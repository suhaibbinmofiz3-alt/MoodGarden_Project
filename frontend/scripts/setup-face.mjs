import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'

const wasmSrc = 'node_modules/@mediapipe/tasks-vision/wasm'
if (!existsSync(wasmSrc)) {
  console.error('Run "npm install" first: @mediapipe/tasks-vision is not installed.')
  process.exit(1)
}
mkdirSync('public/models', { recursive: true })
cpSync(wasmSrc, 'public/wasm', { recursive: true })

const target = 'public/models/face_landmarker.task'
const url = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
if (existsSync(target)) {
  console.log('Model already present.')
} else {
  const res = await fetch(url)
  if (!res.ok) {
    console.error(`Could not download the model (HTTP ${res.status}).`)
    console.error('Download face_landmarker.task from the MediaPipe Face Landmarker page and save it as public/models/face_landmarker.task')
    process.exit(1)
  }
  writeFileSync(target, Buffer.from(await res.arrayBuffer()))
  console.log('Model downloaded.')
}
console.log('Face detection files are ready.')
