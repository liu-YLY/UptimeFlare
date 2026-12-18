import { Group, Text, Tooltip, Badge, Box } from '@mantine/core'
import { MonitorState, MonitorTarget } from '@/types/config'
import { IconAlertCircle, IconAlertTriangle, IconCircleCheck } from '@tabler/icons-react'
import DetailChart from './DetailChart'
import DetailBar from './DetailBar'
import { maintenances } from '@/uptime.config'
import { useTranslation } from 'react-i18next'

export default function MonitorDetail({
  monitor,
  state,
}: {
  monitor: MonitorTarget
  state: MonitorState
}) {
  const { t } = useTranslation('common')

  const points = state.latency[monitor.id]
  const incidents = state.incident[monitor.id]
  if (!points?.length || !incidents?.length)
    return (
      <>
        <Text mt="sm" fw={700}>
          {monitor.name}
        </Text>
        <Text mt="sm" fw={700}>
          {t('No data available')}
        </Text>
      </>
    )

  const last = incidents[incidents.length - 1]
  const down = last.end === null
  let statusIcon = down ? (
    <IconAlertCircle
      style={{ width: '1.25em', height: '1.25em', color: '#b91c1c', marginRight: '3px' }}
    />
  ) : (
    <IconCircleCheck
      style={{ width: '1.25em', height: '1.25em', color: '#059669', marginRight: '3px' }}
    />
  )

  // Hide real status icon if monitor is in maintenance
  const now = new Date()
  const hasMaintenance = maintenances
    .filter((m) => now >= new Date(m.start) && (!m.end || now <= new Date(m.end)))
    .find((maintenance) => maintenance.monitors?.includes(monitor.id))
  if (hasMaintenance)
    statusIcon = (
      <IconAlertTriangle
        style={{
          width: '1.25em',
          height: '1.25em',
          color: '#fab005',
          marginRight: '3px',
        }}
      />
    )

  const totalTime = state.lastUpdate - incidents[0].start[0]
  const downTime = incidents.reduce(
    (sum, incident) => sum + (incident.end ?? state.lastUpdate) - incident.start[0],
    0
  )
  const uptimePercent = totalTime > 0 ? ((1 - downTime / totalTime) * 100).toFixed(2) : null
  // Conditionally render monitor name with or without hyperlink based on monitor.url presence
  const monitorNameElement = (
    <Text
      fw={700}
      size="lg"
      style={{ overflowWrap: 'anywhere', display: 'inline-flex', alignItems: 'center' }}
    >
      {monitor.statusPageLink ? (
        <a
          href={monitor.statusPageLink}
          target="_blank"
          style={{ display: 'inline-flex', alignItems: 'center', color: 'inherit' }}
        >
          {statusIcon} {monitor.name}
        </a>
      ) : (
        <>
          {statusIcon} {monitor.name}
        </>
      )}
    </Text>
  )

  return (
    <>
      <Group justify="space-between" gap="xs" mt="xs">
        <Group gap="xs">
          {monitor.tooltip ? (
            <Tooltip label={monitor.tooltip}>{monitorNameElement}</Tooltip>
          ) : (
            monitorNameElement
          )}
          <Badge
            color={hasMaintenance ? 'orange' : down ? 'red' : 'teal'}
            variant="light"
            tt="none"
          >
            {hasMaintenance ? t('Scheduled Maintenance') : down ? t('Down') : t('Operational')}
          </Badge>
        </Group>
        <Text size="sm" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
          {uptimePercent ? t('Overall', { percent: uptimePercent }) : t('No Data')}
        </Text>
      </Group>
      {down && (
        <Box mt="xs" style={{ overflowWrap: 'anywhere' }}>
          <Text c="red" size="sm">
            {new Date(last.start[0] * 1000).toLocaleString()} · {last.error[last.error.length - 1]}
          </Text>
        </Box>
      )}
      <DetailBar monitor={monitor} state={state} />
      {!monitor.hideLatencyChart && <DetailChart monitor={monitor} state={state} />}
    </>
  )
}
