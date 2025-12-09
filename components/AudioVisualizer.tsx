import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

interface AudioVisualizerProps {
  analyser: AnalyserNode | null;
  isRecording: boolean;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ analyser, isRecording }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const animationIdRef = useRef<number>(0);

  useEffect(() => {
    if (!analyser || !svgRef.current || !isRecording) {
      if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
      return;
    }

    const svg = d3.select(svgRef.current);
    const width = 300;
    const height = 60;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationIdRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      // Downsample for visual clarity
      const barCount = 40;
      const step = Math.floor(bufferLength / barCount);
      const sampledData = [];
      for(let i=0; i<barCount; i++) {
          sampledData.push(dataArray[i * step]);
      }

      svg.selectAll('*').remove();

      svg.append('rect')
        .attr('width', width)
        .attr('height', height)
        .attr('fill', 'transparent');

      const bars = svg.selectAll('rect.bar')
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
            const intensity = d / 255;
            return d3.interpolate('#0ea5e9', '#0284c7')(intensity);
        });
    };

    draw();

    return () => {
      cancelAnimationFrame(animationIdRef.current);
      svg.selectAll('*').remove();
    };
  }, [analyser, isRecording]);

  return (
    <div className="flex justify-center items-center p-2 bg-slate-100 rounded-lg shadow-inner w-full">
      <svg ref={svgRef} width={300} height={60} className="w-full h-full max-w-[300px]" />
    </div>
  );
};

export default AudioVisualizer;