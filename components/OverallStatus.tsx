import { MaintenanceConfig, MonitorTarget } from '@/types/config'
import { Container, Title, Collapse, Button, Group, Text, ThemeIcon } from '@mantine/core'
import {
  IconCircleCheck,
  IconAlertCircle,
  IconClockExclamation,
  IconRefresh,
} from '@tabler/icons-react'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import MaintenanceAlert from './MaintenanceAlert'
import { pageConfig } from '@/uptime.config'
import { useTranslation } from 'react-i18next'

export default function OverallStatus({
  state,
  staleAfter,
  maintenances,
  monitors,
}: {
  staleAfter: number
  state: { overallUp: number; overallDown: number; lastUpdate: number }
  maintenances: MaintenanceConfig[]
  monitors: MonitorTarget[]
}) {
  const { t } = useTranslation('common')
  let group = pageConfig.group
  let groupedMonitor = (group && Object.keys(group).length > 0) || false

  const router = useRouter()
  const [currentTime, setCurrentTime] = useState(() => Math.floor(Date.now() / 1000))
  const [expandUpcoming, setExpandUpcoming] = useState(false)
  const age = Math.max(0, currentTime - state.lastUpdate)
  const stale = age > staleAfter
  const total = state.overallUp + state.overallDown
  const partial = total !== monitors.length
  const color = stale || partial || !total ? 'orange' : state.overallDown ? 'red' : 'teal'
  const Icon = stale ? IconClockExclamation : color === 'teal' ? IconCircleCheck : IconAlertCircle
  let statusString = t('All systems operational')
  if (stale) statusString = t('Stale data')
  else if (!total) statusString = t('No data yet')
  else if (partial) statusString = t('Incomplete data')
  else if (!state.overallUp) statusString = t('All systems not operational')
  else if (state.overallDown)
    statusString = t('Some systems not operational', { down: state.overallDown, total })

  useEffect(() => {
    const tick = () => {
      if (!document.hidden) setCurrentTime(Math.floor(Date.now() / 1000))
    }
    const interval = setInterval(tick, 1000)
    const refresh = setInterval(() => {
      if (!document.hidden) void router.replace(router.asPath, undefined, { scroll: false })
    }, 60000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(interval)
      clearInterval(refresh)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [router])

  const now = new Date()

  const activeMaintenances: (Omit<MaintenanceConfig, 'monitors'> & {
    monitors?: MonitorTarget[]
  })[] = maintenances
    .filter((m) => now >= new Date(m.start) && (!m.end || now <= new Date(m.end)))
    .map((maintenance) => ({
      ...maintenance,
      monitors: maintenance.monitors?.map(
        (monitorId) => monitors.find((mon) => monitorId === mon.id)!
      ),
    }))

  const upcomingMaintenances: (Omit<MaintenanceConfig, 'monitors'> & {
    monitors?: (MonitorTarget | undefined)[]
  })[] = maintenances
    .filter((m) => now < new Date(m.start))
    .map((maintenance) => ({
      ...maintenance,
      monitors: maintenance.monitors?.map(
        (monitorId) => monitors.find((mon) => monitorId === mon.id)!
      ),
    }))

  return (
    <Container size="md" mt="xl">
      <Group justify="space-between" gap="sm" py="sm">
        <Group wrap="nowrap" gap="md">
          <ThemeIcon size={48} radius="xl" color={color} variant="light">
            <Icon size={30} />
          </ThemeIcon>
          <div>
            <Title order={1} size="clamp(21px, 4vw, 30px)" lh={1.25}>
              {statusString}
            </Title>
            <Text size="sm" c="dimmed" mt={5}>
              {t('Last updated on', {
                date: new Date(state.lastUpdate * 1000).toLocaleString(),
                seconds: age,
              })}
            </Text>
          </div>
        </Group>
        <Button
          variant="default"
          radius="md"
          leftSection={<IconRefresh size={16} />}
          onClick={() => router.replace(router.asPath, undefined, { scroll: false })}
        >
          {t('Refresh')}
        </Button>
      </Group>
      {/* Upcoming Maintenance */}
      {upcomingMaintenances.length > 0 && (
        <>
          <Title mt="4px" style={{ textAlign: 'center', color: '#70778c' }} order={5}>
            {t('upcoming maintenance', { count: upcomingMaintenances.length })}{' '}
            <button
              aria-expanded={expandUpcoming}
              style={{
                background: 'none',
                border: 0,
                color: 'inherit',
                textDecoration: 'underline',
                cursor: 'pointer',
              }}
              onClick={() => setExpandUpcoming(!expandUpcoming)}
            >
              {expandUpcoming ? t('Hide') : t('Show')}
            </button>
          </Title>

          <Collapse in={expandUpcoming}>
            {upcomingMaintenances.map((maintenance, idx) => (
              <MaintenanceAlert
                key={`upcoming-${idx}`}
                maintenance={maintenance}
                style={{ maxWidth: groupedMonitor ? '897px' : '865px' }}
                upcoming
              />
            ))}
          </Collapse>
        </>
      )}

      {/* Active Maintenance */}
      {activeMaintenances.map((maintenance, idx) => (
        <MaintenanceAlert
          key={`active-${idx}`}
          maintenance={maintenance}
          style={{ maxWidth: groupedMonitor ? '897px' : '865px' }}
        />
      ))}
    </Container>
  )
}
