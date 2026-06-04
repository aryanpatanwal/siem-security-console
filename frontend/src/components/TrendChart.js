import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

function TrendChart({ logs }) {

  const eventCounts = {};

  logs.forEach((log) => {

    if (!eventCounts[log.event]) {

      eventCounts[log.event] = 0;

    }

    eventCounts[log.event]++;

  });

  const data = Object.entries(
    eventCounts
  )
    .map(([event, count]) => ({
      event,
      count
    }))
    .sort(
      (a, b) =>
        b.count - a.count
    )
    .slice(0, 5);

  return (

    <div className="
      bg-[#111827]
      border
      border-slate-800
      rounded-2xl
      p-5
      h-[320px]
    ">

      <div className="
        flex
        items-center
        justify-between
        mb-4
      ">

        <h2 className="
          text-white
          text-lg
          font-semibold
        ">
          Top Detected Events
        </h2>

        <div className="
          text-xs
          text-slate-500
        ">
          Last 50 Logs
        </div>

      </div>

      <ResponsiveContainer
        width="100%"
        height={260}
      >

        <BarChart
          data={data}
          layout="vertical"
          margin={{
            top: 5,
            right: 20,
            left: 5,
            bottom: 5
          }}
        >

          <XAxis
            type="number"
            stroke="#64748b"
          />

          <YAxis
  type="category"
  dataKey="event"
  width={110}
  tick={{
    fill: '#cbd5e1',
    fontSize: 13
  }}
/>

          <Tooltip
            contentStyle={{
              backgroundColor:
                '#111827',
              border:
                '1px solid #334155',
              borderRadius:
                '12px',
              color: '#fff'
            }}
          />

          <Bar
  dataKey="count"
  fill="#ef4444"
  radius={[0, 8, 8, 0]}
  barSize={28}
/>

        </BarChart>

      </ResponsiveContainer>

    </div>
  );
}

export default TrendChart;