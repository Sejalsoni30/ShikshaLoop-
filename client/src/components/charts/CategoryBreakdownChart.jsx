import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { MISTAKE_CATEGORY_META } from '../../config/constants.js';
import { useLanguage } from '../../hooks/useLanguage.js';

export function CategoryBreakdownChart({ categoryCounts = {} }) {
  const { localize } = useLanguage();
  const data = Object.entries(categoryCounts).map(([key, count]) => ({
    key,
    name: localize(MISTAKE_CATEGORY_META[key]) || key,
    count,
    color: MISTAKE_CATEGORY_META[key]?.chartColor || '#14532D'
  }));

  return (
    <div className="h-60 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
          <YAxis
            type="category"
            dataKey="name"
            width={130}
            tick={{ fontSize: 11, fill: '#0F172A' }}
          />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #A7F3D0',
              fontSize: '12px'
            }}
          />
          <Bar dataKey="count" radius={[0, 8, 8, 0]}>
            {data.map((entry) => (
              <Cell key={entry.key} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
