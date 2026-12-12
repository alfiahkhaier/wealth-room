import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHART_COLORS } from '../lib/categories';
import { dateFmt, rp, rpShort } from '../lib/format';

export function Donut({ data, center, sub }: { data: { name: string; value: number }[]; center: string; sub: string }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[220px]">
      <ResponsiveContainer>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="100%" paddingAngle={data.length > 1 ? 2 : 0} stroke="none" isAnimationActive={false}>
            {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
          </Pie>
          <Tooltip formatter={(v: number) => rp(v)} contentStyle={{ borderRadius: 12, border: '1px solid #E6E2D6', fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="num text-lg font-bold text-forest">{center}</span><span className="text-xs text-muted">{sub}</span>
      </div>
    </div>
  );
}

export function ValueArea({ data, height = 240, color = '#168568' }: { data: { date: string; value: number }[]; height?: number; color?: string }) {
  const id = `g${color.slice(1)}`;
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.22} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid vertical={false} stroke="#EEEAE0" />
          <XAxis dataKey="date" tickFormatter={(d: string) => dateFmt(d, 'dd MMM')} tick={{ fontSize: 11, fill: '#7D8982' }} axisLine={false} tickLine={false} minTickGap={24} />
          <YAxis tickFormatter={(v: number) => rpShort(v).replace('Rp', '')} tick={{ fontSize: 11, fill: '#7D8982' }} axisLine={false} tickLine={false} width={56} domain={['auto', 'auto']} />
          <Tooltip formatter={(v: number) => [rp(v), 'Nilai']} labelFormatter={(d: string) => dateFmt(d)} contentStyle={{ borderRadius: 12, border: '1px solid #E6E2D6', fontSize: 12 }} />
          <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2.2} fill={`url(#${id})`} isAnimationActive={false} dot={data.length < 12} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
