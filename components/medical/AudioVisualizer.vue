<template>
  <div class="flex justify-center items-center p-2 bg-slate-100 rounded-lg shadow-inner w-full">
    <svg ref="svgRef" width="300" height="60" class="w-full h-full max-w-[300px]" />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import * as d3 from 'd3'

interface Props {
  analyser: AnalyserNode | null
  isRecording: boolean
}

const props = defineProps<Props>()

const svgRef = ref<SVGSVGElement | null>(null)
let animationId = 0

const draw = (analyser: AnalyserNode, svg: d3.Selection<SVGSVGElement, unknown, null, undefined>) => {
  const width = 300
  const height = 60
  const bufferLength = analyser.frequencyBinCount
  const dataArray = new Uint8Array(bufferLength)

  const animate = () => {
    animationId = requestAnimationFrame(animate)
    analyser.getByteFrequencyData(dataArray)

    // Downsample for visual clarity
    const barCount = 40
    const step = Math.floor(bufferLength / barCount)
    const sampledData = []
    for(let i=0; i<barCount; i++) {
      sampledData.push(dataArray[i * step])
    }

    svg.selectAll('*').remove()

    svg.append('rect')
      .attr('width', width)
      .attr('height', height)
      .attr('fill', 'transparent')

    svg.selectAll('rect.bar')
      .data(sampledData)
      .enter()
      .append('rect')
      .attr('class', 'bar')
      .attr('x', (d, i) => i * (width / barCount))
      .attr('y', (d) => height - (d / 255) * height)
      .attr('width', (width / barCount) - 2)
      .attr('height', (d) => (d / 255) * height)
      .attr('rx', 2)
      .attr('fill', (d) => {
        const intensity = d / 255
        return d3.interpolate('#0ea5e9', '#0284c7')(intensity)
      })
  }

  animate()
}

watch(() => [props.analyser, props.isRecording, svgRef.value], ([analyser, isRecording, svg]) => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }

  if (!analyser || !svg || !isRecording) {
    if (svg) {
      d3.select(svg).selectAll('*').remove()
    }
    return
  }

  draw(analyser, d3.select(svg))
}, { immediate: true })

onUnmounted(() => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  if (svgRef.value) {
    d3.select(svgRef.value).selectAll('*').remove()
  }
})
</script>
