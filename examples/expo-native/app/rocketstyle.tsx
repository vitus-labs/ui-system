import { Element, Text as VLText } from '@vitus-labs/elements'
import rocketstyle from '@vitus-labs/rocketstyle'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { themeToCss } from '../src/themeToCss'

// ═══════════════════════════════════════════════════════════════════════
// Label — text on React Native doesn't inherit from the box around it, so
// color and size belong to the text itself
// ═══════════════════════════════════════════════════════════════════════
const Label = rocketstyle()({
  name: 'Label',
  component: VLText,
})
  .styles(themeToCss)
  .theme({ color: '#fff', fontSize: 14, fontWeight: 700 })
  .sizes({
    small: { fontSize: 12 },
    large: { fontSize: 18 },
  })
  .variants({
    dark: { color: '#333', fontWeight: 600 },
    tag: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 },
  })
  .states({
    new: { color: '#2e7d32' },
    hot: { color: '#d84315' },
    beta: { color: '#1565c0' },
    deprecated: { color: '#999' },
  })

// ═══════════════════════════════════════════════════════════════════════
// 1. Basic rocketstyle component with theme
// ═══════════════════════════════════════════════════════════════════════
const Badge = rocketstyle()({
  name: 'Badge',
  component: Element,
})
  .styles(themeToCss)
  .attrs({
    tag: 'span',
    contentAlignX: 'center',
  })
  .theme({
    paddingX: 12,
    paddingY: 6,
    backgroundColor: '#0070f3',
    borderRadius: 6,
  })

// ═══════════════════════════════════════════════════════════════════════
// 2. States dimension — multiple visual variants via `state` prop
// ═══════════════════════════════════════════════════════════════════════
const StatusBadge = rocketstyle()({
  name: 'StatusBadge',
  component: Element,
})
  .styles(themeToCss)
  .attrs({
    tag: 'span',
    contentAlignX: 'center',
  })
  .theme({
    paddingX: 14,
    paddingY: 8,
    borderRadius: 8,
    backgroundColor: '#999',
  })
  .states({
    success: { backgroundColor: '#2ecc71' },
    warning: { backgroundColor: '#f39c12' },
    error: { backgroundColor: '#e74c3c' },
    info: { backgroundColor: '#3498db' },
  })

// ═══════════════════════════════════════════════════════════════════════
// 3. Sizes dimension
// ═══════════════════════════════════════════════════════════════════════
const Chip = rocketstyle()({
  name: 'Chip',
  component: Element,
})
  .styles(themeToCss)
  .attrs({
    tag: 'span',
    contentAlignX: 'center',
  })
  .theme({
    backgroundColor: '#e0e0e0',
    borderRadius: 20,
    paddingX: 12,
    paddingY: 6,
  })
  .sizes({
    small: { paddingX: 8, paddingY: 4 },
    medium: { paddingX: 12, paddingY: 6 },
    large: { paddingX: 18, paddingY: 10 },
  })

// ═══════════════════════════════════════════════════════════════════════
// 4. Variants dimension
// ═══════════════════════════════════════════════════════════════════════
const Card = rocketstyle()({
  name: 'Card',
  component: Element,
})
  .styles(themeToCss)
  .attrs({ block: true })
  .theme({
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f8f9fa',
  })
  .variants({
    outlined: {
      backgroundColor: 'transparent',
      borderWidth: 2,
      borderColor: '#ddd',
    },
    elevated: {
      backgroundColor: '#fff',
      boxShadow: '0 4px 8px rgba(0, 0, 0, 0.15)',
    },
    colored: {
      backgroundColor: '#e8f4fd',
      borderWidth: 1,
      borderColor: '#90caf9',
    },
  })

// ═══════════════════════════════════════════════════════════════════════
// 5. Combined states + sizes
// ═══════════════════════════════════════════════════════════════════════
const Button = rocketstyle()({
  name: 'Button',
  component: Element,
})
  .styles(themeToCss)
  .attrs({
    tag: 'button',
    contentAlignX: 'center',
  })
  .theme({
    paddingX: 16,
    paddingY: 10,
    borderRadius: 8,
    backgroundColor: '#0070f3',
  })
  .states({
    primary: { backgroundColor: '#0070f3' },
    secondary: { backgroundColor: '#6c757d' },
    success: { backgroundColor: '#2ecc71' },
    danger: { backgroundColor: '#e74c3c' },
  })
  .sizes({
    small: { paddingX: 10, paddingY: 6 },
    medium: { paddingX: 16, paddingY: 10 },
    large: { paddingX: 24, paddingY: 14 },
  })

