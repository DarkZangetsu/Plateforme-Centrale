/* eslint-disable react/prop-types */
import { useState, useMemo, useRef } from 'react';
import { 
  Line, 
  LineChart, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  ResponsiveContainer
} from "recharts";
import { ZoomIn, ZoomOut, RefreshCcw, Download, Plus } from 'lucide-react';
import { Button } from "@/components/ui/button";
import html2canvas from 'html2canvas';

const MetricChart = ({ 
  data, 
  color, 
  timeRange,
}) => {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isZoomable, setIsZoomable] = useState(false);
  const chartRef = useRef(null);

  const initialWidth = 600;
  const initialHeight = 250;

  const chartWidth = initialWidth * zoomLevel;
  const chartHeight = initialHeight * zoomLevel;

  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    // Previous interpolation logic remains the same
    if (zoomLevel > 1) {
      const interpolatedData = [];
      for (let i = 0; i < data.length - 1; i++) {
        interpolatedData.push(data[i]);
        
        const interpolationSteps = Math.floor(zoomLevel);
        for (let j = 1; j <= interpolationSteps; j++) {
          const t = j / (interpolationSteps + 1);
          const interpolatedPoint = {
            time: data[i].time + (data[i+1].time - data[i].time) * t,
            value: data[i].value + (data[i+1].value - data[i].value) * t
          };
          interpolatedData.push(interpolatedPoint);
        }
      }
      interpolatedData.push(data[data.length - 1]);
      return interpolatedData;
    }
    
    return data;
  }, [data, zoomLevel]);

  const downloadPNG = async () => {
    if (chartRef.current) {
      try {
        const canvas = await html2canvas(chartRef.current, {
          useCORS: true,
          scale: 2 // Augmente la résolution
        });
        
        const link = document.createElement('a');
        link.download = 'metric_chart.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
      } catch (error) {
        console.error('Erreur lors du téléchargement', error);
      }
    }
  };

  // Reste du code précédent (zoomIn, zoomOut, etc.)
  const zoomIn = () => {
    setZoomLevel(prevZoom => Math.min(prevZoom * 1.5, 3));
  };

  const zoomOut = () => {
    setZoomLevel(prevZoom => Math.max(prevZoom / 1.5, 1));
  };

  const resetZoom = () => {
    setZoomLevel(1);
  };

  const toggleZoomMode = () => {
    setIsZoomable(prev => !prev);
  };

  if (!data || data.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-gray-400">
        Aucune donnée disponible
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-x-auto">
      <div className="absolute top-0 right-0 z-10 flex space-x-1">
        <Button 
          variant="outline" 
          size="icon"
          className="h-7 w-7"
          onClick={downloadPNG}
        >
          <Download className="h-4 w-4" />
        </Button>
        
        <Button 
          variant="outline" 
          size="icon"
          className={`h-7 w-7 ${isZoomable ? 'bg-blue-100' : ''}`}
          onClick={toggleZoomMode}
        >
          <Plus className="h-4 w-4" />
        </Button>
        
        {isZoomable && (
          <>
            <Button 
              variant="outline" 
              size="icon"
              className="h-7 w-7"
              onClick={zoomIn}
              disabled={zoomLevel >= 3}
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button 
              variant="outline" 
              size="icon"
              className="h-7 w-7"
              onClick={zoomOut}
              disabled={zoomLevel <= 1}
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button 
              variant="outline" 
              size="icon"
              className="h-7 w-7"
              onClick={resetZoom}
            >
              <RefreshCcw className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>

      <ResponsiveContainer ref={chartRef} width="100%" height="100%">
        <LineChart 
          data={processedData}
          margin={{ left: 10, right: 10, bottom: 10, top: 30 }}
          width={chartWidth}
          height={chartHeight}
        >
          {/* Reste du code de la chart inchangé */}
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="time"
            interval="preserveStartEnd"
            className="text-xs"
            tick={{fontSize: 10}}
          />
          <YAxis 
            domain={[
              Math.min(...data.map(d => d.value)) * (1 / zoomLevel), 
              Math.max(...data.map(d => d.value)) * zoomLevel
            ]} 
            className="text-xs"
            tick={{fontSize: 10}}
          />
          <Tooltip 
            formatter={(value) => [
              `${value}`, 
              timeRange
            ]}
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontSize: '0.625rem'
            }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={false}
            activeDot={isZoomable ? { r: 6, fill: color } : false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MetricChart;