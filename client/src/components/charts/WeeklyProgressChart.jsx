import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

export function WeeklyProgressChart({ data = [] }) {
  return (
    <div className="h-60 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="mintAccuracy" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#14532D" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} unit="%" />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #A7F3D0',
              backgroundColor: '#FFFFFF',
              fontSize: '12px'
            }}
            formatter={(val, name) =>
              name === 'accuracy' ? [`${val}%`, 'Accuracy'] : [val, 'Attempted']
            }
          />
          <Area
            type="monotone"
            dataKey="accuracy"
            stroke="#14532D"
            strokeWidth={2.5}
            fill="url(#mintAccuracy)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
