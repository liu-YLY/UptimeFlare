import { MonitorState, MonitorTarget } from '@/types/config'
import {
  Accordion,
  Container,
  Group,
  Paper,
  Text,
  TextInput,
  SegmentedControl,
  Stack,
} from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import MonitorDetail from './MonitorDetail'
import { pageConfig } from '@/uptime.config'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

export default function MonitorList({
  monitors,
  state,
}: {
  monitors: MonitorTarget[]
  state: MonitorState
}) {
  const { t } = useTranslation('common')
  const group = pageConfig.group ?? {}
  const groups = Object.keys(group)
  const [expanded, setExpanded] = useState<string[]>(() => {
    const saved = localStorage.getItem('expandedGroups')
    return saved ? JSON.parse(saved) : groups
  })
  useEffect(() => {
    localStorage.setItem('expandedGroups', JSON.stringify(expanded))
  }, [expanded])

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const down = (id: string) => state.incident[id]?.slice(-1)[0]?.end === null
  const up = (id: string) =>
    !!state.latency[id]?.length && !!state.incident[id]?.length && !down(id)
  const term = query.trim().toLowerCase()
  const filtering = !!term || filter !== 'all'
  const visible = monitors.filter(
    (m) =>
      m.name.toLowerCase().includes(term) &&
      (filter === 'all' || (filter === 'up' ? up(m.id) : down(m.id)))
  )
  const byId = new Map(visible.map((m) => [m.id, m]))
  const sections = groups
    .map((name) => ({
      name,
      items: group[name].map((id) => byId.get(id)).filter((m): m is MonitorTarget => !!m),
    }))
    .filter((section) => section.items.length)
  const details = (items: MonitorTarget[]) =>
    items.map((m) => <MonitorDetail key={m.id} monitor={m} state={state} />)
  const hasResults = groups.length ? sections.length : visible.length

  return (
    <Container size="md" mt="lg">
      <Group justify="space-between" gap="sm" mb="md">
        <SegmentedControl
          size="sm"
          radius="md"
          value={filter}
          onChange={setFilter}
          data={[
            { label: t('All') + ' ' + monitors.length, value: 'all' },
            {
              label: t('Operational') + ' ' + monitors.filter((m) => up(m.id)).length,
              value: 'up',
            },
            { label: t('Down') + ' ' + monitors.filter((m) => down(m.id)).length, value: 'down' },
          ]}
        />
        <TextInput
          radius="md"
          style={{ flex: '1 1 180px', maxWidth: '100%' }}
          leftSection={<IconSearch size={17} />}
          aria-label={t('Search monitors')}
          placeholder={t('Search monitors')}
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
      </Group>
      {!hasResults ? (
        <Text ta="center" py="xl" c="dimmed">
          {t('No matches')}
        </Text>
      ) : groups.length ? (
        <Accordion
          multiple
          variant="separated"
          radius="md"
          key={filtering ? filter + term : 'groups'}
          value={filtering ? undefined : expanded}
          defaultValue={filtering ? sections.map((s) => s.name) : undefined}
          onChange={filtering ? undefined : setExpanded}
        >
          {sections.map(({ name, items }) => (
            <Accordion.Item key={name} value={name}>
              <Accordion.Control>
                <Group justify="space-between" mr="xs">
                  <Text fw={600}>{name}</Text>
                  <Text size="sm" c={items.every((m) => up(m.id)) ? 'teal' : 'orange'}>
                    {items.filter((m) => up(m.id)).length}/{items.length} {t('Operational')}
                  </Text>
                </Group>
              </Accordion.Control>
              <Accordion.Panel>{details(items)}</Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      ) : (
        <Stack gap="md">
          {visible.map((m) => (
            <Paper withBorder radius="md" p="md" key={m.id}>
              <MonitorDetail monitor={m} state={state} />
            </Paper>
          ))}
        </Stack>
      )}
    </Container>
  )
}
