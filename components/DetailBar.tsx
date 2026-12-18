import { MonitorState, MonitorTarget } from '@/types/config'
import { Box, Tooltip, Modal, Group, Text } from '@mantine/core'
import { useResizeObserver } from '@mantine/hooks'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
const moment = require('moment')
require('moment-precise-range-plugin')

export default function DetailBar({
  monitor,
  state,
}: {
  monitor: MonitorTarget
  state: MonitorState
}) {
  const { t } = useTranslation('common')
  const [barRef, barRect] = useResizeObserver()
  const [modalOpened, setModalOpened] = useState(false)
  const [modalTitle, setModalTitle] = useState('')
  const [modelContent, setModelContent] = useState(<div />)

  const overlapLen = (x1: number, x2: number, y1: number, y2: number) => {
    return Math.max(0, Math.min(x2, y2) - Math.max(x1, y1))
  }

  const uptimePercentBars = []

  const currentTime = state.lastUpdate
  const montiorStartTime = state.incident[monitor.id][0].start[0]

  const todayStart = new Date(currentTime * 1000)
  todayStart.setHours(0, 0, 0, 0)

  const days = Math.max(1, Math.min(90, Math.floor(barRect.width / 8)))
  function day(offset: number) {
    const date = new Date(todayStart)
    date.setDate(date.getDate() - offset)
    return date
  }

  for (let i = days - 1; i >= 0; i--) {
    const dayStart = day(i).getTime() / 1000
    const dayEnd = day(i - 1).getTime() / 1000

    const dayMonitorTime = overlapLen(dayStart, dayEnd, montiorStartTime, currentTime)
    let dayDownTime = 0

    let incidentReasons: string[] = []

    for (let incident of state.incident[monitor.id]) {
      const incidentStart = incident.start[0]
      const incidentEnd = incident.end ?? currentTime

      const overlap = overlapLen(dayStart, dayEnd, incidentStart, incidentEnd)
      dayDownTime += overlap

      // Incident history for the day
      if (overlap > 0) {
        for (let i = 0; i < incident.error.length; i++) {
          let partStart = incident.start[i]
          let partEnd =
            i === incident.error.length - 1 ? incident.end ?? currentTime : incident.start[i + 1]
          partStart = Math.max(partStart, dayStart)
          partEnd = Math.min(partEnd, dayEnd)

          if (overlapLen(dayStart, dayEnd, partStart, partEnd) > 0) {
            const startStr = new Date(partStart * 1000).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })
            const endStr = new Date(partEnd * 1000).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })
            incidentReasons.push(`[${startStr}-${endStr}] ${incident.error[i]}`)
          }
        }
      }
    }

    const dayPercent = (((dayMonitorTime - dayDownTime) / dayMonitorTime) * 100).toPrecision(4)

    uptimePercentBars.push(
      <Tooltip
        multiline
        key={i}
        events={{ hover: true, focus: true, touch: true }}
        label={
          Number.isNaN(Number(dayPercent)) ? (
            t('No Data')
          ) : (
            <>
              <div>
                {t('percent at date', {
                  percent: dayPercent,
                  date: new Date(dayStart * 1000).toLocaleDateString(),
                })}
              </div>
              {dayDownTime > 0 && (
                <div>
                  {t('Down for', {
                    duration: moment.preciseDiff(moment(0), moment(dayDownTime * 1000)),
                  })}
                </div>
              )}
            </>
          )
        }
      >
        <button
          type="button"
          aria-disabled={!dayDownTime}
          tabIndex={dayDownTime ? 0 : -1}
          aria-label={
            new Date(dayStart * 1000).toLocaleDateString() +
            ' ' +
            (Number.isNaN(Number(dayPercent)) ? t('No Data') : dayPercent + '%')
          }
          style={{
            padding: 0,
            border: 0,
            height: '20px',
            flex: '1 1 0',
            cursor: dayDownTime > 0 ? 'pointer' : 'default',
            background: !dayMonitorTime
              ? 'var(--mantine-color-default-border)'
              : dayDownTime === 0
              ? '#20ad91'
              : Number(dayPercent) >= 95
              ? '#eaa23c'
              : '#e05959',
            borderRadius: '2px',
            marginLeft: '1px',
            marginRight: '1px',
          }}
          onClick={() => {
            if (dayDownTime > 0) {
              setModalTitle(
                t('incidents at', {
                  name: monitor.name,
                  date: new Date(dayStart * 1000).toLocaleDateString(),
                })
              )
              setModelContent(
                <>
                  {incidentReasons.map((reason, index) => (
                    <div key={index}>{reason}</div>
                  ))}
                </>
              )
              setModalOpened(true)
            }
          }}
        />
      </Tooltip>
    )
  }

  return (
    <>
      <Modal
        opened={modalOpened}
        onClose={() => setModalOpened(false)}
        title={modalTitle}
        size={'40em'}
      >
        {modelContent}
      </Modal>
      <Box
        style={{
          display: 'flex',
          flexWrap: 'nowrap',
          marginTop: '10px',
          marginBottom: '5px',
        }}
        ref={barRef}
      >
        {uptimePercentBars}
      </Box>
      <Group justify="space-between" c="dimmed">
        <Text size="xs">{day(days - 1).toLocaleDateString()}</Text>
        <Text size="xs">{todayStart.toLocaleDateString()}</Text>
      </Group>
    </>
  )
}
