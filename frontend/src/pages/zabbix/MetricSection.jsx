/* eslint-disable react/prop-types */
import { Button } from "@/components/ui/button";
import MetricChart from "./MetricChart";

const MetricSection = ({ 
  title, 
  data, 
  color, 
  timeRange, 
  dateRange, 
  setSelectedChart 
}) => {
  return (
    <div className="bg-white border rounded-lg shadow-sm">
      <div className="flex justify-between items-center p-3 border-b">
        <h3 className="font-semibold text-gray-700">{title}</h3>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSelectedChart({ title, data, color })}
        >
          Agrandir
        </Button>
      </div>
      <div className="p-3 h-64">
        <MetricChart
          data={data}
          color={color}
          timeRange={timeRange === 'custom' 
            ? `${dateRange.from.toLocaleDateString()} - ${dateRange.to.toLocaleDateString()}`
            : timeRange}
        />
      </div>
    </div>
  );
};

export default MetricSection;