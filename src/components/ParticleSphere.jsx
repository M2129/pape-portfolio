import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { useTheme } from '../context/ThemeContext'

function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    )
  } catch {
    return false
  }
}

const VERTEX_SHADER = `
  uniform float uTime;
  uniform float uSpread;
  uniform float uPointScale;
  uniform float uAlphaScale;
  attribute float aScale;
  attribute float aPhase;
  attribute float aAccent;
  varying float vAlpha;
  varying float vAccent;

  void main() {
    vec3 pos = position;
    float wave = sin(uTime * 0.45 + aPhase) * 0.055 * uSpread;
    pos += normalize(pos) * wave;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aScale * uPointScale * (145.0 / -mvPosition.z);

    float depthAlpha = clamp(0.32 + 0.48 * (1.0 - (-mvPosition.z - 2.2) / 5.0), 0.16, 0.82);
    vAlpha = depthAlpha * uAlphaScale;
    vAccent = aAccent;
  }
`

const FRAGMENT_SHADER = `
  uniform vec3 uColorPrimary;
  uniform vec3 uColorAccent;
  varying float vAlpha;
  varying float vAccent;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.46) discard;

    float crisp = smoothstep(0.46, 0.22, dist);
    vec3 color = mix(uColorPrimary, uColorAccent, vAccent);
    gl_FragColor = vec4(color, crisp * vAlpha);
  }
`

function ParticleSphere({
  chapterIndex = 0,
  reducedMotion = false,
  subtle = false,
  className = '',
}) {
  const containerRef = useRef(null)
  const chapterRef = useRef(chapterIndex)
  const reducedRef = useRef(reducedMotion)
  const uniformsRef = useRef(null)
  const { theme } = useTheme()
  const [webglSupported] = useState(() =>
    typeof window !== 'undefined' ? canUseWebGL() : true,
  )

  useEffect(() => {
    chapterRef.current = chapterIndex
  }, [chapterIndex])

  useEffect(() => {
    reducedRef.current = reducedMotion
  }, [reducedMotion])

  useEffect(() => {
    const uniforms = uniformsRef.current
    if (!uniforms) return
    if (subtle) {
      const isDark = theme === 'dark'
      uniforms.uColorPrimary.value.set(isDark ? '#60a5fa' : '#3678e8')
      uniforms.uColorAccent.value.set(isDark ? '#3678e8' : '#1646c8')
      uniforms.uAlphaScale.value = isDark ? 0.52 : 0.34
    }
  }, [theme, subtle])

  useEffect(() => {
    if (!webglSupported) return undefined
    const container = containerRef.current
    if (!container) return undefined

    const isMobile = window.innerWidth < 768
    const count = subtle ? (isMobile ? 260 : 520) : isMobile ? 820 : 1950

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100,
    )
    camera.position.z = subtle ? 5.6 : 4.6

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isMobile,
        powerPreference: 'high-performance',
      })
    } catch {
      return undefined
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.appendChild(renderer.domElement)

    const geometry = new THREE.BufferGeometry()
    const positions = new Float32Array(count * 3)
    const scales = new Float32Array(count)
    const phases = new Float32Array(count)
    const accents = new Float32Array(count)

    const goldenAngle = Math.PI * (3 - Math.sqrt(5))
    const baseRadius = subtle ? 1.12 : 1.55

    for (let i = 0; i < count; i += 1) {
      const y = 1 - (i / (count - 1)) * 2
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y))
      const theta = goldenAngle * i
      const jitter = 0.95 + Math.random() * 0.1
      const r = baseRadius * jitter

      positions[i * 3] = Math.cos(theta) * radiusAtY * r
      positions[i * 3 + 1] = y * r
      positions[i * 3 + 2] = Math.sin(theta) * radiusAtY * r

      scales[i] = subtle ? 0.55 + Math.random() * 0.75 : 0.65 + Math.random() * 0.95
      phases[i] = Math.random() * Math.PI * 2
      // Principalement albâtre, avec ~18% d'accents cuivre
      accents[i] = Math.random() < 0.18 ? 1.0 : 0.0
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    geometry.setAttribute('aAccent', new THREE.BufferAttribute(accents, 1))

    const uniforms = {
      uTime: { value: 0 },
      uSpread: { value: 1.0 },
      uPointScale: {
        value: subtle ? (isMobile ? 0.55 : 0.65) : isMobile ? 0.68 : 0.8,
      },
      uAlphaScale: { value: subtle ? 0.34 : 0.82 },
      uColorPrimary: { value: new THREE.Color(subtle ? '#3678e8' : '#eaf2ff') },
      uColorAccent: { value: new THREE.Color(subtle ? '#1646c8' : '#3678e8') },
    }
    uniformsRef.current = uniforms

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: subtle ? THREE.NormalBlending : THREE.AdditiveBlending,
    })

    const points = new THREE.Points(geometry, material)
    if (subtle) {
      points.position.x = isMobile ? 0.25 : 1.15
      points.position.y = isMobile ? 0.2 : 0.05
    }
    scene.add(points)

    let targetRotX = 0
    let targetRotY = 0
    const onPointerMove = (event) => {
      if (reducedRef.current) return
      const nx = (event.clientX / window.innerWidth) * 2 - 1
      const ny = (event.clientY / window.innerHeight) * 2 - 1
      targetRotY = nx * 0.25
      targetRotX = -ny * 0.18
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const onResize = () => {
      if (!container) return
      const width = container.clientWidth
      const height = Math.max(container.clientHeight, 1)
      const mobileNow = window.innerWidth < 768
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
      if (subtle) {
        points.position.x = mobileNow ? 0.25 : 1.15
      }
    }

    window.addEventListener('resize', onResize)

    let frameId = 0
    let lastTime = performance.now()
    let elapsed = 0

    const renderFrame = (now) => {
      frameId = requestAnimationFrame(renderFrame)
      if (document.hidden) {
        lastTime = now
        return
      }

      const delta = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      const chapterOffset = chapterRef.current
      const speedFactor = reducedRef.current ? 0 : 1 + chapterOffset * 0.03
      elapsed += delta * speedFactor

      uniforms.uTime.value = elapsed
      const targetSpread = reducedRef.current
        ? 0.15
        : 0.75 + (chapterOffset % 3) * 0.22
      uniforms.uSpread.value += (targetSpread - uniforms.uSpread.value) * 0.05

      if (!reducedRef.current) {
        points.rotation.y += delta * (subtle ? 0.065 : 0.1) * speedFactor
        points.rotation.x += (targetRotX - points.rotation.x) * 0.025
        points.rotation.z += (targetRotY * 0.2 - points.rotation.z) * 0.025
      }

      const targetZ = subtle ? 5.6 : 4.6 - (chapterOffset % 4) * 0.14
      camera.position.z += (targetZ - camera.position.z) * 0.04

      renderer.render(scene, camera)
    }

    renderer.render(scene, camera)
    frameId = requestAnimationFrame(renderFrame)

    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', onResize)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [subtle, webglSupported])

  if (!webglSupported) {
    return (
      <div
        className={`particle-sphere particle-sphere--fallback ${className}`.trim()}
        aria-hidden="true"
      />
    )
  }

  return (
    <div
      ref={containerRef}
      className={`particle-sphere ${className}`.trim()}
      aria-hidden="true"
    />
  )
}

export default ParticleSphere
