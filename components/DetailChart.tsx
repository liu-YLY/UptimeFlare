import { Group, Text } from '@mantine/core'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
  TimeScale,
} from 'chart.js'
import 'chartjs-adapter-moment'
import { MonitorState, MonitorTarget } from '@/types/config'
import { codeToCountry } from '@/util/iata'
import { useTranslation } from 'react-i18next'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  ChartTooltip,
  Legend,
  TimeScale
)

export default function DetailChart({
  monitor,
  state,
}: {
  monitor: MonitorTarget
  state: MonitorState
}) {
  const { t } = useTranslation('common')
  const points = state.latency[monitor.id]
  const outages = state.incident[monitor.id].filter((i) => i.end === null || i.end > points[0].time)
  const latencyData = points.map((point) => ({
    x: point.time * 1000,
    y: outages.some((i) => i.start[0] <= point.time && (i.end === null || point.time < i.end))
      ? null
      : point.ping,
    loc: point.loc,
  }))
  const samples = latencyData.flatMap((p) => (p.y === null ? [] : [p.y])).sort((a, b) => a - b)
  const p95 = samples[Math.ceil(samples.length * 0.95) - 1]
  const latest = latencyData[latencyData.length - 1]
  let data = {
    datasets: [
      {
        data: latencyData,
        borderColor: '#138a9b',
        borderWidth: 2,
        radius: samples.length === 1 ? 3 : 0,
        cubicInterpolationMode: 'monotone' as const,
        tension: 0.4,
      },
    ],
  }

  let options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    animation: {
      duration: 0,
    },
    plugins: {
      tooltip: {
        callbacks: {
          label: (item: any) => {
            if (item.parsed.y != null) {
              return `${item.parsed.y}ms (${codeToCountry(item.raw.loc)})`
            }
          },
        },
      },
      legend: {
        display: false,
      },
    },
    scales: {
      y: { beginAtZero: true, ticks: { maxTicksLimit: 4 } },
      x: {
        type: 'time' as const,
        ticks: {
          source: 'auto' as const,
          maxRotation: 0,
          autoSkip: true,
        },
      },
    },
  }

  return (
    <>
      <Group justify="space-between" mt="md" gap="xs">
        <Text size="sm" fw={600}>
          {t('Response times')} · {latest.y ?? '—'}
        </Text>
        <Text size="xs" c="dimmed">
          {t('Successful checks')} · P95 {p95 === undefined ? '—' : p95 + ' ms'}
        </Text>
      </Group>
      <div style={{ height: '128px', marginTop: 8 }}>
        <Line options={options} data={data} />
      </div>
    </>
  )
}