// ═══════════════════════════════════════════════════════════════════════
// 6. Chained .attrs with callbacks
// ═══════════════════════════════════════════════════════════════════════
const Avatar = rocketstyle()({
  name: 'Avatar',
  component: Element,
})
  .styles(themeToCss)
  .attrs({
    contentAlignX: 'center',
  })
  .theme({
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#9b59b6',
  })
  .sizes({
    small: { width: 32, height: 32, borderRadius: 16 },
    medium: { width: 48, height: 48, borderRadius: 24 },
    large: { width: 64, height: 64, borderRadius: 32 },
  })
  .states({
    blue: { backgroundColor: '#3498db' },
    green: { backgroundColor: '#2ecc71' },
    red: { backgroundColor: '#e74c3c' },
    purple: { backgroundColor: '#9b59b6' },
  })

// ═══════════════════════════════════════════════════════════════════════
// 7. Using .theme() to create a divider
// ═══════════════════════════════════════════════════════════════════════
const Divider = rocketstyle()({
  name: 'Divider',
  component: Element,
})
  .styles(themeToCss)
  .attrs({ block: true })
  .theme({
    height: 1,
    backgroundColor: '#e0e0e0',
    marginY: 16,
  })

// ═══════════════════════════════════════════════════════════════════════
// 8. Tag / Label component with multiple states
// ═══════════════════════════════════════════════════════════════════════
const Tag = rocketstyle()({
  name: 'Tag',
  component: Element,
})
  .styles(themeToCss)
  .attrs({
    tag: 'span',
    contentAlignX: 'center',
  })
  .theme({
    paddingX: 10,
    paddingY: 4,
    borderRadius: 4,
    backgroundColor: '#eee',
  })
  .states({
    new: { backgroundColor: '#e8f5e9' },
    hot: { backgroundColor: '#fbe9e7' },
    beta: { backgroundColor: '#e3f2fd' },
    deprecated: { backgroundColor: '#fafafa' },
  })

// ═══════════════════════════════════════════════════════════════════════
// Demo helpers
// ═══════════════════════════════════════════════════════════════════════
const Section = ({
  title,
  note,
  children,
}: {
  title: string
  note?: string
  children: React.ReactNode
}) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {note && <Text style={styles.sectionNote}>{note}</Text>}
    <View style={styles.sectionBody}>{children}</View>
  </View>
)

const Row = ({ children }: { children: React.ReactNode }) => (
  <View style={styles.row}>{children}</View>
)

// ═══════════════════════════════════════════════════════════════════════
// Screen
// ═══════════════════════════════════════════════════════════════════════
export default function RocketstyleScreen() {
  const [activeState, setActiveState] = useState<
    'primary' | 'secondary' | 'success' | 'danger'
  >('primary')

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Rocketstyle</Text>
      <Text style={styles.subtitle}>
        Design-system primitives with dimensions (states, sizes, variants)
      </Text>

      {/* 1 – Basic theme */}
      <Section title="1. Basic Badge" note=".theme() sets the values, .styles() applies them">
        <Row>
          <Badge>
            <Label>Default Badge</Label>
          </Badge>
        </Row>
      </Section>

      {/* 2 – States */}
      <Section title="2. States" note=".states() adds state prop variants">
        <Row>
          <StatusBadge state="success">
            <Label>Success</Label>
          </StatusBadge>
          <StatusBadge state="warning">
            <Label>Warning</Label>
          </StatusBadge>
          <StatusBadge state="error">
            <Label>Error</Label>
          </StatusBadge>
          <StatusBadge state="info">
            <Label>Info</Label>
          </StatusBadge>
        </Row>
      </Section>

      {/* 3 – Sizes */}
      <Section title="3. Sizes" note=".sizes() adds size prop variants">
        <Row>
          <Chip size="small">
            <Label variant="dark" size="small">Small</Label>
          </Chip>
          <Chip size="medium">
            <Label variant="dark">Medium</Label>
          </Chip>
          <Chip size="large">
            <Label variant="dark" size="large">Large</Label>
          </Chip>
        </Row>
      </Section>

      {/* 4 – Variants */}
      <Section title="4. Variants" note=".variants() for visual style variations">
        <Card variant="outlined">
          <VLText>Outlined card with a border</VLText>
        </Card>
        <View style={{ height: 8 }} />
        <Card variant="elevated">
          <VLText>Elevated card with shadow</VLText>
        </Card>
        <View style={{ height: 8 }} />
        <Card variant="colored">
          <VLText>Colored card with background tint</VLText>
        </Card>
      </Section>

      {/* 5 – Combined states + sizes */}
      <Section
        title="5. Combined Dimensions"
        note="state + size applied together"
      >
        <Row>
          <Button state="primary" size="small">
            <Label size="small">Primary S</Label>
          </Button>
          <Button state="success" size="medium">
            <Label>Success M</Label>
          </Button>
          <Button state="danger" size="large">
            <Label size="large">Danger L</Label>
          </Button>
        </Row>
        <View style={{ height: 8 }} />
        <Row>
          <Button state="secondary" size="small">
            <Label size="small">Secondary S</Label>
          </Button>
          <Button state="primary" size="large">
            <Label size="large">Primary L</Label>
          </Button>
        </Row>
      </Section>

      {/* 6 – Interactive state switching */}
      <Section
        title="6. Interactive State Switch"
        note="Tap to cycle through button states"
      >
        <Button state={activeState} size="large">
          <Label size="large">{activeState.toUpperCase()}</Label>
        </Button>
        <View style={{ height: 8 }} />
        <Row>
          {(['primary', 'secondary', 'success', 'danger'] as const).map((s) => (
            <Pressable
              key={s}
              style={[
                styles.stateBtn,
                activeState === s && styles.stateBtnActive,
              ]}
              onPress={() => setActiveState(s)}
            >
              <Text
                style={[
                  styles.stateBtnText,
                  activeState === s && styles.stateBtnTextActive,
                ]}
              >
                {s}
              </Text>
            </Pressable>
          ))}
        </Row>
      </Section>

      {/* 7 – Avatar with states + sizes */}
      <Section title="7. Avatar" note="Combining states (color) + sizes">
        <Row>
          <Avatar state="blue" size="small">
            <Label size="small">AB</Label>
          </Avatar>
          <Avatar state="green" size="medium">
            <Label>CD</Label>
          </Avatar>
          <Avatar state="red" size="large">
            <Label size="large">EF</Label>
          </Avatar>
          <Avatar state="purple" size="large">
            <Label size="large">GH</Label>
          </Avatar>
        </Row>
      </Section>

      {/* 8 – Divider */}
      <Section title="8. Divider" note="Simple themed component">
        <VLText>Content above</VLText>
        <Divider />
        <VLText>Content below</VLText>
      </Section>

      {/* 9 – Tags */}
      <Section title="9. Tags" note="Label states with uppercase + colors">
        <Row>
          <Tag state="new">
            <Label variant="tag" state="new">New</Label>
          </Tag>
          <Tag state="hot">
            <Label variant="tag" state="hot">Hot</Label>
          </Tag>
          <Tag state="beta">
            <Label variant="tag" state="beta">Beta</Label>
          </Tag>
          <Tag state="deprecated">
            <Label variant="tag" state="deprecated">Deprecated</Label>
          </Tag>
        </Row>
      </Section>

      {/* 10 – Composition */}
      <Section
        title="10. Composition"
        note="Building a card layout from rocketstyle primitives"
      >
        <Card variant="elevated">
          <View style={styles.composedRow}>
            <Avatar state="blue" size="medium">
              <Label>JD</Label>
            </Avatar>
            <View style={styles.composedContent}>
              <VLText>John Doe</VLText>
              <Row>
                <Tag state="new">
                  <Label variant="tag" state="new">New</Label>
                </Tag>
                <StatusBadge state="success">
                  <Label>Active</Label>
                </StatusBadge>
              </Row>
            </View>
          </View>
          <Divider />
          <VLText>
            A composed card using Avatar, Tag, StatusBadge and Divider — all
            rocketstyle components.
          </VLText>
        </Card>
      </Section>

      <View style={styles.spacer} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 16 },
  section: { marginBottom: 24 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    marginBottom: 2,
  },
  sectionNote: { fontSize: 12, color: '#888', marginBottom: 10 },
  sectionBody: {},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  stateBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#f0f0f0',
  },
  stateBtnActive: { backgroundColor: '#0070f3' },
  stateBtnText: { fontSize: 13, fontWeight: '600', color: '#555' },
  stateBtnTextActive: { color: '#fff' },
  composedRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  composedContent: { flex: 1, gap: 6 },
  spacer: { height: 60 },
})
